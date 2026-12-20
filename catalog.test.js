import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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

test('card profiles distinguish model announcements from local sale dates',()=>{
  const highlights=new Set()
  for(const p of bodies){
    assert.match(p.announced,/^\d{4}-(0[1-9]|1[0-2])$/,p.id)
    assert(p.announced.slice(0,p.date.length)<=p.date,p.id)
    assert(p.highlight.trim()&&!highlights.has(p.highlight),p.id)
    highlights.add(p.highlight)
  }
  assert.equal(byId.get('a74').announced,'2021-10')
  assert.equal(byId.get('a74').date,'2021-12-17')
  assert.equal(byId.get('x1d').announced,'2016-06')
})

test('lens cards include release information, optical specifications and individual notes',()=>{
  const highlights=new Set()
  for(const p of lenses){
    assert.match(p.announced,/^\d{4}(-(0[1-9]|1[0-2]))?$/,p.id)
    assert(p.highlight.trim()&&!highlights.has(p.highlight),p.id)
    highlights.add(p.highlight)
    assert.match(p.focalLength,/^\d+(\.\d+)?(–\d+)? mm$/,p.id)
    assert.equal(p.focalLength.includes('–'),p.spec==='变焦',p.id)
    assert.match(p.aperture,/^[FT]\d+(\.\d+)?(-\d+(\.\d+)?)?$/,p.id)
    assert(p.model.includes(p.focalLength.replace('–','-').replace(' ','')+' '+p.aperture),p.id)
  }
  assert.equal(byId.get('tt752').focalLength,'7.5 mm')
  assert.equal(byId.get('rfs1815').aperture,'F3.5-6.3')
  assert.equal(byId.get('yn1628').focalLength,'18 mm')
  assert.equal(byId.get('yn5018s').aperture,'F1.8')
  assert.equal(byId.get('sr7512').aperture,'T1.2')
  assert.equal(byId.get('ah25m').aperture,'F2.8')
  assert.equal(byId.get('by2518').announcedBy,true)
})

test('each body or lens series has a distinct local WebP shared by its models',()=>{
  const artwork=new Set()
  for(const [series,models] of Map.groupBy(catalog,p=>p.camera+' '+p.en+' '+p.series)){
    const {scene}=models[0]
    assert.match(scene,/^[a-z0-9-]+$/,series)
    assert(models.every(p=>p.scene===scene),series)
    const image=readFileSync(new URL('./public/assets/series/'+scene+'.webp',import.meta.url))
    assert.equal(image.toString('ascii',8,12),'WEBP',series)
    const content=image.toString('base64')
    assert(!artwork.has(content),series)
    artwork.add(content)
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
