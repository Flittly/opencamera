import test from 'node:test'
import assert from 'node:assert/strict'
import { priceTier, tierRanges, kitTier } from './public/tiers.js'

test('kit frames change exactly at each price boundary',()=>{
  for(const [min,max,name] of [[1,999999,'铁包'],[1000000,1999999,'铜包'],[2000000,2999999,'银包'],[3000000,13000000,'金包']]){
    assert.equal(kitTier(min).name,name)
    assert.equal(kitTier(max).name,name)
  }
  for(const price of [null,undefined,0,-1,1.5,Infinity])assert.equal(kitTier(price),null)
})
import { makeListings, openStore } from './prices.js'

for (const camera of [true,false]) {
  test((camera ? 'body' : 'lens')+' tiers match the legend down to the cent',()=>{
    const limits = camera ? [0,6000,12000,20000,40000] : [0,2000,5000,10000,20000]
    const ranges = tierRanges(camera)
    assert.deepEqual(ranges.map(r=>r.tier),['B','A','S','SS','SSS'])
    assert.deepEqual(ranges.map(r=>r.min),limits.map(yuan=>yuan*100))
    for (const [i,{tier,min,max}] of ranges.entries()) {
      assert.equal(max,ranges[i+1]?.min ?? null)
      assert.equal(priceTier({camera,price:min || 1}),tier)
      assert.equal(priceTier({camera,price:max===null ? Number.MAX_SAFE_INTEGER : max-1}),tier)
    }
  })
}

test('missing and invalid prices remain ungraded',()=>{
  for (const price of [null,undefined,0,-1,1.5,'9000',NaN,Infinity]) {
    assert.equal(priceTier({camera:true,price}),null)
  }
})

test('tier follows the lowest active offer and clears when all quotes expire',()=>{
  const listings = makeListings({a74:{jd:'1',tb:'2'}},false)
  const store = openStore(':memory:',listings,1000)
  try {
    const now = Date.parse('2026-02-01T00:00:00Z')
    const tierAt = time=>priceTier(store.products(time).find(p=>p.id==='a74'))
    store.save(listings[0],1_199_999,now-500)
    store.save(listings[1],1_200_000,now)
    assert.equal(tierAt(now),'A')
    assert.equal(tierAt(now+501),'S')
    assert.equal(tierAt(now+1001),null)
  } finally {
    store.close()
  }
})
