import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { mkdirSync, readFileSync } from 'node:fs'
import { makeListings, openStore, sources } from './prices.js'
import { collect } from './providers.js'

const env = process.env
const mode = env.PRICE_MODE ?? 'demo'
if (!['live','demo'].includes(mode)) throw Error('PRICE_MODE 应为 live 或 demo')
const demo = mode === 'demo'
const interval = Number(env.INTERVAL_MINUTES ?? 15)*60000
if (!Number.isInteger(interval) || interval<60000 || interval>86400000) throw Error('采样周期限 1–1440 分钟')
const listings = makeListings(demo ? {} : JSON.parse(readFileSync('listings.json','utf8').replace(/^\uFEFF/,'')),demo)
if (!listings.length) throw Error('请在 listings.json 配置商品 ID')
mkdirSync('data',{recursive:true})
const store = openStore('data/'+mode+'.sqlite',listings,demo ? 86400000 : interval*2)

function poll(source, errors=0) {
  const targets = listings.filter(l=>l.source===source)
  if (!targets.length) return
  collect(source,targets,env,store.save).then(()=>{
    setTimeout(()=>poll(source),interval)
  }).catch(e=>{
    console.error(source,e.message)
    setTimeout(()=>poll(source,errors+1),interval*2**Math.min(4,errors))
  })
}
if (demo) {
  store.seed(Date.now())
  setInterval(()=>store.seed(Date.now()),60000*15)
} else sources.forEach(s=>poll(s))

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
    if (path==='/api/products') return json({demo,products:store.products(now)})
    if (path==='/api/history') {
      const id = url.searchParams.get('id')
      const days = Number(url.searchParams.get('days')||30)
      if (!/^[a-z0-9]{2,8}$/.test(id??'') || ![7,30,90].includes(days)) return json({error:'参数错误'},400)
      return json({demo,now,offers:store.history(id,days,now,true)})
    }
    const file = path==='/'?'/index.html':path
    if (!/^\/(index\.html|style\.css|studio\.css|app\.js|studio\.js|kit-card\.js|tiers\.(js|css)|assets\/[a-z0-9]+\.(jpg|png|svg)|assets\/series\/[a-z0-9-]+\.webp)$/.test(file)) {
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
  console.log('OpenCamera http://127.0.0.1:'+this.address().port+' ('+mode+')')
})
