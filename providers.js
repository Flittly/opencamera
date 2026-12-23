import { createHash } from 'node:crypto'

export const endpoints = {
  jd: 'https://router.jd.com/api',
  tb: 'https://eco.taobao.com/router/rest'
}

const platforms = {
  jd: [endpoints.jd,'jd.union.open.goods.promotiongoodsinfo.query','1.0'],
  tb: [endpoints.tb,'taobao.tbk.item.info.upgrade.get','2.0']
}

// Both gateways sign the sorted parameter string with the app secret on both sides.
export function signedParams(method, v, query, key, secret, now) {
  const timestamp = new Date(now + 28800000).toISOString().slice(0,19).replace('T',' ')
  const params = {app_key:key,method,format:'json',v,timestamp,sign_method:'md5',...query}
  const content = Object.keys(params).sort().map(k=>k+params[k]).join('')
  params.sign = createHash('md5').update(secret+content+secret).digest('hex').toUpperCase()
  return new URLSearchParams(params)
}

export function requestParams(source, ids, key, secret, now) {
  const [,method,v] = platforms[source]
  const query = source === 'jd'
    ? {param_json: JSON.stringify({skuIds:ids.join(',')})}
    : {item_id:ids.join(',')}
  return signedParams(method,v,query,key,secret,now)
}

export function readPrices(source, json, ids) {
  let rows
  if (source === 'jd') {
    const envelope = json.jd_union_open_goods_promotiongoodsinfo_query_responce
      ?? json.jd_union_open_goods_promotiongoodsinfo_query_response
    const raw = envelope?.queryResult ?? envelope?.result
    const result = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (Number(result?.code) === 200) rows = result.data
  } else {
    const result = json.tbk_item_info_upgrade_get_response?.results
    rows = result?.tbk_item_detail ?? result
  }
  if (!Array.isArray(rows)) throw Error('平台未返回商品列表，请检查应用权限和参数')
  const prices = new Map()
  for (const row of rows) {
    const id = source === 'jd' ? String(row.skuId)
      : [row.input_item_iid,row.item_id].map(String).find(x=>ids.includes(x))
    const value = source === 'jd' ? row.unitPrice : row.price_promotion_info?.zk_final_price
    if (!ids.includes(id) || !/^\d{1,7}(\.\d{1,2})?$/.test(String(value))) continue
    const cents = Math.round(Number(value)*100)
    if (cents > 0) prices.set(id,cents)
  }
  return prices
}

export async function collect(source, listings, env, save, send = fetch) {
  const prefix = source.toUpperCase()
  const key = env[prefix+'_APP_KEY']
  const secret = env[prefix+'_APP_SECRET']
  if (!key || !secret) throw Error('应用凭据未配置')
  const size = source === 'jd' ? 100 : 20
  for (let i=0;i<listings.length;i+=size) {
    const batch = listings.slice(i,i+size)
    const ids = batch.map(x=>x.external)
    const response = await send(platforms[source][0], {
      method:'POST',body:requestParams(source,ids,key,secret,Date.now()),
      redirect:'error',signal:AbortSignal.timeout(12000)
    })
    if (!response.ok) throw Error('HTTP '+response.status)
    const prices = readPrices(source,await response.json(),ids)
    const at = Date.now()
    for (const listing of batch) {
      const cents = prices.get(listing.external)
      if (cents) save(listing,cents,at)
      else console.warn(source,listing.id,'无有效报价')
    }
  }
}
