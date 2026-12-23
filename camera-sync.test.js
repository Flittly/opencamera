import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { discover, parsePage, syncCameras, mergeCameras, inferSeries } from './camera-sync.js'
import { findAnnouncement, releaseWindow, isNewCamera } from './camera-releases.js'
import { dateKey, openStore } from './prices.js'

const row=(ref,title,registered='2027/3/ 2',sale='2027/4/下旬')=>
  '<a href="https://kakaku.com/item/'+ref+'/" class="ckitanker"><span>CANON　</span>'+title+'</a>'+
  '<td class="swdate1">'+registered+'&nbsp;</td><td class="swdate2">'+sale+'</td>'+
  '<span>撮像素子：</span>フルサイズ、CMOS　<span>画素数：</span>2420万画素(有効画素)　<a>キヤノンRFマウント</a>'
const launch=title=>'<a class="mNewsList__each" href="https://corporate.jp.canon/newsroom/newsrelease/2027/pr-0301a">'+
  '<p>2027年3月1日</p><h3>ミラーレスカメラ“'+title+'”を発売</h3></a>'
const first=row('K0001999999','EOS R8 Mark III ボディ')+row('K0001999998','EOS R8 Mark III レンズキット')
const last=row('K0001999997','EOS R99 ボディ','2026/1/ 1','未定')+row('K0001999996','EOS R90 ボディ','2025/12/31')

test('registration pagination admits unseen models and series without a map, kit, sale day or price',async()=>{
  const rows=await discover(async url=>url.endsWith('=1')?first:last)
  assert.deepEqual(rows.map(p=>[p.series,p.model,p.date]),[
    ['EOS R8','EOS R8 Mark III','2027-04'],['EOS R99','EOS R99',null]
  ])
  const cameras=[{id:'keep',brand:'canon',model:'EOS R8 Ⅲ',base:1234}]
  mergeCameras(cameras,rows)
  mergeCameras(cameras,rows)
  assert.equal(cameras.length,2)
  assert.equal(cameras[0].id,'keep')
  assert.equal(cameras[0].base,1234)
  assert.match(cameras[1].id,/^[a-z0-9]{2,8}$/)
  assert.equal(cameras[1].announced,null)
  assert.throws(()=>parsePage('captcha'),/目录结构/)
  assert.equal(parsePage(row('K0001999995','<script>unsafe</script> ボディ'),()=>{}).bodies.length,0)
  assert.equal(inferSeries('canon','EOS R7 Mark II'),'EOS R7')
  assert.equal(inferSeries('canon','EOS 850D'),'EOS 三位数')
  assert.equal(inferSeries('canon','EOS 1500D'),'EOS 四位数')
  assert.equal(inferSeries('fuji','X-T6'),'X-T 单位数')
  assert.equal(inferSeries('fuji','X-T50'),'X-T 两位数')
  assert.equal(inferSeries('fuji','X-T200'),'X-T 三位数')
  assert.equal(inferSeries('nikon','D90'),'D 两位数')
})

test('announcement matching rejects nearby generations and untrusted links',()=>{
  const body={brand:'canon',model:'EOS R8 Ⅱ'}
  assert(!findAnnouncement(body,launch('EOS R8 Mark III')))
  assert(!findAnnouncement(body,launch('EOS R8 Mark II').replace('corporate.jp.canon','example.org')))
  assert.equal(findAnnouncement(body,launch('EOS R8 Mark II')).announced,'2027-03-01')
  const nikon='<a class="cmp-list__item-link" href="/company/news/2026/1203_01/"><span>Nikon releases the Z70, the APS-C mirrorless camera</span></a>'
  assert.equal(findAnnouncement({brand:'nikon',model:'Z70'},nikon).announced,'2026-12-03')
  assert(!findAnnouncement({brand:'nikon',model:'Z7'},nikon))
})

test('failed subrequests retry, re-runs are idempotent, malformed pages leave the catalog intact',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'opencamera-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=pathToFileURL(join(dir,'cameras.json'))
  await writeFile(file,'[]')
  let press=''
  const read=async url=>{
    if (url.startsWith('https://kakaku.com/')) return first+last
    if (url.startsWith('https://global.canon/') && press) return press
    throw Error('offline')
  }
  const run=()=>syncCameras({file,read,warn:()=>{}})
  assert.equal((await run()).pending.length,2)
  press=launch('EOS R8 Mark III')
  assert.deepEqual((await run()).pending,['EOS R99'])
  const saved=await readFile(file,'utf8')
  const [body]=JSON.parse(saved)
  assert(body.noPhoto)
  assert.equal(body.announced,'2027-03-01')
  assert.equal((await run()).added,0)
  await assert.rejects(syncCameras({file,read:async()=>'<html>'}),/目录结构/)
  assert.equal(await readFile(file,'utf8'),saved)
})

test('New uses Beijing today and six inclusive calendar months with end-of-month clamping',()=>{
  assert.deepEqual(releaseWindow('2024-08-31'),{start:'2024-02-29',today:'2024-08-31'})
  assert.equal(releaseWindow('2025-08-31').start,'2025-02-28')
  assert.equal(releaseWindow('2026-01-31').start,'2025-07-31')
  const now=Date.parse('2026-12-20T16:00:00Z')
  const window=releaseWindow(dateKey(now))
  assert.equal(dateKey(now-1),'2026-12-20')
  for (const announced of ['2026-06-21','2026-12-21']) assert(isNewCamera({camera:true,announced},window))
  for (const announced of ['2026-06-20','2026-12-22','2026-09','2026-09-31',null,undefined]) {
    assert(!isNewCamera({camera:true,announced,date:'2026-12-21'},window))
  }
  assert(!isNewCamera({camera:false,announced:'2026-09-16'},window))
})

test('R8 II is visible and ages out by announcement day independently of its sale date and price',()=>{
  const store=openStore(':memory:',[],60000)
  try {
    const get=day=>store.products(Date.parse(day)).find(p=>p.id==='r82')
    const camera=get('2026-12-21')
    assert.equal(camera.model,'EOS R8 Mark II')
    assert.equal(camera.announced,'2026-09-16')
    assert.equal(camera.date,'2026-10-29')
    assert.equal(camera.price,null)
    assert(!get('2026-09-15').isNew)
    assert(get('2026-09-16').isNew)
    assert(get('2027-03-16').isNew)
    assert(!get('2027-03-17').isNew)
  } finally { store.close() }
})
