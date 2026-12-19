import { DatabaseSync } from 'node:sqlite'
import { catalog } from './catalog.js'

const day = 86400000
export const dateKey = time => new Date(time+28800000).toISOString().slice(0,10)
export const sources = ['jd','tb']

export function makeListings(mapping, demo) {
  const listings = []
  for (const id of Object.keys(mapping)) {
    if (!catalog.some(p=>p.id === id)) throw Error('未知器材 '+id)
  }
  for (const {id,base} of catalog) {
    if (demo && !base) continue
    for (const source of sources) {
      const external = demo ? id : mapping[id]?.[source]
      if (!external) continue
      const valid = source === 'jd' ? /^\d+$/ : /^[a-zA-Z0-9_=-]+$/
      if (!demo && (typeof external !== 'string' || !valid.test(external) ||
        listings.some(l=>l.source===source && l.external===external))) {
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
      return {...p,price,change,trend,offers}
    })
  }

  function seed(now) {
    const today = Date.parse(dateKey(now)+'T00:00:00+08:00')
    db.exec('BEGIN')
    for (const [index,p] of catalog.entries()) {
      const direction = [-1,-1,1,-1,1,-1][index%6]
      if (!p.base) continue
      for (const l of byProduct.get(p.id)??[]) {
        const extra = (l.source==='jd') !== (index%3===1) ? Math.floor(p.base*.025) : 0
        for (let i=89;i>=0;i--) {
          const at = today-i*day
          const noise = Math.sin(at/day*7.61+index*45+extra)*354.7
          const diff = i ? Math.round(p.base*((noise-Math.floor(noise)-.5)*.026
            + Math.sin(i*.75+index)*.008-direction*Math.min(i,30)*.0026)/10)*10 : 0
          save(l,(p.base+extra+diff)*100,at)
        }
      }
    }
    db.exec('COMMIT')
  }
  return {save,history,products,seed,close:()=>db.close()}
}
