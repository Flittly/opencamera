import { readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { cameraFile, catalog, reloadCameras } from './catalog.js'
import { findAnnouncement, modelKey, pressFeeds, validDay } from './camera-releases.js'
import scenes from './camera-notes/scenes.js'

const makers={
  SONY:'sony', CANON:'canon', ニコン:'nikon', 富士フイルム:'fuji', パナソニック:'panasonic',
  OMデジタルソリューションズ:'om', オリンパス:'olympus', ライカ:'leica',
  ハッセルブラッド:'hasselblad', ペンタックス:'ricoh', シグマ:'sigma'
}
const mounts={
  キヤノンRF:'RF', キヤノンEF:'EF', 'キヤノンEF-M':'EF-M', 'α E':'E', ニコンZ:'Z', ニコンF:'F',
  X:'X', G:'G', ライカL:'L', ライカM:'M', マイクロフォーサーズ:'M43', ペンタックスK:'K', XCD:'XCD'
}
const formats={フルサイズ:'全画幅','APS-C':'APS-C',中判サイズ:'中画幅',フォーサーズ:'M4/3'}
const cutoff='2026-01-01' // The curated archive ends in 2025. Never advance past an unprocessed year.

function readDate(html,column) {
  const value=html.match(new RegExp('class="swdate'+column+'"[^>]*>([^<&]+)'))?.[1]
  const parts=value?.replace(/\s/g,'').match(/^(\d{4})\/(\d{1,2})(?:\/(\d{1,2}))?/)
  if (!parts) return null
  const date=parts.slice(1).filter(Boolean).map(n=>n.padStart(2,'0')).join('-')
  return validDay(date.length===7?date+'-01':date) ? date : null
}

export function inferSeries(brand,model) {
  const key=modelKey(model)
  if (brand==='canon') {
    if (/^eos\d{4}d/.test(key)) return 'EOS 四位数'
    if (/^eos\d{3}d/.test(key)) return 'EOS 三位数'
    if (/^eos\d{2}d/.test(key)) return 'EOS 两位数'
  }
  if (brand==='fuji' && /^x-t\d/.test(key)) {
    const digits=key.match(/^x-t(\d+)/)[1].length
    if (digits===1) return 'X-T 单位数'
    if (digits===2) return 'X-T 两位数'
    if (digits===3) return 'X-T 三位数'
  }
  if (brand==='nikon') {
    if (/^d\d[a-z]?$/.test(key)) return 'D 单位数'
    if (/^d\d{2}[a-z]?$/.test(key)) return 'D 两位数'
  }
  const series=Object.keys(scenes[brand]||{}).sort((a,b)=>b.length-a.length)
  for (const name of series) {
    for (const part of name.split(' / ')) {
      const prefix=modelKey(part)
      if (!key.startsWith(prefix)) continue
      if (/\d$/.test(prefix) && /^\d/.test(key.slice(prefix.length))) continue
      if (name==='EOS R / RP' && !['eosr','eosrp'].includes(key)) continue
      return name
    }
  }
  return model.replace(/\s+(Mark\s+)?[IVX]+$/i,'') || model
}

export function parsePage(file,warn=console.warn) {
  const chunks=file.split(/<a\s+href="https:\/\/kakaku\.com\/item\/([JK0]\d{10})\/"\s+class="ckitanker">/i)
  const dates=[],bodies=[]
  for (let i=2;i<chunks.length;i+=2) {
    const reference=chunks[i-1], html=chunks[i]
    const registered=readDate(html,1)
    if (!registered) continue
    dates.push(registered)
    if (registered<cutoff) continue
    const [maker,title]=html.split('</a>',1)[0].replace('<span>','').split('</span>').map(x=>x.trim())
    if (!title || /キット|セット|ハンマートーン/.test(title)) continue
    const brand=Object.hasOwn(makers,maker) && makers[maker]
    const model=title.normalize('NFKC').replace(/\s*ボディ(?:\s*\[.*\])?$/,'')
      .replace(/^(?:FUJIFILM |OM SYSTEM |ライカ|SIGMA |VLOGCAM )/i,'').replace(/ ILCE-.*$/,'').trim()
    const field=name=>html.split(name+'：</span>')[1]?.split(/　|<\/div>|<span/)[0]?.trim() || ''
    const mount=mounts[html.match(/>([^<>]{1,22})マウント</)?.[1]]
    const format=formats[field('撮像素子').split('、')[0]]
    if (!brand || !mount || typeof format!=='string' || !/^[a-z0-9α][a-z0-9α .+/-]{0,60}$/i.test(model)) {
      warn('待核对机身或卡口 '+reference)
      continue
    }
    const pixels=field('画素数').match(/(?:(\d+)億)?(\d+)万画素\(有効画素\)/)
    const mp=pixels ? Number(pixels[1]||0)*10000+Number(pixels[2]) : null
    const weight=Number(field('重量').match(/(\d+)g\(本体のみ\)/)?.[1]) || null
    const size=field('幅x高さx奥行き').match(/([\d.]+x[\d.]+x[\d.]+)mm/)?.[1] || null
    bodies.push({brand,series:inferSeries(brand,model),model,mount,format,mp,
      date:readDate(html,2),weight,size,reference})
  }
  if (!dates.length || dates.length!==(chunks.length-1)/2) throw Error('机身目录结构或登记日期异常')
  return {bodies,oldest:dates.sort()[0]}
}

async function download(url) {
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)})
  if (!response.ok) throw Error(new URL(url).host+' HTTP '+response.status)
  return Buffer.from(await response.arrayBuffer())
}

