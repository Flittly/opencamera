import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './catalog.js'
import { openZhuanzhuan } from './zhuanzhuan.js'
import { domesticCollector, matchesBody, marketQuote, listedQuote } from './used-china.js'
import { openUsedStore } from './used-store.js'

const now=Date.parse('2026-12-21T03:00Z'),day=86400000
const camera=id=>({...catalog.find(p=>p.id===id),price:null})
const body=camera('eos5d2'),other=camera('d810')
const sample={infoId:'123',title:'佳能 EOS 5D Mark II 单机身',price:'1200',observedAt:new Date(now).toISOString()}
const overseas={source:'kakaku',cents:83000,at:now}
const tick=async()=>{}

test('body aliases do not select another generation, brand, kit or accessory',()=>{
  const bodies=catalog.filter(p=>p.camera)
  for(const p of bodies){
    const title=p.brand+' '+p.model+' 单机身'
    assert.deepEqual(bodies.filter(b=>matchesBody(b,title)).map(b=>b.id),[p.id])
  }
  assert(matchesBody(camera('a73'),'【95新】索尼 A7M3 全画幅单机身'))
  assert(matchesBody(body,'Canon 5D2 单机'))
  for(const title of ['佳能 5D3','佳能 5D2 套机','佳能5D2 机身盖','佳能 5D2 24-70mm','佳能 5D2 故障机','尼康 5D2']){
    assert(!matchesBody(body,title))
  }
})

test('market ranges require explicit price units and both bounds, asking prices are deduplicated',()=>{
  const data={modelDesc:sample.title,dealMinPrice:950,dealMaxPrice:1250}
  assert.equal(marketQuote(body,data,now),null)
  assert.equal(marketQuote(body,{...data,unit:'元',dealMaxPrice:null},now),null)
  assert.equal(marketQuote(body,{...data,unit:'元'},now).cents,110000)
  assert.equal(marketQuote(body,{...data,priceUnit:'分'},now).cents,1100)
  assert.equal(marketQuote(other,{...data,unit:'元'},now),null)
  const list=[sample,sample,{...sample,infoId:'2',price:'950.50'},{...sample,infoId:'3',price:'0'}]
  const quote=listedQuote(body,list,'zhuanzhuan',now)
  assert.equal(quote.cents,107525)
  assert.equal(quote.samples,2)
  assert.equal(listedQuote(body,list,'xianyu',now+day),null)
})

test('MCP negotiates a session and only calls advertised read-only tools, accepting JSON and SSE',async()=>{
  const calls=[]
  const request=async (url,opts)=>{
    assert.equal(url,'https://mcp.zhuanzhuan.com/zai/zai-transfer')
    assert.equal(opts.headers.Authorization,'Bearer test')
    assert.equal(opts.redirect,'error')
    const {method,params,id}=JSON.parse(opts.body)
    calls.push(method)
    if(method==='initialize')return Response.json({id,result:{protocolVersion:'2025-11-25'}},{headers:{'Mcp-Session-Id':'session'}})
    assert.equal(opts.headers['Mcp-Session-Id'],'session')
    if(method==='notifications/initialized')return new Response(null,{status:202})
    if(method==='tools/list')return Response.json({id,result:{tools:[{name:'search'},{name:'purchase'}]}})
    assert.equal(params.name,'search')
    assert.match(params.arguments.keyword,/EOS 5D/)
    const content=[{type:'text',text:JSON.stringify({code:0,data:{items:[sample]}})}]
    return new Response('event: message\r\ndata: '+JSON.stringify({id,result:{content}})+'\r\n\r\n',
      {headers:{'Content-Type':'text/event-stream'}})
  }
  const call=await openZhuanzhuan('test',{request,pause:tick})
  assert.equal(await call('purchase','anything'),null)
  assert.equal(await call('market_price','anything'),null)
  assert.deepEqual(await call('search','佳能 EOS 5D Mark II'),{items:[sample]})
  assert.deepEqual(calls,['initialize','notifications/initialized','tools/list','tools/call'])
})

