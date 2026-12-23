// Single-run marketplace quote collector for cron / Windows Task Scheduler.
// Fetches current quotes once for configured platforms in listings.json,
// writes real observations into data/live.sqlite, and exits.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeListings, openStore, sources } from './prices.js'
import { collect } from './providers.js'

const root = fileURLToPath(new URL('./', import.meta.url))

function beijingNow(now = Date.now()) {
  return new Date(now + 28800000).toISOString().slice(0, 19).replace('T', ' ')
}

function loadDotEnv(file) {
  if (!existsSync(file)) return
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#') || !line.includes('=')) continue
    const at = line.indexOf('=')
    const key = line.slice(0, at).trim()
    const value = line.slice(at + 1).trim().replace(/^(['"])(.*)\1$/, '$2')
    if (process.env[key] === undefined || process.env[key] === '') process.env[key] = value
  }
}

export async function collectOnce({
  listingsFile = path.join(root, 'listings.json'),
  dbFile = path.join(root, 'data', 'live.sqlite'),
  logFile = null,
  env = process.env,
  requestedSources = sources,
  send = fetch,
  log = line => console.log(line)
} = {}) {
  const lines = []
  const emit = msg => {
    const line = `[${beijingNow()}] ${msg}`
    lines.push(line)
    log(line)
  }

  const flushLog = () => {
    if (!logFile || !lines.length) return
    mkdirSync(path.dirname(logFile), { recursive: true })
    appendFileSync(logFile, lines.join('\n') + '\n')
  }

  if (!existsSync(listingsFile)) {
    emit('未找到 listings.json，无法采集。')
    flushLog()
    return { ok: false, attempted: 0, succeeded: 0, failed: 0, results: {} }
  }

  let mapping
  try {
    mapping = JSON.parse(readFileSync(listingsFile, 'utf8').replace(/^\uFEFF/, ''))
  } catch (e) {
    emit('listings.json 解析失败：' + e.message)
    flushLog()
    return { ok: false, attempted: 0, succeeded: 0, failed: 0, results: {} }
  }

  const listings = makeListings(mapping)
  if (dbFile !== ':memory:') mkdirSync(path.dirname(dbFile), { recursive: true })
  const store = openStore(dbFile, listings, 86400000)

  const collectEnv = { ...env }
  for (const source of sources) {
    for (const suffix of ['_APP_KEY', '_APP_SECRET']) {
      const name = source.toUpperCase() + suffix
      if (collectEnv[name]) collectEnv[name] = String(collectEnv[name]).trim()
    }
  }

  const results = {}
  let attempted = 0, succeeded = 0, failed = 0
  try {
    for (const source of requestedSources) {
      const targets = listings.filter(l => l.source === source)
      const prefix = source.toUpperCase()
      if (!targets.length) {
        emit(`${source}：未在 listings.json 配置商品 ID，跳过`)
        results[source] = { status: 'skipped', reason: 'unmapped', saved: 0, total: 0 }
        continue
      }
      if (!collectEnv[prefix + '_APP_KEY'] || !collectEnv[prefix + '_APP_SECRET']) {
        emit(`${source}：已配置 ${targets.length} 款，但缺少 ${prefix}_APP_KEY/${prefix}_APP_SECRET，跳过`)
        results[source] = { status: 'skipped', reason: 'unconfigured', saved: 0, total: targets.length }
        continue
      }
      attempted++
      const savedIds = new Set()
      try {
        await collect(source, targets, collectEnv, (listing, cents, at) => {
          store.save(listing, cents, at)
          savedIds.add(listing.id)
        }, send)
        succeeded++
        const missing = targets.filter(l => !savedIds.has(l.id)).map(l => l.id)
        emit(`${source}：成功采集 ${savedIds.size}/${targets.length} 款实时报价`)
        if (missing.length) emit(`${source}：无有效报价 ${missing.length} 款（${missing.join(', ')}）`)
        results[source] = { status: 'ok', saved: savedIds.size, total: targets.length, missing }
      } catch (e) {
        failed++
        const missing = targets.filter(l => !savedIds.has(l.id)).map(l => l.id)
        emit(`${source}：采集失败（已写入 ${savedIds.size}/${targets.length} 款）：${e.message}`)
        if (missing.length) emit(`${source}：未采集成功 ${missing.length} 款（${missing.slice(0, 20).join(', ')}${missing.length > 20 ? ` 等共 ${missing.length} 款` : ''}）`)
        results[source] = { status: 'error', saved: savedIds.size, total: targets.length, missing, error: e.message }
      }
    }
  } finally {
    store.close()
    flushLog()
  }

  return { ok: attempted > 0 && failed === 0, attempted, succeeded, failed, results }
}

function parseArgs(argv) {
  const opts = { sources: [...sources], log: false, help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--help' || a === '-h') opts.help = true
    else if (a === '--log') opts.log = true
    else if (a === '--source' || a.startsWith('--source=')) {
      const v = a.includes('=') ? a.slice(a.indexOf('=') + 1) : argv[++i]
      if (!v) throw Error('--source 缺少参数值（可用 tb、jd）')
      const list = v.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
      if (!list.length || list.some(s => !sources.includes(s))) throw Error('--source 只能是 tb 或 jd')
      opts.sources = [...new Set(list)]
    } else {
      throw Error('未知参数：' + a)
    }
  }
  return opts
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isMain) {
  loadDotEnv(path.join(root, '.env'))
  let opts
  try {
    opts = parseArgs(process.argv.slice(2))
  } catch (e) {
    console.error(e.message)
    process.exit(1)
  }
  if (opts.help) {
    console.log(`用法：npm run collect -- [选项]\n\n  --source tb,jd  只采集指定平台（默认全部已配置平台）\n  --log           同时将采集摘要追加写入 data/collect.log\n  --help          显示帮助`)
    process.exit(0)
  }
  const summary = await collectOnce({
    requestedSources: opts.sources,
    logFile: opts.log ? path.join(root, 'data', 'collect.log') : null
  })
  if (!summary.ok) process.exit(1)
}
