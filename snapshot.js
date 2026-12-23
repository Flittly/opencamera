// Read-only price snapshot exporter and fallback store.
// Lets cloners without API keys view real collected prices, 30/90-day trends,
// and used-market references out of the box without exposing secrets or
// marketplace external IDs, while keeping configured live SQLite setups untouched.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { catalog } from './catalog.js'
import { isNewCamera, releaseWindow } from './camera-releases.js'
import { dateKey, makeListings, sources } from './prices.js'

const day = 86400000
const root = fileURLToPath(new URL('./', import.meta.url))
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function shouldUseSnapshot({ hasLiveSource, env = process.env } = {}) {
  if (hasLiveSource) return false
  return String(env?.PRICE_SNAPSHOT ?? 'on').trim().toLowerCase() !== 'off'
}

function validCents(v) {
  return Number.isSafeInteger(v) && v > 0
}

function validUsedQuote(q) {
  if (!q || typeof q !== 'object') return false
  if (!['kakaku', 'kamerastore', 'zhuanzhuan', 'xianyu'].includes(q.source)) return false
  if (!validCents(q.cents) || !Number.isSafeInteger(q.at) || q.at <= 0) return false
  return true
}

export function buildSnapshot({
  listingsFile = path.join(root, 'listings.json'),
  liveDbFile = path.join(root, 'data', 'live.sqlite'),
  usedDbFile = path.join(root, 'data', 'used.sqlite'),
  now = Date.now(),
  historyDays = 90,
  maxAgeDays = 7
} = {}) {
  const retail = {}
  const retailCameraRefs = new Set()
  const camRefById = new Map(catalog.filter(p => p.camera && p.reference).map(p => [p.id, p.reference]))
  const cameraRefs = new Set(camRefById.values())
  let latestAt = 0

  if (existsSync(listingsFile) && existsSync(liveDbFile)) {
    const mapping = JSON.parse(readFileSync(listingsFile, 'utf8').replace(/^\uFEFF/, ''))
    const listings = makeListings(mapping)
    const byId = Map.groupBy(listings, l => l.id)
    const db = new DatabaseSync(liveDbFile, { readOnly: true })
    try {
      const hasQuotes = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='quotes'").get()
      if (hasQuotes) {
        const start = Date.parse(dateKey(now) + 'T00:00:00+08:00') - (historyDays - 1) * day
        const minFresh = now - maxAgeDays * day
        const query = db.prepare(
          'SELECT date, MAX(at) AS at, cents FROM quotes WHERE id=? AND source=? AND external=? AND at>=? GROUP BY date ORDER BY date'
        )
        for (const p of catalog) {
          const itemListings = byId.get(p.id)
          if (!itemListings?.length) continue
          const channels = {}
          for (const l of itemListings) {
            const rows = query.all(p.id, l.source, l.external, start).filter(r => validCents(r.cents))
            if (!rows.length) continue
            const last = rows.at(-1)
            if (last.at < minFresh) continue
            const daily = Object.fromEntries(rows.map(r => [r.date, r.cents]))
            channels[l.source] = { cents: last.cents, at: last.at, daily }
            if (last.at > latestAt) latestAt = last.at
          }
          if (Object.keys(channels).length) {
            retail[p.id] = channels
            const ref = camRefById.get(p.id)
            if (ref) retailCameraRefs.add(ref)
          }
        }
      }
    } finally {
      db.close()
    }
  }

  const used = {}
  if (existsSync(usedDbFile)) {
    const db = new DatabaseSync(usedDbFile, { readOnly: true })
    try {
      const tables = new Set(
        db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name)
      )
      const picked = new Map()
      if (tables.has('used_quotes')) {
        for (const row of db.prepare('SELECT ref, quote FROM used_quotes WHERE quote IS NOT NULL').all()) {
          if (!cameraRefs.has(row.ref) || retailCameraRefs.has(row.ref)) continue
          try {
            const q = JSON.parse(row.quote)
            if (validUsedQuote(q)) picked.set(row.ref, q)
          } catch {}
        }
      }
      if (tables.has('cn_quotes')) {
        const minFresh = now - maxAgeDays * day
        for (const row of db.prepare('SELECT ref, quote FROM cn_quotes WHERE quote IS NOT NULL').all()) {
          if (!cameraRefs.has(row.ref) || retailCameraRefs.has(row.ref)) continue
          try {
            const q = JSON.parse(row.quote)
            if (validUsedQuote(q) && q.at >= minFresh) picked.set(row.ref, q)
          } catch {}
        }
      }
      for (const ref of [...picked.keys()].sort()) {
        const q = picked.get(ref)
        used[ref] = q
        if (q.at > latestAt) latestAt = q.at
      }
    } finally {
      db.close()
    }
  }

  const generatedAt = latestAt || now
  return {
    version: 1,
    generatedAt,
    date: dateKey(generatedAt),
    retail,
    used
  }
}

