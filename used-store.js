import { DatabaseSync } from 'node:sqlite'
import { collectUsed } from './used-market.js'

const day=86400000
const needsReference=p=>p.camera && p.reference && p.price==null

// The cache only stores public used-market observations. It never writes to platform history.
export function openUsedStore(file,domestic=null) {
  const db=new DatabaseSync(file)
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS used_quotes(
      ref TEXT PRIMARY KEY, checked INTEGER NOT NULL, quote TEXT
    );
    CREATE TABLE IF NOT EXISTS cn_quotes(
      ref TEXT PRIMARY KEY, checked INTEGER NOT NULL, quote TEXT
    );
    CREATE TABLE IF NOT EXISTS used_poll(id INTEGER PRIMARY KEY, next INTEGER NOT NULL);
    INSERT OR IGNORE INTO used_poll VALUES(1,0),(2,0);`)
  const claim=db.prepare('UPDATE used_poll SET next=? WHERE id=? AND next<=?')
  const getRows=db.prepare('SELECT ref,checked,quote FROM used_quotes')
  const getChina=db.prepare('SELECT ref,checked,quote FROM cn_quotes')
  const writeChina=db.prepare('INSERT OR REPLACE INTO cn_quotes VALUES(?,?,?)')
  const write=db.prepare('INSERT OR REPLACE INTO used_quotes VALUES(?,?,?)')

  function localQuotes(now) {
    const result=new Map()
    for(const row of getChina.all()){
      const quote=JSON.parse(row.quote)
      if(quote && quote.at<=now && now-quote.at<day)result.set(row.ref,quote)
    }
    return result
  }

  function attach(products,now) {
    const local=localQuotes(now)
    const rows=new Map(getRows.all().map(row=>[row.ref,row]))
    return products.map(p=>{
      if(!needsReference(p))return p
      if(local.has(p.reference))return {...p,used:local.get(p.reference)}
      const row=rows.get(p.reference)
      if(!row?.quote || row.checked>now || now-row.checked>=7*day)return p
      return {...p,used:JSON.parse(row.quote)}
    })
  }

  async function refresh(products,now,collect=collectUsed) {
    const missing=products.filter(needsReference)
    if(domestic && missing.length){
      const last=new Map(getChina.all().map(r=>[r.ref,r.checked]))
      const targets=missing.filter(p=>(last.get(p.reference)??-Infinity)<=now-day)
      if(targets.length && claim.run(now+30*60000,2,now).changes){
        try{
          await domestic(targets,(p,q)=>writeChina.run(p.reference,q?.at??now,q?JSON.stringify(q):null),{now})
        }catch{console.warn('国内参考价暂不可用，继续查询海外市场。')}
      }
    }
    const local=localQuotes(now)
    const checked=new Map(getRows.all().map(row=>[row.ref,row.checked]))
    const pending=missing.filter(p=>!local.has(p.reference) && (checked.get(p.reference)??-Infinity)<=now-day)
    // A short lease avoids duplicate scans across processes and backs off after errors.
    if(!pending.length || !claim.run(now+30*60000,1,now).changes)return
    await collect(pending,(p,quote)=>write.run(p.reference,now,quote?JSON.stringify(quote):null),{now})
  }
  return {attach,refresh,close:()=>db.close()}
}
