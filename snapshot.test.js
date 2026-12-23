import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { makeListings, openStore } from './prices.js'
import {
  buildSnapshot, exportSnapshot, loadSnapshot, openSnapshotStore, shouldUseSnapshot, validateSnapshot
} from './snapshot.js'

const day = 86400000
const now = Date.parse('2026-12-23T12:00:00Z') // 20:00 Beijing time

test('snapshot mode is strictly disabled whenever any live source is configured or PRICE_SNAPSHOT=off', () => {
  assert.equal(shouldUseSnapshot({ hasLiveSource: true, env: {} }), false)
  assert.equal(shouldUseSnapshot({ hasLiveSource: true, env: { PRICE_SNAPSHOT: 'on' } }), false)
  assert.equal(shouldUseSnapshot({ hasLiveSource: false, env: { PRICE_SNAPSHOT: 'off' } }), false)
  assert.equal(shouldUseSnapshot({ hasLiveSource: false, env: { PRICE_SNAPSHOT: 'OFF' } }), false)
  assert.equal(shouldUseSnapshot({ hasLiveSource: false, env: {} }), true)
  assert.equal(shouldUseSnapshot({ hasLiveSource: false, env: { PRICE_SNAPSHOT: 'on' } }), true)
})

test('exportSnapshot aggregates daily closes without external IDs and skips used quotes for retail-priced bodies', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'opencamera-snapshot-'))
  try {
    const listingsFile = path.join(dir, 'listings.json')
    const liveDbFile = path.join(dir, 'live.sqlite')
    const usedDbFile = path.join(dir, 'used.sqlite')
    const outFile = path.join(dir, 'price-snapshot.json')

    const mapping = { a74: { tb: 'secret-tb-id-123' }, fe24: { tb: 'secret-lens-456' } }
    writeFileSync(listingsFile, JSON.stringify(mapping))
    const listings = makeListings(mapping)
    const store = openStore(liveDbFile, listings, day)
    const [a74, fe24] = listings
    // 7 days ago and today for a74 (with two polls today -> latest wins for daily close)
    store.save(a74, 1700000, now - 7 * day)
    store.save(a74, 1650000, now - 3600000)
    store.save(a74, 1530000, now)
    // Stale quote (>7 days old) for fe24 should not be exported
    store.save(fe24, 1194900, now - 10 * day)
    store.close()

    const usedDb = new DatabaseSync(usedDbFile)
    usedDb.exec(`CREATE TABLE used_quotes(ref TEXT PRIMARY KEY, checked INTEGER NOT NULL, quote TEXT);`)
    const writeUsed = usedDb.prepare('INSERT INTO used_quotes VALUES(?,?,?)')
    // a74 ref (K0001399884) already has retail -> omitted from snapshot.used
    writeUsed.run('K0001399884', now, JSON.stringify({ source: 'kakaku', yen: 200000, cents: 900000, rateDate: '2026-12-22', at: now }))
    // rx100m6 ref (K0001060329) has no retail -> exported to snapshot.used
    writeUsed.run('K0001060329', now, JSON.stringify({ source: 'kakaku', yen: 122000, cents: 506000, rateDate: '2026-12-22', at: now }))
    usedDb.close()

    const result = exportSnapshot({ listingsFile, liveDbFile, usedDbFile, outFile, now })
    assert.equal(result.retailCount, 1)
    assert.equal(result.usedCount, 1)

    const rawText = readFileSync(outFile, 'utf8')
    assert(!rawText.includes('secret-tb-id-123'), 'external ID must never appear in snapshot')
    assert(!rawText.includes('secret-lens-456'), 'external ID must never appear in snapshot')

    const loaded = loadSnapshot(outFile)
    assert.ok(loaded)
    assert.equal(loaded.date, '2026-12-23')
    assert.equal(loaded.retail.a74.tb.cents, 1530000)
    assert.equal(loaded.retail.fe24, undefined)
    assert.equal(loaded.used.K0001399884, undefined)
    assert.equal(loaded.used.K0001060329.cents, 506000)

    // Snapshot store remains valid even weeks after snapshot date
    const snapStore = openSnapshotStore(loaded)
    const futureNow = now + 30 * day
    const prods = snapStore.products(futureNow)
    const pA74 = prods.find(p => p.id === 'a74')
    assert.equal(pA74.price, 1530000)
    assert.equal(pA74.offers.tb.stale, false)
    assert.equal(Math.round(pA74.change), -10)
    assert.equal(pA74.trend.at(-1), 1530000)
    assert.equal(pA74.trend.at(-8), 1700000)

    const hist = snapStore.history('a74', 30)
    assert.equal(hist.now, now)
    assert.equal(hist.offers.tb.points.length, 2)
    assert.equal(hist.offers.tb.points.at(-1)[1], 1530000)

    // attachUsed fills missing used quotes but NEVER overrides fresh live used.sqlite quotes
    const liveUsed = { source: 'kakaku', yen: 110000, cents: 460000, rateDate: '2027-01-20', at: futureNow }
    const withFallback = snapStore.attachUsed(prods)
    assert.equal(withFallback.find(p => p.id === 'rx100m6').used.cents, 506000)
    const withLive = snapStore.attachUsed(prods.map(p => p.id === 'rx100m6' ? { ...p, used: liveUsed } : p))
    assert.equal(withLive.find(p => p.id === 'rx100m6').used.cents, 460000)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('missing or malformed snapshot files fail safely to null', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'opencamera-snap-bad-'))
  try {
    assert.equal(loadSnapshot(path.join(dir, 'nope.json')), null)
    const bad = path.join(dir, 'bad.json')
    writeFileSync(bad, '{not-json')
    assert.equal(loadSnapshot(bad), null)
    assert.equal(validateSnapshot({ version: 999, generatedAt: now, date: '2026-12-23' }), null)
    const empty = buildSnapshot({
      listingsFile: path.join(dir, 'no-listings.json'),
      liveDbFile: path.join(dir, 'no-live.sqlite'),
      usedDbFile: path.join(dir, 'no-used.sqlite'),
      now
    })
    assert.deepEqual(empty.retail, {})
    assert.deepEqual(empty.used, {})
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