export function formatSnapshot(snapshot) {
  const retailLines = Object.entries(snapshot.retail)
    .map(([id, ch]) => `    ${JSON.stringify(id)}: ${JSON.stringify(ch)}`)
  const usedLines = Object.entries(snapshot.used)
    .map(([ref, q]) => `    ${JSON.stringify(ref)}: ${JSON.stringify(q)}`)
  return '{\n'
    + `  "version": ${snapshot.version},\n`
    + `  "generatedAt": ${snapshot.generatedAt},\n`
    + `  "date": ${JSON.stringify(snapshot.date)},\n`
    + '  "retail": {\n' + retailLines.join(',\n') + (retailLines.length ? '\n' : '') + '  },\n'
    + '  "used": {\n' + usedLines.join(',\n') + (usedLines.length ? '\n' : '') + '  }\n'
    + '}\n'
}

export function exportSnapshot({
  outFile = path.join(root, 'price-snapshot.json'),
  ...opts
} = {}) {
  const snapshot = buildSnapshot(opts)
  const text = formatSnapshot(snapshot)
  writeFileSync(outFile, text, 'utf8')
  return {
    snapshot,
    bytes: Buffer.byteLength(text, 'utf8'),
    retailCount: Object.keys(snapshot.retail).length,
    usedCount: Object.keys(snapshot.used).length
  }
}

export function validateSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== 1) return null
  if (!Number.isSafeInteger(raw.generatedAt) || raw.generatedAt <= 0) return null
  if (typeof raw.date !== 'string' || !DATE_RE.test(raw.date)) return null
  const catalogIds = new Set(catalog.map(p => p.id))
  const cameraRefs = new Set(catalog.filter(p => p.camera && p.reference).map(p => p.reference))
  const retail = {}
  if (raw.retail && typeof raw.retail === 'object') {
    for (const [id, channels] of Object.entries(raw.retail)) {
      if (!catalogIds.has(id) || !channels || typeof channels !== 'object') continue
      const clean = {}
      for (const source of sources) {
        const entry = channels[source]
        if (!entry || typeof entry !== 'object') continue
        if (!validCents(entry.cents) || !Number.isSafeInteger(entry.at) || entry.at <= 0) continue
        const daily = {}
        if (entry.daily && typeof entry.daily === 'object') {
          for (const [d, c] of Object.entries(entry.daily)) {
            if (DATE_RE.test(d) && validCents(c)) daily[d] = c
          }
        }
        const atDay = dateKey(entry.at)
        if (!daily[atDay]) daily[atDay] = entry.cents
        clean[source] = { cents: entry.cents, at: entry.at, daily }
      }
      if (Object.keys(clean).length) retail[id] = clean
    }
  }
  const used = {}
  if (raw.used && typeof raw.used === 'object') {
    for (const [ref, q] of Object.entries(raw.used)) {
      if (cameraRefs.has(ref) && validUsedQuote(q)) used[ref] = q
    }
  }
  return { version: 1, generatedAt: raw.generatedAt, date: raw.date, retail, used }
}

