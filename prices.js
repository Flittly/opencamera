import { DatabaseSync } from 'node:sqlite'
import { catalog } from './catalog.js'
import { isNewCamera, releaseWindow } from './camera-releases.js'

const day = 86400000
export const dateKey = time => new Date(time+28800000).toISOString().slice(0,10)
export const sources = ['jd','tb']

// Only listings explicitly mapped to a marketplace product ID are collected.
// An empty mapping is valid: the site still runs and reports no marketplace quotes.
export function makeListings(mapping) {
  if (!mapping || typeof mapping !== 'object' || Array.isArray(mapping)) {
    throw Error('listings.json 应为以器材 ID 为键的对象')
  }
  for (const id of Object.keys(mapping)) {
    if (!catalog.some(p=>p.id === id)) throw Error('未知器材 '+id)
  }
  const listings = []
  for (const {id} of catalog) {
    const entry = mapping[id]
    if (!entry) continue
    if (typeof entry !== 'object' || Array.isArray(entry)) throw Error('商品配置应为对象 '+id)
    for (const source of sources) {
      const external = entry[source]
      if (!external) continue
      const valid = source === 'jd' ? /^\d+$/ : /^[a-zA-Z0-9_=-]+$/
      if (typeof external !== 'string' || !valid.test(external) ||
        listings.some(l=>l.source===source && l.external===external)) {
        throw Error('商品标识无效或重复 '+id+' '+source)
      }
      listings.push({id,source,external})
    }
  }
  return listings
}

export function openStore(file, listings, ttl) {
  const byProduct = Map.groupBy(listings,l=>l.id)
  const db = new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS quotes(
      id TEXT, source TEXT, external TEXT, at INTEGER, date TEXT,
      cents INTEGER NOT NULL CHECK(cents>0),
      PRIMARY KEY(id,source,external,at)
    ) WITHOUT ROWID;`)
  const insert = db.prepare('INSERT OR IGNORE INTO quotes VALUES(?,?,?,?,?,?)')
  const save = ({id,source,external},cents,at) => insert.run(id,source,external,at,dateKey(at),cents)
  const where = 'FROM quotes WHERE id=? AND source=? AND external=? AND at>=?'
  const raw = db.prepare('SELECT date,at,cents '+where+' ORDER BY at')
  // SQLite's single MAX selects the other fields from that same row.
  const latestByDay = db.prepare('SELECT date,MAX(at) AS at,cents '+where+' GROUP BY date ORDER BY date')
  const latestSample = db.prepare('SELECT MAX(at) AS at FROM quotes WHERE source=?')

  function history(id,days,now,detail=false) {
    const start = Date.parse(dateKey(now)+'T00:00:00+08:00')-(days-1)*day
    const offers = {}
    for (const l of byProduct.get(id)??[]) {
      const rows = (detail?raw:latestByDay).all(id,l.source,l.external,start)
      if (!rows.length) continue
      const {cents,at} = rows.at(-1)
      // Keep each channel's last observation of each Beijing calendar day.
      const daily = Object.fromEntries(rows.map(r=>[r.date,r.cents]))
      offers[l.source] = {cents,at,stale:now-at>ttl,daily}
      if (detail) offers[l.source].points = rows.map(r=>[r.at,r.cents])
    }
    return offers
  }

  function products(now) {
    const window = releaseWindow(dateKey(now))
    const dates = Array.from({length:30},(_,i)=>dateKey(now-(29-i)*day))
    return catalog.map(({base,...p})=>{
      const offers = history(p.id,30,now)
      const valid = Object.values(offers).filter(o=>!o.stale)
      const price = valid.length ? Math.min(...valid.map(o=>o.cents)) : null
      const daily = {}
      for (const o of Object.values(offers)) {
        for (const [k,v] of Object.entries(o.daily)) daily[k]=Math.min(daily[k]??Infinity,v)
        delete o.daily
      }
      const week = daily[dates.at(-8)]
      const change = price && week ? (price-week)/week*100 : null
      const trend = dates.map(date=>daily[date]??null)
      return {...p,isNew:isNewCamera(p,window),price,change,trend,offers}
    })
  }

  function lastAt(source) {
    return latestSample.get(source)?.at ?? null
  }

  return {save,history,products,lastAt,close:()=>db.close()}
}
