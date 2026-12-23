export const pressFeeds = {
  canon:'https://global.canon/ja/news/',
  nikon:'https://www.nikon.com/company/news/',
  sony:'https://www.sony.jp/CorporateCruise/Press/',
  fuji:'https://www.fujifilm.com/jp/ja/news/list'
}

export function validDay(day) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0,10)===day
}

// Work on calendar dates after converting to Beijing time, including both endpoints.
export function releaseWindow(today) {
  const [year,month,day]=today.split('-').map(Number)
  const last=new Date(Date.UTC(year,month-6,0)).getUTCDate()
  const start=new Date(Date.UTC(year,month-7,Math.min(last,day))).toISOString().slice(0,10)
  return {start,today}
}

export function isNewCamera(p,{start,today}) {
  return Boolean(p.camera && !p.announcedBy && validDay(p.announced) &&
    p.announced>=start && p.announced<=today)
}

export const modelKey = name=>name.normalize('NFKC').toLowerCase()
  .replace(/^(fujifilm|sigma|om system)\s+/,'').replace(/mark|\s/g,'')

// Match a launch headline for the exact model. Ignore firmware, kits, development
// notices and later references to a camera in accessory announcements.
export function findAnnouncement({brand,model},html) {
  if (!pressFeeds[brand]) return
  const blocks={
    canon:/<a\b[^>]*mNewsList__each[^>]*>[\s\S]*?<\/a>/gi,
    sony:/<tr\b[^>]*>[\s\S]*?<\/tr>/gi,
    fuji:/<dt\b[^>]*>[\s\S]*?<\/dd>/gi,
    nikon:/<a\b[^>]*cmp-list__item-link[^>]*>[\s\S]*?<\/a>/gi
  }
  for (const [block] of html.matchAll(blocks[brand])) {
    const title=block.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').normalize('NFKC')
    const href=block.match(/href=["']([^"'<>\\\s]+)["']/)?.[1]
    if (!href || /開発|キット|ファームウェア|firmware|development/i.test(title)) continue
    const name=brand==='nikon'
      ? title.match(/Nikon (?:releases|introduces) the (.+?)(?:,| full-frame| APS-C| mirrorless| digital)/i)?.[1]
      : title.match(/[「『“"]([^」』”"]+)[」』”"]\s*(?:と[^。]{0,90}レンズ“[^”]+”)?(?:を|新|を新)?発売/)?.[1]
    if (!name || modelKey(name)!==modelKey(model)) continue
    let url
    try { url=new URL(href,pressFeeds[brand]) } catch { continue }
    const trusted=url.origin===new URL(pressFeeds[brand]).origin ||
      (brand==='canon' && url.origin==='https://corporate.jp.canon')
    if (!trusted || url.username || url.password) continue
    const date=brand==='nikon' ? url.pathname.match(/\/(\d{4})\/(\d{2})(\d{2})_/)
      : title.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/)
    if (!date) continue
    const announced=date.slice(1).map(n=>n.padStart(2,'0')).join('-')
    if (validDay(announced)) return {announced,releaseUrl:url.href}
  }
}