export function loadSnapshot(file = path.join(root, 'price-snapshot.json')) {
  if (!existsSync(file)) return null
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
    const valid = validateSnapshot(raw)
    if (!valid) return null
    if (!Object.keys(valid.retail).length && !Object.keys(valid.used).length) return null
    return valid
  } catch {
    return null
  }
}

export function openSnapshotStore(snapshot) {
  let retailAnchor = 0
  for (const channels of Object.values(snapshot.retail)) {
    for (const source of sources) {
      if (channels[source]?.at > retailAnchor) retailAnchor = channels[source].at
    }
  }
  const anchor = retailAnchor || snapshot.generatedAt
  const anchorDate = dateKey(anchor)
  const dates30 = Array.from({ length: 30 }, (_, i) => dateKey(anchor - (29 - i) * day))

  function history(id, days = 30) {
    const startKey = dateKey(anchor - (days - 1) * day)
    const channels = snapshot.retail[id]
    const offers = {}
    if (!channels) return { now: anchor, offers }
    for (const source of sources) {
      const entry = channels[source]
      if (!entry) continue
      const atDay = dateKey(entry.at)
      const points = Object.entries(entry.daily)
        .filter(([d]) => d >= startKey && d <= anchorDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([d, cents]) => {
          const ts = d === atDay
            ? entry.at
            : Math.min(Date.parse(d + 'T12:00:00+08:00'), anchor)
          return [ts, cents]
        })
      if (!points.length) continue
      offers[source] = { cents: entry.cents, at: entry.at, stale: false, points }
    }
    return { now: anchor, offers }
  }

  function products(now = Date.now()) {
    const window = releaseWindow(dateKey(now))
    return catalog.map(({ base, ...p }) => {
      const channels = snapshot.retail[p.id]
      const offers = {}
      const daily = {}
      if (channels) {
        for (const source of sources) {
          const entry = channels[source]
          if (!entry) continue
          offers[source] = { cents: entry.cents, at: entry.at, stale: false }
          for (const [d, cents] of Object.entries(entry.daily)) {
            daily[d] = Math.min(daily[d] ?? Infinity, cents)
          }
        }
      }
      const valid = Object.values(offers)
      const price = valid.length ? Math.min(...valid.map(o => o.cents)) : null
      const week = daily[dates30.at(-8)]
      const change = price && week ? (price - week) / week * 100 : null
      const trend = dates30.map(d => daily[d] ?? null)
      return { ...p, isNew: isNewCamera(p, window), price, change, trend, offers }
    })
  }

  function attachUsed(items) {
    return items.map(p => {
      if (!p.camera || !p.reference || p.price != null || p.used) return p
      const q = snapshot.used[p.reference]
      return q ? { ...p, used: q } : p
    })
  }

  return {
    date: snapshot.date,
    generatedAt: snapshot.generatedAt,
    products,
    history,
    attachUsed
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isMain) {
  const args = process.argv.slice(2)
  if (args.includes('--help') || args.includes('-h')) {
    console.log('用法：npm run snapshot [-- --out price-snapshot.json]\n\n从本地 listings.json、data/live.sqlite 和 data/used.sqlite 导出只读价格快照（不含密钥与外部商品 ID）。')
    process.exit(0)
  }
  const outIdx = args.indexOf('--out')
  const outFile = outIdx >= 0 && args[outIdx + 1] ? path.resolve(args[outIdx + 1]) : path.join(root, 'price-snapshot.json')
  const { snapshot, bytes, retailCount, usedCount } = exportSnapshot({ outFile })
  const kb = (bytes / 1024).toFixed(1)
  console.log(`已导出价格快照 ${path.basename(outFile)}（日期 ${snapshot.date}，体积 ${kb} KB）：电商价 ${retailCount} 款 + 二手参考价 ${usedCount} 款 = ${retailCount + usedCount}/${catalog.length} 款。`)
}