export async function discover(read=download,warn=console.warn) {
  const rows=[]
  let prior
  for (let page=1;page<=100;page++) {
    const bytes=await read('https://kakaku.com/camera/digital-slr-camera/itemlist.aspx?pdf_so=e2&pdf_ob=0&pdf_pg='+page)
    const html=typeof bytes==='string' ? bytes : new TextDecoder('shift_jis').decode(bytes)
    const {bodies,oldest}=parsePage(html,warn)
    rows.push(...bodies)
    if (oldest<cutoff) {
      if (!rows.length) throw Error('未解析到有效机身')
      return rows
    }
    if (oldest===prior) throw Error('机身目录分页没有前进')
    prior=oldest
  }
  throw Error('目录超出分页限制')
}

export function mergeCameras(cameras,rows) {
  const ids=new Set([...catalog,...cameras].map(p=>p.id))
  const key=p=>p.brand+'|'+modelKey(p.model)
  const models=new Map(cameras.map(p=>[key(p),p]))
  for (const row of rows) {
    const prior=cameras.find(p=>p.reference===row.reference) || models.get(key(row))
    if (prior) {
      // Only fill missing specs and improve date precision. Keep curated IDs, prices and notes.
      if (prior.reference===row.reference) {
        for (const field of ['mp','weight','size']) if (!prior[field] && row[field]) prior[field]=row[field]
        if (row.date && row.date.length>(prior.date?.length||0)) prior.date=row.date
      }
      continue
    }
    const id=row.reference[0].toLowerCase()+Number(row.reference.slice(1)).toString(36)
    if (ids.has(id)) throw Error('目录 ID 冲突 '+id)
    const p={id,...row,announced:null,noPhoto:true,
      highlight:row.model+' · '+row.format+' · '+row.mount+' 卡口'}
    cameras.push(p)
    ids.add(id)
    models.set(key(p),p)
  }
}

async function atomicWrite(file,content) {
  const tmp=new URL(file.href+'.'+process.pid+'.tmp')
  try {
    await writeFile(tmp,content)
    await rename(tmp,file)
  } finally {
    await unlink(tmp).catch(()=>{})
  }
}

export async function syncCameras({read=download,file=cameraFile,warn=console.warn}={}) {
  const rows=await discover(read,warn)
  const original=await readFile(file,'utf8')
  const cameras=JSON.parse(original)
  const before=JSON.stringify(cameras), count=cameras.length
  mergeCameras(cameras,rows)
  const feeds=new Map()
  for (const p of cameras) {
    // Older, manually annotated entries get dates from camera-notes.
    if (p.announced===null && pressFeeds[p.brand]) {
      if (!feeds.has(p.brand)) {
        try {
          feeds.set(p.brand,(await read(pressFeeds[p.brand])).toString('utf8'))
        } catch(e) {
          warn('无法读取发布公告 '+p.brand+' '+e.message)
          feeds.set(p.brand,'')
        }
      }
      Object.assign(p,findAnnouncement(p,feeds.get(p.brand)))
    }
    if (p.noPhoto) {
      try {
        const bytes=await read('https://img1.kakaku.k-img.com/images/productimage/fullscale/'+p.reference+'.jpg')
        if (bytes.length<1000 || bytes.length>12000000 || bytes.readUInt16BE(0)!==0xffd8) throw Error('图片格式异常')
        await atomicWrite(new URL('./public/assets/'+p.id+'.jpg',file),bytes)
        delete p.noPhoto
      } catch(e) { warn('机身图待重试 '+p.id+' '+e.message) }
    }
  }
  if (JSON.stringify(cameras)!==before) {
    if (original!==await readFile(file,'utf8')) throw Error('同步期间目录有变化，保留现有版本')
    await atomicWrite(file,'[\n'+cameras.map(p=>'  '+JSON.stringify(p)).join(',\n')+'\n]\n')
  }
  if (file===cameraFile) reloadCameras()
  return {found:rows.length,added:cameras.length-count,pending:cameras.filter(p=>p.announced===null).map(p=>p.model)}
}

if (import.meta.main) {
  try { console.log('机身同步',await syncCameras()) }
  catch (e) { console.error('机身同步失败',e.message); process.exitCode=1 }
}
