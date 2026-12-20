import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './catalog.js'
import { pairing, total, layout, boardPoint, screenPoint, nodeSize } from './public/studio.js'

const find=id=>catalog.find(p=>p.id===id)
test('connections only pair a body with a lens that covers its sensor',()=>{
  for(const a of catalog){
    for(const b of catalog){
      const link=pairing(a,b)
      if(a.camera===b.camera||a.mount!==b.mount){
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
  assert.equal(pairing(find('a74'),find('xt50')),null)
})
test('pair prices stay on one platform and ignore missing or expired quotes',()=>{
  const camera={offers:{jd:{cents:22000},tb:{cents:11000}}}
  const lens={offers:{jd:{cents:4500},tb:{cents:2400,stale:true}}}
  assert.equal(total(camera,lens,'jd'),26500)
  assert.equal(total(camera,lens,'tb'),null)
  assert.equal(total(camera,{offers:{}},'tb'),null)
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
