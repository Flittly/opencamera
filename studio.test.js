import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './catalog.js'
import { pairing, mountFamily, total, kitQuote, layout, boardPoint, screenPoint, nodeSize } from './public/studio.js'

const find=id=>catalog.find(p=>p.id===id)
test('connections only pair a body with a lens that covers its sensor',()=>{
  for(const a of catalog){
    for(const b of catalog){
      const link=pairing(a,b)
      if(a.camera===b.camera||a.fixedLens||b.fixedLens||mountFamily(a.mount)!==mountFamily(b.mount)){
        assert.equal(link,null)
      }else{
        const [body,lens]=a.camera?[a,b]:[b,a]
        const fits=lens.format===body.format||(lens.format==='全画幅'&&body.format==='APS-C')
        if(fits){
          assert.deepEqual(link,pairing(b,a))
          assert.deepEqual(link,[body.id,lens.id])
        }else assert.equal(link,null)
      }
    }
  }
  assert.equal(pairing(find('a74'),find('e1655g')),null)
  assert.deepEqual(pairing(find('a6400'),find('e1655g')),['a6400','e1655g'])
  assert.equal(pairing(find('r5'),find('rfs1815')),null)
  assert.deepEqual(pairing(find('r7'),find('rfs1815')),['r7','rfs1815'])
  assert.deepEqual(pairing(find('r7'),find('rf24')),['r7','rf24'])
  assert.equal(pairing(find('eos5d4'),find('rfs1815')),null)
  assert.equal(pairing(find('rx100m7'),find('fe24')),null)
  assert.equal(pairing(find('zv1m2'),find('e1655g')),null)
  assert.equal(pairing(find('a74'),find('xt50')),null)
})
test('pair prices stay on one platform and ignore missing or expired quotes',()=>{
  const camera={offers:{jd:{cents:22000},tb:{cents:11000}}}
  const lens={offers:{jd:{cents:4500},tb:{cents:2400,stale:true}}}
  assert.equal(total(camera,lens,'jd'),26500)
  assert.equal(total(camera,lens,'tb'),null)
  assert.equal(total(camera,{offers:{}},'tb'),null)
})
test('kit cards use the lowest complete shop total and exclude stale components',()=>{
  const body={offers:{tb:{cents:900_000},jd:{cents:1_400_000}}}
  const lens={offers:{tb:{cents:1_300_000},jd:{cents:700_000}}}
  let kit=kitQuote(body,lens)
  assert.equal(kit.best.source,'jd')
  assert.equal(kit.best.total,2_100_000)
  assert.equal(kit.tier.name,'银包')
  lens.offers.jd.stale=true
  kit=kitQuote(body,lens)
  assert.equal(kit.best.source,'tb')
  assert.equal(kit.rows[1].lens,null)
  assert.equal(kit.rows[1].total,null)
  delete body.offers.tb
  kit=kitQuote(body,lens)
  assert.equal(kit.best,null)
  assert.equal(kit.tier,null)
})
test('auto-layout keeps all catalog nodes apart in both orientations',()=>{
  const nodes=catalog.map(({id})=>({id}))
  layout(nodes,find)
  for(const vertical of [true,false]){
    for(const node of nodes){
      const a=screenPoint(node,vertical)
      const restored=boardPoint(a,vertical)
      assert(Math.abs(restored.x-node.x)<1e-6 && Math.abs(restored.y-node.y)<1e-6)
      for(const other of nodes){
        if(other===node)continue
        const b=screenPoint(other,vertical)
        assert(Math.abs(a.x-b.x)>=nodeSize.width || Math.abs(a.y-b.y)>=nodeSize.height)
      }
    }
  }
})
