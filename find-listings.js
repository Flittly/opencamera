// Batch helper: turn catalog models into marketplace search terms, score the
// results and write candidates.json / candidates.md for human review.
// Applying reviewed picks to listings.json is done with --apply.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { catalog } from './catalog.js'
import { endpoints, signedParams } from './providers.js'
import { makeListings } from './prices.js'
import {
  MarketError, TIERS, brandAliases, compact, fallbackSearchTerms, fold, mergeListings, priorityOrder,
  productName, productYear, rankCandidates, readJdSearch, readTbSearch,
  renderCandidatesMd, resolveChoice, searchTerms
} from './candidates.js'

const root = fileURLToPath(new URL('./', import.meta.url))
const candidatesPath = path.join(root, 'candidates.json')
const candidatesMdPath = path.join(root, 'candidates.md')
const listingsPath = path.join(root, 'listings.json')
const sleep = ms => new Promise(r => setTimeout(r, ms))

loadDotEnv()
const o = parseArgs(process.argv.slice(2))
if (o.help) { printHelp(); process.exit(0) }
if (o.apply) runApply()
else await runFind()

function loadDotEnv() {
  const file = path.join(root, '.env')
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

function fail(message) {
  console.error(message)
  process.exit(1)
}

function printHelp() {
  console.log(`用法：npm run candidates -- [选项]

  --plan                只显示会搜索哪些款式和关键词，不发请求
  --apply               把 candidates.json 中已选的 choice 写入 listings.json
  --dry-run             与 --apply 一起用，只显示将要写入的内容
  --platforms tb,jd     只搜索指定平台（默认所有已配置平台）
  --brand 索尼,佳能      按品牌筛选（支持中文名或英文名）
  --series α7R          按系列筛选（可逗号分隔）
  --kind 机身|镜头       只看机身或镜头
  --ids a7r6,fe24       只处理指定器材 ID
  --since 2024          只处理该年份及之后发布的器材
  --limit 30            本次最多处理多少款
  --max 5               每款每平台最多保留几个候选
  --delay 600           两次接口请求之间的间隔（毫秒）
  --adzone 123456789    覆盖 TB_ADZONE_ID
  --broad               主搜索词无结果时启用精简焦段/别名补搜
  --resume              跳过 candidates.json 中已搜过的款式，适合断点续跑
  --refresh             已写入 listings.json 的款式也重新搜索、覆盖
  --help                显示本帮助`)
}

function parseArgs(argv) {
  const o = {
    platforms: null, brands: null, series: null, kind: null, ids: null, since: null,
    limit: Infinity, max: 5, delay: 600, broad: false, resume: false, refresh: false, plan: false, apply: false,
    dryRun: false, adzone: null, help: false
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const hasInline = a.startsWith('--') && a.includes('=')
    const flag = hasInline ? a.slice(0, a.indexOf('=')) : a
    const inline = hasInline ? a.slice(a.indexOf('=') + 1) : null
    const value = () => {
      if (inline != null) return inline
      const v = argv[++i]
      if (v == null) fail(flag + ' 缺少参数值')
      return v
    }
    const list = () => value().split(',').map(s => s.trim()).filter(Boolean)
    switch (flag) {
      case '--plan': o.plan = true; break
      case '--apply': o.apply = true; break
      case '--dry-run': o.dryRun = true; break
      case '--broad': o.broad = true; break
      case '--resume': o.resume = true; break
      case '--refresh': o.refresh = true; break
      case '--help': case '-h': o.help = true; break
      case '--platforms': o.platforms = list().map(s => s.toLowerCase()); break
      case '--brand': o.brands = [...(o.brands ?? []), ...list()]; break
      case '--series': o.series = [...(o.series ?? []), ...list()]; break
      case '--kind': o.kind = value(); break
      case '--ids': o.ids = [...(o.ids ?? []), ...list()]; break
      case '--since': o.since = Number(value()); break
      case '--limit': o.limit = Number(value()); break
      case '--max': o.max = Math.max(1, Number(value()) || 5); break
      case '--delay': o.delay = Math.max(0, Number(value()) || 0); break
      case '--adzone': o.adzone = value(); break
      default: fail('未知选项：' + a + '（用 --help 查看用法）')
    }
  }
  if (Number.isNaN(o.limit) || o.limit < 0) fail('--limit 需要非负整数')
  if (o.since != null && !Number.isFinite(o.since)) fail('--since 需要年份数字')
  if (o.platforms && o.platforms.some(s => !['tb', 'jd'].includes(s))) fail('--platforms 只能是 tb、jd 的组合')
  return o
}

function tbSettings() {
  const key = (process.env.TB_APP_KEY ?? '').trim()
  const secret = (process.env.TB_APP_SECRET ?? '').trim()
  let adzone = (o.adzone ?? process.env.TB_ADZONE_ID ?? '').trim()
  if (adzone.includes('_')) adzone = adzone.split('_').filter(Boolean).at(-1)
  const missing = []
  if (!key) missing.push('TB_APP_KEY')
  if (!secret) missing.push('TB_APP_SECRET')
  if (!adzone) missing.push('TB_ADZONE_ID')
  return { key, secret, adzone, missing }
}

function jdSettings() {
  const key = (process.env.JD_APP_KEY ?? '').trim()
  const secret = (process.env.JD_APP_SECRET ?? '').trim()
  const missing = []
  if (!key) missing.push('JD_APP_KEY')
  if (!secret) missing.push('JD_APP_SECRET')
  return { key, secret, missing }
}

function readMappings() {
  if (!existsSync(listingsPath)) return { data: {}, mapped: new Set() }
  let data
  try { data = JSON.parse(readFileSync(listingsPath, 'utf8')) }
  catch { fail('listings.json 不是合法 JSON，请先修正（应为以器材 ID 为键的对象）') }
  try {
    return { data, mapped: new Set(makeListings(data).map(l => `${l.id}:${l.source}`)) }
  } catch (e) {
    fail('listings.json 未通过校验：' + e.message)
  }
}

function selectProducts() {
  let list = catalog
  if (o.ids) {
    const ids = new Set(o.ids)
    const unknown = [...ids].filter(id => !catalog.some(p => p.id === id))
    if (unknown.length) fail('未知器材 ID：' + unknown.join(', ') + '（请核对 catalog.js 与 cameras.json）')
    list = list.filter(p => ids.has(p.id))
  }
  if (o.brands) {
    const wanted = o.brands.map(compact)
    list = list.filter(p => [p.brand, p.en].some(x => wanted.includes(compact(x))))
  }
  if (o.series) {
    const wanted = o.series.map(fold)
    list = list.filter(p => wanted.includes(fold(p.series)))
  }
  if (o.kind) {
    const k = fold(o.kind)
    const kind = ['camera', '机身'].includes(k) ? 'camera'
      : ['lens', '镜头'].includes(k) ? 'lens' : null
    if (!kind) fail('--kind 只能是 机身 / 镜头 或 camera / lens')
    list = list.filter(p => p.camera === (kind === 'camera'))
  }
  if (o.since != null) list = list.filter(p => productYear(p) >= o.since)
  return list
}

function loadCandidates() {
  if (!existsSync(candidatesPath)) return { version: 1, updatedAt: '', items: {} }
  let data
  try { data = JSON.parse(readFileSync(candidatesPath, 'utf8')) }
  catch { fail('candidates.json 不是合法 JSON，请修正或删除后重新生成') }
  if (!data || typeof data !== 'object' || typeof data.items !== 'object' || data.items === null) {
    fail('candidates.json 格式损坏，请删除后重新生成')
  }
  return data
}

function beijingNow() {
  return new Date(Date.now() + 28800000).toISOString().slice(0, 19).replace('T', ' ')
}

function writeOutputs(data) {
  data.version = 1
  data.updatedAt = beijingNow()
  writeFileSync(candidatesPath, JSON.stringify(data, null, 2) + '\n')
  writeFileSync(candidatesMdPath, renderCandidatesMd(data) + '\n')
}

function transferChoice(prev, next) {
  if (!prev || prev.choice == null) return
  if (prev.choice === false) { next.choice = false; return }
  const ext = typeof prev.choice === 'number'
    ? prev.candidates?.[prev.choice]?.external
    : (typeof prev.choice === 'string' ? prev.choice : null)
  if (!ext) return
  const idx = next.candidates.findIndex(c => c.external === ext)
  if (idx >= 0) next.choice = idx
}

async function postJson(url, params) {
  for (let attempt = 0; ; attempt++) {
    let res
    try {
      res = await fetch(url, {
        method: 'POST', body: params.toString(),
        headers: { 'content-type': 'application/x-www-form-urlencoded;charset=utf-8' },
        redirect: 'error', signal: AbortSignal.timeout(15000)
      })
    } catch (e) {
      if (attempt < 2) { await sleep(1000 * (attempt + 1)); continue }
      throw Error('网络请求失败：' + e.message)
    }
    if (res.status === 429 || res.status >= 500) {
      if (attempt < 2) { await sleep(2000 * (attempt + 1)); continue }
      throw Error('HTTP ' + res.status)
    }
    if (!res.ok) throw Error('HTTP ' + res.status)
    return res.json()
  }
}

async function searchOnce(source, term, cfg) {
  const now = Date.now()
  const params = source === 'tb'
    ? signedParams('taobao.tbk.dg.material.optional.upgrade', '2.0',
      { q: term, page_size: '20', page_no: '1', adzone_id: String(cfg.adzone) },
      cfg.key, cfg.secret, now)
    : signedParams('jd.union.open.goods.query', '1.0',
      { param_json: JSON.stringify({ goodsReqDTO: { keyword: term, pageIndex: 1, pageSize: 20 } }) },
      cfg.key, cfg.secret, now)
  const json = await postJson(endpoints[source], params)
  return source === 'tb' ? readTbSearch(json) : readJdSearch(json)
}

function hintFor(source, err) {
  const text = err.message ?? String(err)
  if (source === 'tb') {
    if (/permission|scope|权限|isv\.permission/i.test(text)) {
      return '当前应用没有商品物料搜索权限。到 open.alimama.com（淘宝联盟开放平台）为这个 AppKey 申请「淘宝客【推广者】商品物料获取」权限包（含 taobao.tbk.dg.material.optional.upgrade），审核通过后再运行。'
    }
    if (/adzone|推广位|missing-parameter|invalid-parameter|参数/i.test(text)) {
      return '确认 TB_ADZONE_ID 是推广位 ID（mm_xxx_xxx_数字 的最后一段纯数字）。可在 pub.alimama.com → 推广管理 → 推广位管理里新建或查看推广位。'
    }
    if (/appkey|app_key|invalid-app|sign|签名/i.test(text)) {
      return '检查 .env 里的 TB_APP_KEY、TB_APP_SECRET 是否完整且没有多余空格。'
    }
    if (/limit|qps|flow|频繁/i.test(text)) {
      return '调用频率受限，稍后重试，或加大 --delay（例如 --delay 1200）。'
    }
    return '对照 open.taobao.com 的接口文档检查应用权限、推广位与参数。'
  }
  if (/token|授权/i.test(text)) {
    return '京东关键词查询需要联盟开放平台权限与有效授权，请到 union.jd.com 开放平台确认应用状态并重新授权。'
  }
  if (/permission|权限|method|api|scope|无权限|不合法/i.test(text)) {
    return '到 union.jd.com → 开放平台，为该应用申请 jd.union.open.goods.query（关键词商品查询）接口权限，并确认已加入联盟推广。'
  }
  if (/appkey|app_key|sign|签名/i.test(text)) {
    return '检查 .env 里的 JD_APP_KEY、JD_APP_SECRET 是否完整且没有多余空格。'
  }
  if (/limit|qps|flow|频繁/i.test(text)) {
    return '调用频率受限，稍后重试，或加大 --delay（例如 --delay 1200）。'
  }
  return '对照 union.jd.com 开放平台文档检查应用权限与参数。'
}

async function runFind() {
  const requested = o.platforms ?? ['tb', 'jd']
  const settings = { tb: tbSettings(), jd: jdSettings() }
  const labels = { tb: '淘宝', jd: '京东' }
  const configured = requested.filter(s => settings[s].missing.length === 0)

  if (!o.plan) {
    const problems = requested.filter(s => settings[s].missing.length)
      .map(s => `  - ${labels[s]}：缺少 ${settings[s].missing.join('、')}`)
    if (!configured.length) {
      fail('没有可用的采集平台：\n' + problems.join('\n')
        + '\n\n在 .env 中补齐后重试。淘宝还需要推广位（pub.alimama.com → 推广管理 → 推广位管理），'
        + '京东需要在 union.jd.com 开放平台申请商品查询权限。\n可先运行 npm run candidates -- --plan 检查关键词与范围。')
    }
    for (const line of problems) console.log(`跳过未配置的平台 ${line.trim()}`)
  }

  const ordered = priorityOrder(selectProducts())
  if (!ordered.length) {
    console.log('没有匹配筛选条件的器材。')
    return
  }
  const { mapped } = readMappings()
  // Plan mode previews against configured platforms, or everything when none is ready yet.
  const targetSources = o.plan ? (configured.length ? configured : requested) : configured
  const fullyMapped = p => !o.refresh && targetSources.length > 0
    && targetSources.every(s => mapped.has(`${p.id}:${s}`))
  const skipped = ordered.filter(x => fullyMapped(x.p)).length
  let queue = ordered.filter(x => !fullyMapped(x.p))
  if (Number.isFinite(o.limit)) queue = queue.slice(0, o.limit)

  if (o.plan) {
    console.log(`计划查询 ${queue.length} 款（目录筛选后 ${ordered.length} 款，已写入 listings.json 跳过 ${skipped} 款）`)
    for (const s of requested) {
      const cfg = settings[s]
      console.log(cfg.missing.length
        ? `  ${labels[s]}：未就绪（缺少 ${cfg.missing.join('、')}）`
        : `  ${labels[s]}：已配置${s === 'tb' ? `（推广位 ${cfg.adzone}）` : ''}`)
    }
    console.log('')
    for (const tier of TIERS) {
      const rows = queue.filter(x => x.tier === tier.key)
      if (!rows.length) continue
      console.log(`${tier.label}（${rows.length} 款）`)
      for (const { p } of rows) {
        console.log(`${tier.key}  ${p.camera ? '机身' : '镜头'}  ${p.id.padEnd(10)} ${productName(p)}  → 搜索词：${searchTerms(p).join(' ｜ ')}`)
      }
      console.log('')
    }
    if (!queue.length) console.log('队列为空：可加 --refresh 或放宽筛选条件。')
    return
  }

  const data = loadCandidates()
  const aborted = {}
  const stats = { tb: 0, jd: 0 }
  let done = 0, requests = 0, changed = false

  console.log(`开始搜索 ${queue.length} 款（目录 ${ordered.length} 款，已写入 listings.json 跳过 ${skipped} 款）：${configured.map(s => labels[s]).join('、')}`)
  for (const info of queue) {
    const p = info.p
    const item = data.items[p.id] ?? {}
    const needed = configured.filter(s => (o.refresh || !mapped.has(`${p.id}:${s}`))
      && !(o.resume && item[s]?.queries?.length))
    if (!needed.length) continue
    item.name = productName(p)
    item.kind = p.camera ? '机身' : '镜头'
    item.tier = info.tier
    const parts = []
    for (const source of needed) {
      if (aborted[source]) continue
      const prev = item[source]
      const entry = { query: null, queries: [], choice: null, rejected: 0, candidates: [] }
      let got = false
      const terms = o.broad ? [...searchTerms(p), ...fallbackSearchTerms(p)] : searchTerms(p)
      for (const term of terms) {
        if (requests > 0 && o.delay > 0) await sleep(o.delay)
        requests++
        let rows
        try {
          rows = await searchOnce(source, term, settings[source])
        } catch (err) {
          aborted[source] = {
            message: err instanceof MarketError ? err.message : String(err.message ?? err),
            hint: hintFor(source, err)
          }
          break
        }
        entry.queries.push(term)
        const ranked = rankCandidates(p, rows, o.max)
        entry.rejected = ranked.rejected
        if (ranked.candidates.length) {
          entry.query = term
          entry.candidates = ranked.candidates
          got = true
          break
        }
      }
      if (got === false && entry.queries.length === 0) {
        // Request failed before the first query: keep the previous entry untouched.
        parts.push(`${labels[source]}：请求失败`)
        continue
      }
      if (!got) entry.query = entry.queries[0] ?? null
      if (prev) transferChoice(prev, entry)
      item[source] = entry
      changed = true
      if (entry.candidates.length) stats[source]++
      parts.push(`${labels[source]}：${entry.candidates.length} 个候选${entry.query ? `（${entry.query}）` : ''}`)
    }
    if (parts.length && (item.tb || item.jd)) data.items[p.id] = item
    done++
    if (parts.length) console.log(`[${done}/${queue.length}] ${item.name} · ${parts.join(' · ')}`)
    if (changed) writeOutputs(data)
    if (configured.every(s => aborted[s])) {
      console.log('\n所有平台都已中止，保留已完成的部分。')
      break
    }
  }

  if (!queue.length) {
    console.log('没有需要搜索的款式：可加 --refresh 或调整筛选条件。')
    return
  }
  if (changed) writeOutputs(data)
  console.log(`\n完成：处理 ${done} 款；有候选：淘宝 ${stats.tb} 款、京东 ${stats.jd} 款。`)
  console.log(changed
    ? `结果已写入 ${path.basename(candidatesPath)} 与 ${path.basename(candidatesMdPath)}。`
    : '本次没有可写入的候选结果，未生成或修改 candidates.json。')
  for (const [source, info] of Object.entries(aborted)) {
    console.log(`\n${labels[source]}已中止：${info.message}\n建议：${info.hint}`)
  }
  if (Object.keys(aborted).length) process.exitCode = 1
  if (changed) {
    console.log('\n下一步：打开 candidates.md 核对候选；把 candidates.json 里对应条目的 choice 改成候选序号（如 0）'
      + '或商品 ID，然后运行：\n  npm run candidates -- --apply\n写入 listings.json 后重启 npm start。')
  }
}

function runApply() {
  if (!existsSync(candidatesPath)) fail('找不到 candidates.json，请先运行 npm run candidates')
  let data
  try { data = JSON.parse(readFileSync(candidatesPath, 'utf8')) }
  catch { fail('candidates.json 不是合法 JSON，请修正后再执行 --apply') }
  const picks = {}
  const chosen = []
  const errors = []
  const seenExternal = new Map()
  for (const [id, item] of Object.entries(data.items ?? {})) {
    for (const source of ['tb', 'jd']) {
      const entry = item?.[source]
      if (!entry || entry.choice == null || entry.choice === false) continue
      let cand
      try { cand = resolveChoice(entry, entry.choice) }
      catch (e) { errors.push(`${id} ${source}：${e.message}`); continue }
      if (!cand) continue
      const key = `${source}:${cand.external}`
      if (seenExternal.has(key)) {
        errors.push(`${id} ${source}：商品 ${cand.external} 已被 ${seenExternal.get(key)} 选用，同一平台不能复用`)
        continue
      }
      seenExternal.set(key, id)
      ;(picks[id] ??= {})[source] = cand.external
      chosen.push({ id, source, cand })
    }
  }
  if (errors.length) {
    console.error('以下选择未通过校验，未写入任何内容：\n  ' + errors.join('\n  '))
    process.exit(1)
  }
  if (!chosen.length) {
    console.log('candidates.json 里还没有设置任何 choice（序号或商品 ID），未修改 listings.json。')
    return
  }
  let existing = {}
  if (existsSync(listingsPath)) {
    try { existing = JSON.parse(readFileSync(listingsPath, 'utf8')) }
    catch { fail('listings.json 不是合法 JSON，请先修正') }
  }
  let merged
  try { merged = mergeListings(existing, picks) }
  catch (e) { fail('listings.json 校验失败：' + e.message) }
  const labels = { tb: '淘宝', jd: '京东' }
  for (const { id, source, cand } of chosen) {
    const price = cand.price == null ? '—' : '¥' + cand.price.toLocaleString('en-US', { maximumFractionDigits: 2 })
    console.log(`${id} ${labels[source]} → ${cand.external} · ${price} · ${cand.title}`)
  }
  if (o.dryRun) {
    console.log(`\n--dry-run：将写入 ${chosen.length} 条映射到 listings.json，但本次未写入。`)
    return
  }
  writeFileSync(listingsPath, JSON.stringify(merged, null, 2) + '\n')
  console.log(`\n已把 ${chosen.length} 条映射写入 listings.json（校验通过）。重启 npm start 后生效，`
    + '用 /api/products 的 collector.sources 与对应详情核对报价。')
}
