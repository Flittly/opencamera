import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { catalog } from './catalog.js'
import { makeListings,openStore,dateKey } from './prices.js'
import { readPrices,requestParams,collect } from './providers.js'

const mapping={a74:{tb:'test-id',jd:'111'}}
const listings=makeListings(mapping,false)
const now=Date.parse('2026-02-07T16:00:00Z')
const day=86400000
const jdResponse=rows=>({jd_union_open_goods_promotiongoodsinfo_query_responce:{
  queryResult:JSON.stringify({code:200,data:rows})}})
const tbResponse=rows=>({tbk_item_info_upgrade_get_response:{results:{tbk_item_detail:rows}}})

test('catalog images and compatible lenses exist',()=>{
  for (const p of catalog) {
    assert(existsSync('public/assets/'+p.id+'.jpg'))
    if(p.camera) assert(catalog.some(l=>!l.camera&&l.mount===p.mount))
  }
})

test('reject duplicate, unknown and imprecise listing IDs',()=>{
  assert.throws(()=>makeListings({a74:{jd:111}},false))
  assert.throws(()=>makeListings({a74:{jd:'111'},xt5:{jd:'111'}},false))
  assert.throws(()=>makeListings({unknown:{tb:'111'}},false))
})

test('Taobao compare scene, Beijing time and input ID correlation',()=>{
  const params=requestParams('tb',['test-id'],'test','secret',now)
  assert.equal(params.get('timestamp'),'2026-02-08 00:00:00')
  assert.equal(params.get('biz_scene_id'),'2')
  assert.match(params.get('sign'),/^[A-F0-9]{32}$/)
  const json=tbResponse([{input_item_iid:'test-id',item_id:'rotated',price_promotion_info:{zk_final_price:'901.12'}}])
  assert.equal(readPrices('tb',json,['test-id']).get('test-id'),90112)
})

test('JD ignores unknown SKU, zero and malformed prices',()=>{
  const json=jdResponse([{skuId:111,unitPrice:12.34},{skuId:222,unitPrice:0},
    {skuId:333,unitPrice:'NaN'},{skuId:444,unitPrice:10}])
  assert.deepEqual([...readPrices('jd',json,['111','222','333'])],[['111',1234]])
  assert.throws(()=>readPrices('tb',{error_response:{}},['test-id']))
})

test('both providers store observations, 429 never writes an observation',async()=>{
  const store=openStore(':memory:',listings,10000)
  const env={TB_APP_KEY:'test',TB_APP_SECRET:'test',JD_APP_KEY:'test',JD_APP_SECRET:'test'}
  for (const l of listings) {
    await collect(l.source,[l],env,store.save,async(url,options)=>{
      assert.match(url,/^https:/)
      assert.equal(options.method,'POST')
      assert(!options.body.toString().includes('secret'))
      const json=l.source==='tb'?tbResponse([{item_id:'test-id',price_promotion_info:{zk_final_price:123}}])
        :jdResponse([{skuId:111,unitPrice:122}])
      return Response.json(json)
    })
    await assert.rejects(collect(l.source,[l],env,store.save,async()=>new Response(null,{status:429})),/429/)
  }
  const p=store.products(Date.now())[0]
  assert.equal(p.price,12200)
  assert.equal(p.offers.tb.cents,12300)
  assert.equal(store.history('a74',7,Date.now(),true).jd.points.length,1)
  store.close()
})

test('separate listing history, daily close, exact seven-day change and stale quotes',()=>{
  const store=openStore(':memory:',listings,1000)
  const [jd,tb]=listings
  store.save(jd,10000,now-day*7)
  store.save(tb,9000,now-1)
  store.save(jd,8800,now)
  store.save(jd,8000,now+1)
  store.save({...jd,external:'old'},1,now+2)
  const p=store.products(now+5)[0]
  assert.equal(p.price,8000)
  assert.equal(p.change,-20)
  assert.deepEqual(p.trend.slice(-2),[9000,8000])
  assert.equal(store.history('a74',7,now+5,true).jd.points.length,2)
  assert.equal(store.history('a74',30,now+5,true).jd.points.length,3)
  assert.equal(store.products(now+1100)[0].price,null)
  assert.notEqual(dateKey(now-1),dateKey(now))
  store.close()
})

test('demo seeds idempotently for every period and never mixes with mapped data',()=>{
  const store=openStore(':memory:',makeListings({},true),day)
  store.seed(now)
  store.seed(now)
  for(const days of [7,30,90]) {
    const offers=store.history('xt5',days,now,true)
    assert.equal(offers.jd.points.length,days)
    assert.equal(offers.tb.points.length,days)
  }
  store.close()
})
