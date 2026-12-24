import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync, mkdirSync, readFileSync, watchFile } from 'node:fs'
import { dateKey, makeListings, openStore, sources } from './prices.js'
import { cameraFile, reloadCameras } from './catalog.js'
import { syncCameras } from './camera-sync.js'
import { releaseWindow } from './camera-releases.js'
import { collect } from './providers.js'
import { openUsedStore } from './used-store.js'
import { domesticCollector } from './used-china.js'
import { loadSnapshot, openSnapshotStore, shouldUseSnapshot } from './snapshot.js'

const env = process.env
// 平台价格只来自官方接口的真实采集，不再支持演示数据模式。
if (env.PRICE_MODE && env.PRICE_MODE !== 'live') {
  throw Error('已移除演示数据，请删除 PRICE_MODE 或设为 live')
}
const interval = Number(env.INTERVAL_MINUTES ?? 15)*60000
if (!Number.isInteger(interval) || interval<60000 || interval>86400000) throw Error('采样周期限 1–1440 分钟')

let mapping = {}
if (existsSync('listings.json')) {
  try {
    mapping = JSON.parse(readFileSync('listings.json','utf8').replace(/^\uFEFF/,''))
  } catch (e) {
    throw Error('listings.json 解析失败：'+e.message)
  }
} else {
  console.warn('未找到 listings.json：跳过淘宝/京东采集，页面仅显示已有真实报价或二手参考价。')
}
const listings = makeListings(mapping)
mkdirSync('data',{recursive:true})
const store = openStore('data/live.sqlite',listings,interval*2)
const collectEnv = {...env}
for (const source of sources) {
  for (const suffix of ['_APP_KEY','_APP_SECRET']) {
    const name = source.toUpperCase()+suffix
    if (collectEnv[name]) collectEnv[name] = collectEnv[name].trim()
  }
}
const configured = Object.fromEntries(sources.map(source=>{
  const prefix = source.toUpperCase()
  return [source, Boolean(collectEnv[prefix+'_APP_KEY'] && collectEnv[prefix+'_APP_SECRET'])]
}))
const mapped = Object.fromEntries(sources.map(source=>[source, listings.filter(l=>l.source===source).length]))
const hasLiveSource = sources.some(source=>mapped[source]>0 && configured[source])
const snapshot = shouldUseSnapshot({hasLiveSource, env}) ? loadSnapshot('price-snapshot.json') : null
const snapshotStore = snapshot ? openSnapshotStore(snapshot) : null

const used = openUsedStore('data/used.sqlite',domesticCollector({
  token:env.ZZ_MCP_TOKEN?.trim(),feedUrl:env.XIANYU_FEED_URL?.trim()
}))

// Manual CLI runs should reach the running site as well.
watchFile(cameraFile,{persistent:false},()=>{
  try { reloadCameras() }
  catch(e) { console.warn('保留现有机身目录',e.message) }
})

async function refreshCameras() {
  try { console.log('机身同步',await syncCameras()) }
  catch(e) { console.warn('机身同步失败，沿用本地目录',e.message) }
  finally { setTimeout(refreshCameras,12*60*60*1000).unref() }
}
if (env.CAMERA_SYNC!=='off') refreshCameras()

async function refreshUsed() {
  try {
    const now=Date.now()
    const base=snapshotStore?snapshotStore.products(now):store.products(now)
    await used.refresh(base,now)
  } catch(e) {
    console.warn('二手参考价更新失败',e.message)
  } finally {
    setTimeout(refreshUsed,30*60000)
  }
}

function poll(source, errors=0) {
  const targets = listings.filter(l=>l.source===source)
  if (!targets.length) return
  return collect(source,targets,collectEnv,store.save).then(()=>{
    setTimeout(()=>poll(source),interval)
  }).catch(e=>{
    console.error(source,e.message)
    setTimeout(()=>poll(source,errors+1),interval*2**Math.min(4,errors))
  })
}
for (const source of sources) {
  const prefix = source.toUpperCase()
  if (!mapped[source]) {
    console.log(source+'：未在 listings.json 配置商品 ID，跳过采集')
  } else if (!configured[source]) {
    console.warn(source+'：已配置 '+mapped[source]+' 个商品 ID，但缺少 '+prefix+'_APP_KEY/'+prefix+'_APP_SECRET，跳过采集')
  } else {
    console.log(source+'：开始采集 '+mapped[source]+' 个商品，每 '+interval/60000+' 分钟')
    poll(source)
  }
}
if (snapshotStore) {
  console.log('价格快照：已加载只读快照（'+snapshotStore.date+'）；配置 .env 密钥与 listings.json 后自动切换实时采集')
}
refreshUsed()

function collectorStatus() {
  return {
    mode:snapshotStore?'snapshot':'live',
    ...(snapshotStore?{snapshotDate:snapshotStore.date,snapshotAt:snapshotStore.generatedAt}:{}),
    sources:Object.fromEntries(sources.map(source=>[source,{
      configured:configured[source],
      mapped:mapped[source],
      lastAt:store.lastAt(source)
    }]))
  }
}

const mime = {html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',webp:'image/webp'}
createServer(async (req,res)=>{
  const json = (data,status=200) => {
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  try {
    const url = new URL(req.url,'http://localhost')
    const path = url.pathname
    const now = Date.now()
    if (path==='/api/products') {
      const base = snapshotStore ? snapshotStore.products(now) : store.products(now)
      const withLiveUsed = used.attach(base,now)
      const items = snapshotStore ? snapshotStore.attachUsed(withLiveUsed) : withLiveUsed
      return json({newWindow:releaseWindow(dateKey(now)),collector:collectorStatus(),products:items})
    }
    if (path==='/api/history') {
      const id = url.searchParams.get('id')
      const days = Number(url.searchParams.get('days')||30)
      if (!/^[a-z0-9]{2,8}$/.test(id??'') || ![7,30,90].includes(days)) return json({error:'参数错误'},400)
      if (snapshotStore) return json(snapshotStore.history(id,days))
      return json({now,offers:store.history(id,days,now,true)})
    }
    const file = path==='/'?'/index.html':path
    if (!/^\/(index\.html|style\.css|studio\.css|compare\.(js|css)|app\.js|studio\.js|kit-card\.js|i18n\.js|highlights\.js|tiers\.(js|css)|guide\.css|guide(?:-data(?:-[abc])?|-tips)?\.js|assets\/[a-z0-9]+\.(jpg|png|svg)|assets\/series\/[a-z0-9-]+\.webp|assets\/brands\/[a-z0-9-]+\.(svg|png))$/.test(file)) {
      return json({},404)
    }
    const content = await readFile('public'+file)
    res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':file.startsWith('/assets/')?'public,max-age=86400':'no-cache'})
    res.end(content)
  } catch (e) {
    if (e.code==='ENOENT') return json({},404)
    console.error(e.message)
    json({error:'服务暂不可用'},500)
  }
}).listen(Number(env.PORT??3000),'127.0.0.1',function(){
  console.log('OpenCamera http://127.0.0.1:'+this.address().port+(snapshotStore?' (snapshot '+snapshotStore.date+')':' (live)'))
})
