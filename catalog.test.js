import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './catalog.js'
import { makeListings, openStore } from './prices.js'
import { pairing } from './public/studio.js'

const bodies=catalog.filter(p=>p.camera)
const lenses=catalog.filter(p=>!p.camera)
const byId=new Map(catalog.map(p=>[p.id,p]))

test('catalog IDs are unique across bodies and lenses and routable by history',()=>{
  assert.equal(byId.size,catalog.length)
  for(const p of catalog)assert.match(p.id,/^[a-z0-9]{2,8}$/)
  assert.equal(byId.get('z50').camera,false)
  assert.equal(byId.get('z50body').model,'Z50')
  assert.equal(new Set(bodies.map(p=>p.brand+' '+p.model)).size,bodies.length)
})

test('each camera brand covers multiple series and earlier generations',()=>{
  const brands=Map.groupBy(bodies,p=>p.brand)
  assert(brands.size>=10)
  assert(bodies.length>=250)
  for(const [brand,models] of brands){
    assert(new Set(models.map(p=>p.series)).size>=2,brand)
    assert(models.some(p=>p.year<=2022),brand)
    assert(models.some(p=>p.year>Math.min(...models.map(p=>p.year))),brand)
  }
  for(const p of bodies){
    assert(p.series && p.kind && p.format && p.spec,p.id)
    assert(lenses.some(l=>pairing(p,l)),p.id)
  }
})

test('dates preserve source precision and production status has a manufacturer link',()=>{
  for(const p of bodies){
    assert.match(p.date,/^\d{4}(-\d{2}(-\d{2})?)?$/)
    assert.equal(new Date(p.date).toISOString().slice(0,p.date.length),p.date)
    assert.equal(Number(p.date.slice(0,4)),p.year)
    assert.match(p.reference,/^[JK0]\d{10}$/)
    if(p.discontinued)assert.match(p.discontinued,/^https:\/\/(www\.sony\.jp|personal\.canon\.jp|www\.fujifilm-x\.com)\//)
    if(p.weight)assert(p.weight>100 && p.weight<2000,p.id)
    if(p.size)assert.equal(p.size.split('x').filter(v=>Number(v)>0).length,3)
  }
  assert.equal(byId.get('eos5d2').date,'2008-11-29')
  assert.equal(byId.get('eos50d').date,'2008-09')
  assert.equal(byId.get('x1d').date,'2016')
  assert(byId.get('x1d').announcement)
  assert(byId.get('a72').discontinued)
  assert(byId.get('eos5d2').discontinued)
  // Discontinued kits do not imply that the body is discontinued.
  for(const id of ['a6400','a73'])assert(!byId.get(id).discontinued)
})

test('unpriced bodies remain searchable and can accept live observations',()=>{
  const id='eos5d2',now=Date.now()
  assert(!makeListings({},true).some(l=>l.id===id))
  const listings=makeListings({[id]:{jd:'98765'}},false)
  const store=openStore(':memory:',listings,60000)
  try{
    const get=()=>store.products(now).find(p=>p.id===id)
    assert.equal(get().price,null)
    assert.deepEqual(get().offers,{})
    store.save(listings[0],123400,now)
    assert.equal(get().price,123400)
    assert.equal(get().year,2008)
  }finally{store.close()}
})
