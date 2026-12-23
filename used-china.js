import { openZhuanzhuan } from './zhuanzhuan.js'

const day=86400000
function normalize(text) {
  return text.normalize('NFKC').toUpperCase().replaceAll('Α','A')
    .replace(/MARK\s*/g,'').replace(/[\s_.-]/g,'')
    .replace(/(A[179][RSC]?)M([23456])/g,(_,a,n)=>a+['','','II','III','IV','V','VI'][n])
    .replace(/(5D|6D|7D|1DX)([234])/g,(_,a,n)=>a+['','','II','III','IV'][n])
}

export function matchesBody(p,title) {
  if(typeof title!=='string' || !title || title.length>500)return false
  const t=normalize(title)
  if(/套机|套装|套头|双头|故障|维修机|配件|尸体|拆机|报废|瑕疵|进水|求购|回收|租赁|出租|定金|订金|机身盖|相机包|保护套|贴膜|充电器|转接环|手柄|\d+MM|镜头盖|电池|肩带|背带|说明书|快门线|保护壳|皮套|遮光罩/.test(t))return false
  if(/镜头/.test(t.replace(/不[含带]镜头|无镜头/g,'')))return false
  const brands=[p.brand,p.en]
  if(p.en==='RICOH')brands.push('宾得','PENTAX')
  if(!brands.some(b=>b&&t.includes(normalize(b))))return false
  // PEN is also a standalone OM SYSTEM model. Never strip the whole name.
  const model=normalize(p.model).replace(/^(EOS|LUMIX|PENTAX|OMD|PEN)(?=.)/,'')
  if(!model)return false
  const cleaned=t.replaceAll(normalize(p.en),'').replace(/EOS|LUMIX|PENTAX|OMD|PEN(?=[A-Z0-9])|DMC|ILCE/g,'')
  const at=cleaned.indexOf(model)
  if(at<0)return false
  // Do not match e.g. Z6 II as Z6, 5Ds R as 5Ds or X-T30 as X-T3.
  const before=cleaned.slice(0,at),after=cleaned.slice(at+model.length)
  return !/[A-Z0-9]$/.test(before) && !/^(?:[A-Z0-9]|[一二三四五六七八九]代)/.test(after)
}

function cents(value,unit='元') {
  if(typeof value!=='number' && typeof value!=='string')return null
  const raw=String(value).trim().replaceAll('￥','¥')
  if(!/^(?:¥|人民币)?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?元?$/.test(raw))return null
  const n=Number(raw.replace(/[¥,元]|人民币/g,''))
  const yuan=/^(元|人民币|人民币元|CNY|RMB|¥|￥)$/i.test(unit)||/元$|^¥|^人民币/.test(raw)
  const amount=yuan?Math.round(n*100):unit==='分'?n:null
  return Number.isSafeInteger(amount)&&amount>0?amount:null
}

export function marketQuote(p,data,at) {
  if(!matchesBody(p,data?.modelDesc))return null
  // The market_price contract does not guarantee that unqualified values are yuan.
  const unit=data.priceUnit??data.unit??data.currency??''
  const low=cents(data.dealMinPrice,unit),high=cents(data.dealMaxPrice,unit)
  if(!low||!high||high<low)return null
  return {source:'zhuanzhuan',kind:'range',cents:Math.round((low+high)/2),low,high,at}
}

export function listedQuote(p,items,source,now) {
  if(!Array.isArray(items))return null
  const samples=new Map()
  for(const row of items){
    if(!matchesBody(p,row?.title))continue
    const id=row.infoId
    const amount=cents(row.price)
    const at=source==='xianyu'?Date.parse(row.observedAt):now
    if(typeof id!=='string'||!/^\d{1,30}$/.test(id)||!amount||!(at<=now&&now-at<day))continue
    if(source==='xianyu'&&!/(Z|[+-]\d\d:\d\d)$/i.test(row.observedAt))continue
    if(!samples.has(id)||at>samples.get(id).at)samples.set(id,{amount,at})
  }
  const prices=[...samples.values()].sort((a,b)=>a.amount-b.amount)
  const n=prices.length
  if(!n)return null
  const mid=Math.floor(n/2)
  const median=Math.round((prices[Math.floor((n-1)/2)].amount+prices[mid].amount)/2)
  return {source,kind:'asking',cents:median,samples:n,at:prices.reduce((t,x)=>Math.min(t,x.at),now)}
}

// Optional authorized aggregate of Xianyu body listings. Never send the ZZ token here.
async function readXianyu(url) {
  if(new URL(url).protocol!=='https:')throw Error('invalid feed')
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!res.ok)throw Error('feed unavailable')
  const rows=await res.json()
  if(!Array.isArray(rows))throw Error('feed format')
  return Map.groupBy(rows,r=>r?.id)
}

export function domesticCollector({token,feedUrl,open=openZhuanzhuan,readFeed=readXianyu,warn=console.warn}) {
  if(!token&&!feedUrl)return null
  let expired=false
  function report(err) {
    if(err.message==='authorization'){
      expired=true
      warn('转转令牌失效或权限不足，请更换令牌并重启。已启用备用来源。')
    }else warn(err.message==='rate-limit'?'转转限流，已启用备用来源。':'转转暂不可用，已启用备用来源。')
  }
  return async (targets,save,{now})=>{
    let zz
    if(token&&!expired){
      try{zz=await open(token)}catch(e){report(e)}
    }
    let feed
    for(const p of targets){
      let quote=null
      if(zz){
        const keyword=p.brand+' '+p.model
        try{
          quote=marketQuote(p,await zz('market_price',keyword),now)
          if(!quote)quote=listedQuote(p,(await zz('search',keyword))?.items,'zhuanzhuan',now)
        }catch(e){report(e);zz=null}
      }
      if(!quote&&feedUrl){
        if(!feed){
          try{feed=await readFeed(feedUrl)}catch{warn('闲鱼授权数据暂不可用。');feed=new Map()}
        }
        quote=listedQuote(p,feed.get(p.id),'xianyu',now)
      }
      // An outage is retryable. Only cache a negative result from a completed lookup.
      if(quote||zz||(!token&&feed?.size))save(p,quote)
    }
  }
}
