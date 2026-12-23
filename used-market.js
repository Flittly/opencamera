import { setTimeout as wait } from 'node:timers/promises'

const day = 86400000
const ratesUrl = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'
const catalogUrl = 'https://kakaku.com/camera/digital-slr-camera/itemlist.aspx?pdf_so=d2&pdf_ob=0&pdf_pg='
const compactUrl = 'https://kakaku.com/camera/digital-camera/itemlist.aspx?pdf_so=d2&pdf_ob=0&pdf_pg='
const compactMaker = { 索尼: 76 }

async function download(url,encoding='utf-8') {
  const res=await fetch(url,{signal:AbortSignal.timeout(15000)})
  if(new URL(res.url).origin!==new URL(url).origin)throw Error('二手数据来源发生变化')
  if(!res.ok) throw Error('HTTP '+res.status+' '+new URL(url).hostname)
  return new TextDecoder(encoding).decode(await res.arrayBuffer())
}

export function parseRates(xml,now) {
  const date=xml.match(/<Cube\s+time=['"](\d{4}-\d{2}-\d{2})['"]/)?.[1]
  const rates=Object.fromEntries([...xml.matchAll(/currency=['"](JPY|CNY)['"]\s+rate=['"]([\d.]+)['"]/g)]
    .map(([,code,rate])=>[code,Number(rate)]))
  const age=now-Date.parse(date)
  if(!(age>=0 && age<=7*day && rates.JPY>0 && rates.CNY>0 && Number.isFinite(rates.JPY+rates.CNY)))throw Error('欧洲央行汇率无效或过期')
  return {date, ...rates}
}

// Match both product links. Never substitute a nearby model, a kit or the new-price column.
export function parseUsedPage(html) {
  const rows=new Map()
  const chunks=html.split(/<a href="https:\/\/kakaku\.com\/item\/([JK0]\d{10})\/" class="ckitanker">/)
  for(let i=2;i<chunks.length;i+=2){
    const ref=chunks[i-1]
    const cell=chunks[i].match(/<td class="td-price td-price_used">([\s\S]*?)<\/td>/)?.[1]
    if(!cell)continue
    const match=cell.match(/href="https:\/\/kakaku\.com\/item\/([JK0]\d{10})\/used\/[^"]*">\s*(?:&#165;|&yen;|¥)(\d{1,3}(?:,\d{3})*|\d+)\s*<\/a>/)
    if(!match){
      if(cell.includes('&yen;―'))rows.set(ref,null)
      continue
    }
    const yen=Number(match[2].replaceAll(',',''))
    if(match[1]===ref && Number.isSafeInteger(yen) && yen>0)rows.set(ref,yen)
  }
  return rows
}

// Verified body-only pages for models with gaps in the Japanese used market.
const histories=new Map(Object.entries({
  d3x:'nikon-d3x', gfx100s:'fujifilm-gfx-100s-fuji-gfx', gfx50s:'fujifilm-gfx-50s',
  s1h:'panasonic-lumix-dc-s1h-1', s1r:'panasonic-lumix-dc-s1r-l-mount',
  gh6:'panasonic-lumix-dc-gh6-micro-four-thirds', gf3:'panasonic-dmc-gf3-micro-four-thirds',
  gm5:'panasonic-dmc-gm5-micro-four-thirds', g1:'panasonic-lumix-dmc-g1-micro-four-thirds',
  ep5:'olympus-pen-e-p5', ep2:'olympus-pen-e-p2',
  k3ii:'pentax-k-3-ii', k50:'pentax-k-50-pentax-k', k5iis:'pentax-k-5-iis-pentax-k',
  x1d:'hasselblad-x1d-50c', m10m:'leica-m10-monochrom-20050-leica-m'
}))

export function recentSales(html,slug,now) {
  const canonical=html.match(/rel="canonical"\s+href="https:\/\/kamerastore\.com\/(?:[a-z-]+\/)?products\/([a-z0-9-]+)"/)?.[1]
  if(canonical!==slug || !html.includes('historical sale prices in EUR'))throw Error('成交页面与机型或币种不符')
  const sales=JSON.parse(html.match(/data-ph-data>([\s\S]*?)<\/script>/)?.[1])
  const prices=[]
  let last=0
  for(const sale of sales){
    if(!['Certified','Restored'].includes(sale.quality_control))continue
    const date=Date.parse(sale.sold_at)
    const price=Number(sale.price)
    if(!(date>=now-365*day && date<=now && price>0 && Number.isFinite(price)))continue
    prices.push(price)
    last=Math.max(last,date)
  }
  if(!prices.length)return null
  prices.sort((a,b)=>a-b)
  const n=prices.length
  const eur=(prices[Math.floor((n-1)/2)]+prices[Math.floor(n/2)])/2
  return {eur,sales:n,latest:new Date(last).toISOString().slice(0,10)}
}

export async function collectUsed(targets,save,{read=download,pause=wait,now=Date.now()}={}) {
  const pending=new Map(targets.map(p=>[p.reference,p]))
  if(!pending.size)return
  const rates=parseRates(await read(ratesUrl),now)
  const secondary=[]
  async function scan(baseUrl, maxPages, filter) {
    let first = true
    for(let page=1; page<=maxPages && [...pending.values()].some(filter); page++){
      if(!first)await pause(1100)
      first = false
      const html=await read(baseUrl+page,'shift_jis')
      const rows=parseUsedPage(html)
      if(!rows.size)throw Error('无法识别二手报价目录')
      for(const [ref,yen] of rows){
        const p=pending.get(ref)
        if(!p)continue
        const cents=Math.round(yen*rates.CNY/rates.JPY)*100
        if(yen && (!Number.isSafeInteger(cents) || cents<=0))continue
        if(!yen && histories.has(p.id))secondary.push(p)
        else save(p,yen?{source:'kakaku',yen,cents,rateDate:rates.date,at:now}:null)
        pending.delete(ref)
      }
      if(!html.includes('rel="next"'))break
    }
  }
  await scan(catalogUrl, 40, p => !p.fixedLens)
  const compactBrands = [...new Set([...pending.values()].filter(p => p.fixedLens).map(p => p.brand))]
  for (const brand of compactBrands) {
    const maker = compactMaker[brand]
    if (!maker) continue
    await pause(1100)
    await scan(`https://kakaku.com/camera/digital-camera/itemlist.aspx?pdf_ma=${maker}&pdf_so=d2&pdf_ob=0&pdf_pg=`, 40, p => p.fixedLens && p.brand === brand)
  }
  if ([...pending.values()].some(p => p.fixedLens && !compactMaker[p.brand])) {
    await pause(1100)
    await scan(compactUrl, 40, p => p.fixedLens && !compactMaker[p.brand])
  }
  for(const p of pending.values()){
    if(histories.has(p.id))secondary.push(p)
    else save(p,null)
  }
  for(const p of secondary){
    await pause(1300)
    const slug=histories.get(p.id)
    const html=await read('https://kamerastore.com/en-fi/products/'+slug)
    const stats=recentSales(html,slug,now)
    const cents=stats?Math.round(stats.eur*rates.CNY)*100:null
    save(p,Number.isSafeInteger(cents)&&cents>0?
      {source:'kamerastore',slug,...stats,cents,rateDate:rates.date,at:now}:null)
  }
}
