import test from 'node:test'
import assert from 'node:assert/strict'
import { collectUsed, parseUsedPage, parseRates, recentSales } from './used-market.js'
import { openUsedStore } from './used-store.js'
import { openStore, makeListings } from './prices.js'
import { kitQuote } from './public/studio.js'
import { priceTier } from './public/tiers.js'

const now=Date.parse('2026-12-21T10:00:00Z')
const day=86400000
const fx="<Cube time='2026-12-18'><Cube currency='JPY' rate='160'/><Cube currency='CNY' rate='8'/></Cube>"
const ref='00490111151'
const body={id:'eos5d2',reference:ref,camera:true,price:null}
const cell=(item,link,price)=>`<a href="https://kakaku.com/item/${item}/" class="ckitanker">body</a>
<td class="td-price td-price_new">&#165;150,000</td>
<td class="td-price td-price_used"><li class="pryen"><a href="https://kakaku.com/item/${link}/used/?lid=test">&#165;${price}</a></li></td>`

test('used listings require an exact item match and a positive price in the used column',()=>{
  const page=cell(ref,ref,'20,000')+cell('J0000000001',ref,'200')+cell('K0000000001','K0000000001','0')
  assert.deepEqual([...parseUsedPage(page)],[[ref,20000]])
  assert.equal(parseUsedPage(cell(ref,ref,'12,34')).size,0)
  assert.throws(()=>parseRates(fx,now+8*day))
  assert.throws(()=>parseRates(fx.replace('JPY','USD'),now))
})

test('the daily scan follows pagination, converts via EUR and stops when all targets are resolved',async()=>{
  const calls=[],quotes=[]
  const read=async url=>{
    calls.push(url)
    if(url.endsWith('.xml'))return fx
    return '<link rel="next">'+(url.endsWith('=1')?cell('K0000000001','K0000000001','456'):cell(ref,ref,'20,000'))
  }
  await collectUsed([body],(p,u)=>quotes.push(u),{read,now,pause:async()=>{}})
  assert.equal(calls.length,3)
  assert.deepEqual(quotes,[{source:'kakaku',yen:20000,cents:100000,at:now,rateDate:'2026-12-18'}])
})

test('fixed-lens compacts scan the digital-camera catalog filtered by maker when known',async()=>{
  const compact={id:'rx100m6',brand:'索尼',reference:'K0001060329',camera:true,fixedLens:true,price:null}
  const calls=[],quotes=[]
  const read=async url=>{
    calls.push(url)
    if(url.endsWith('.xml'))return fx
    return cell(compact.reference,compact.reference,'122,000')
  }
  await collectUsed([compact],(p,u)=>quotes.push(u),{read,now,pause:async()=>{}})
  assert.equal(calls.length,2)
  assert.match(calls[1],/digital-camera\/itemlist\.aspx\?pdf_ma=76&.*pdf_pg=1$/)
  assert.deepEqual(quotes,[{source:'kakaku',yen:122000,cents:610000,at:now,rateDate:'2026-12-18'}])
})

test('only the matched model and certified or restored recent transactions contribute to the median',()=>{
  const sales=[['Certified',100,12],['Restored',180,40],['Not Passed',20,7],['Certified',1000,366],['Certified',1,-1]]
    .map(([quality_control,price,age])=>({quality_control,price,sold_at:new Date(now-age*day).toISOString()}))
  const html=`<link rel="canonical" href="https://kamerastore.com/en-fi/products/nikon-d3x">
    historical sale prices in EUR<script data-ph-data>${JSON.stringify(sales)}</script>`
  assert.deepEqual(recentSales(html,'nikon-d3x',now),{eur:140,sales:2,latest:'2026-12-09'})
  assert.throws(()=>recentSales(html,'nikon-d3',now))
  assert.equal(recentSales(html,'nikon-d3x',now+400*day),null)
})

test('only missing bodies trigger a lookup, empty and failed searches never invent prices',async()=>{
  const used=openUsedStore(':memory:')
  const products=[body,{...body,price:1200,reference:'J0000000001'},{...body,camera:false}]
  try {
    let calls=0
    const collect=async (items,save)=>{
      assert.deepEqual(items,[body])
      calls++
      save(body,null)
    }
    await used.refresh(products,now,collect)
    await used.refresh(products,now+day/2,collect)
    assert.equal(calls,1)
    assert.deepEqual(used.attach(products,now),products)
    await assert.rejects(used.refresh(products,now+day,async()=>{throw Error('offline')}))
    assert.equal(used.attach(products,now+day)[0].used,undefined)
  }finally{used.close()}
})

test('fresh retail takes priority, stale offers fall back without changing tiers, history or kit totals',async()=>{
  const listings=makeListings({eos5d2:{tb:'abc',jd:'555'}},false)
  const store=openStore(':memory:',listings,60000)
  const used=openUsedStore(':memory:')
  const get=at=>used.attach(store.products(at).filter(p=>p.id===body.id),at)[0]
  try{
    await used.refresh([body],now,async ([p],save)=>save(p,{source:'kakaku',cents:110000,at:now}))
    assert.equal(get(now).used.cents,110000)
    assert.deepEqual(store.history(body.id,30,now),{})
    for(const listing of listings)store.save(listing,listing.source==='jd'?200000:190000,now)
    assert.equal(get(now).price,190000)
    assert.equal(get(now).used,undefined)
    const old=get(now+60001)
    assert.equal(old.price,null)
    assert.equal(old.used.cents,110000)
    assert.equal(old.change,null)
    assert.equal(priceTier(old),null)
    assert.equal(kitQuote(old,{offers:{jd:{cents:50000}}}).best,null)
    assert.equal(old.trend.at(-1),190000)
    assert.equal(get(now+7*day).used,undefined)
  } finally{store.close();used.close()}
})