test('a fresh overseas cache cannot mask a domestic hit, and a valid retail offer still wins',async()=>{
  let active=false
  const used=openUsedStore(':memory:',async (items,save,{now})=>{
    if(!active)return
    assert.deepEqual(items,[body,other])
    save(body,listedQuote(body,[sample],'zhuanzhuan',now))
    save(other,null)
  })
  const products=[body,other,{...camera('eos5d3'),price:99900}]
  try{
    await used.refresh(products,now,async(items,save)=>items.forEach(p=>save(p,overseas)))
    active=true
    const later=now+1800000
    await used.refresh(products,later,async()=>assert.fail('overseas cache is still fresh'))
    const rows=used.attach(products,later)
    assert.equal(rows[0].used.source,'zhuanzhuan')
    assert.equal(rows[1].used.source,'kakaku')
    assert.equal(rows[2].used,undefined)
    assert.equal(used.attach([{...body,price:1}],later)[0].used,undefined)
    assert.equal(used.attach([body],later+day)[0].used.source,'kakaku')
  }finally{used.close()}
})

test('an expired token stops the batch, uses Xianyu for matching IDs and queries overseas only for misses',async()=>{
  let connections=0
  const domestic=domesticCollector({token:'test',feedUrl:'https://example.com/feed',warn:()=>{},
    open:token=>openZhuanzhuan(token,{request:async()=>{connections++;return new Response(null,{status:401})}}),
    readFeed:async()=>new Map([[body.id,[sample]]])})
  const store=openUsedStore(':memory:',domestic)
  try{
    await store.refresh([body,other],now,async (pending,save)=>{
      assert.deepEqual(pending,[other])
      save(other,overseas)
    })
    assert.deepEqual(store.attach([body,other],now).map(p=>p.used.source),['xianyu','kakaku'])
    await domestic([body],()=>{},{now})
    assert.equal(connections,1)
  }finally{store.close()}
})

test('TLS failures, rate limits, and rejected data do not interrupt the overseas fallback',async()=>{
  for(const error of ['rate-limit','unavailable','ECONNRESET']){
    let n=0
    const domestic=domesticCollector({token:'example',warn:()=>{},open:async()=>async()=>{n++;throw Error(error)}})
    const store=openUsedStore(':memory:',domestic)
    try{
      await store.refresh([body,other],now,async(items,save)=>items.forEach(p=>save(p,overseas)))
      assert.equal(n,1)
      assert.equal(store.attach([body],now)[0].used.cents,83000)
    }finally{store.close()}
  }
})

test('valid Chinese market ranges bypass listings, secondary feeds, foreign sites and FX',async()=>{
  const domestic=domesticCollector({
    token:'test',feedUrl:'https://example.com/feed',
    open:async()=>async(name,keyword)=>{
      assert.equal(name,'market_price')
      assert.equal(keyword,'佳能 EOS 5D Mark II')
      return {modelDesc:sample.title,dealMinPrice:'¥900',dealMaxPrice:'1,300元'}
    },
    readFeed:async()=>assert.fail('not needed')
  })
  const store=openUsedStore(':memory:',domestic)
  try{
    await store.refresh([body],now,async()=>assert.fail('unnecessary FX request'))
    const {used}=store.attach([body],now)[0]
    assert.equal(used.kind,'range')
    assert.equal(used.cents,110000)
  }finally{store.close()}
})

test('a model mismatch retries the same body with search, then falls back individually',async()=>{
  const calls=[]
  const domestic=domesticCollector({token:'test',open:async()=>async (name,keyword)=>{
    calls.push(name)
    if(name==='market_price')return {modelDesc:'佳能 5D3',dealMinPrice:'900元',dealMaxPrice:'1200元'}
    return {items:[sample]}
  }})
  const store=openUsedStore(':memory:',domestic)
  try{
    await store.refresh([body,other],now,async (pending,save)=>{
      assert.deepEqual(pending,[other])
      save(other,overseas)
    })
    assert.deepEqual(calls,['market_price','search','market_price','search'])
    assert.deepEqual(store.attach([body,other],now).map(p=>p.used.source),['zhuanzhuan','kakaku'])
  }finally{store.close()}
})
