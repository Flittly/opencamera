// Pure helpers behind the listing finder. Network calls live in find-listings.js.
import { makeListings } from './prices.js'

const ROMAN = { i:'1', ii:'2', iii:'3', iv:'4', v:'5', vi:'6', vii:'7', viii:'8', ix:'9', x:'10' }

const BRAND_EXTRA = {
  '理光': ['pentax', '宾得'],
  '奥之心': ['om system', 'omsystem', 'om digital', '奥林巴斯', 'olympus'],
  '星曜': ['brightin star', 'brightinstar', '星耀'],
  '中一光学': ['zy optics', 'zhongyi', '中一'],
  '岩石星': ['astrhori'],
  '适马': ['sigma'],
  '美科': ['meke']
}

const REJECT_WORDS = [
  '二手', '回收', '求购', '收购', '租赁', '出租', '租借', '维修', '修理', '拆修',
  '模型', '玩具', '积木', '手办', '钥匙扣', '挂件', '海报', '说明书', '保修卡',
  '贴纸', '钢化膜', '保护膜', '贴膜', '零件', '拆机件', '主板', '屏幕总成',
  '配件专营', '定金', '订金', '预约金', '意向金', '押金',
  '快门线', '遥控器', '无线控制器', '目镜罩', '护目镜', '引闪器', '机顶灯',
  '兔笼', '拓展框', '保护框', '防水壳', '潜水壳', '硅胶套', '保护套',
  '热靴盖', '机身盖', '镜头后盖', '假电池', '充电器', '充电盒', '充电座',
  '快装板', 'l型板', '竖拍板', '回音壁', '家庭影院', '音响', '升级软件', '成色', '议价'
]
const SOFT_ACCESSORY = [
  '配件', '电池', '充电头', '手柄', '竖拍', '三脚架', '云台',
  '稳定器', '肩带', '背带', '数据线', '存储卡', '内存卡', 'sd卡', '读卡器', '麦克风',
  '补光灯', 'uv镜', 'uv滤镜', '滤镜', 'cpl', '遮光罩', '增距镜', '近摄',
  '相机包', '摄影包', '内胆包', '镜头盖',
  '转接环', '清洁套装', '清洁笔', '气吹', '热靴', '眼罩', '取景器'
]
const USED_GRADE_RE = /(?:[89][0589]?成?新|充新|准新|官翻)/
const CAMERA_COMPAT_RE = /(?:适用于?|适配|兼容|替代)\s*(?:[a-z0-9/-]*卡口\s*)?(?:索尼|佳能|尼康|富士|松下|奥之心|奥林巴斯|徕卡|哈苏|理光|宾得|适马|sony|canon|nikon|fujifilm|fuji|panasonic|lumix|olympus|om|leica|hasselblad|ricoh|pentax|sigma|eos|alpha|a\d|z\d|r\d|x-)/
const MULTI_MODEL_RE = /[a-z]\d[a-z0-9]*(?:\s*\/\s*[a-z]\d[a-z0-9]*){2,}|\b[a-z]\d[a-z0-9]{0,2}(?:\s+[a-z]\d[a-z0-9]{0,2}){3,}\b/
const GEN_NEXT_RE = /^(?:mark\d*|mk\d+|m[2-9]|g[2-9]|v[2-9]|[2-9])$/
const CAM_VARIANT_NEXT_RE = /^(?:a|c|f|h|l|p|r|s|astro|monochrom)$/
const CN_GEN_MAP = { '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6 }
const PRODUCT_WORDS = [
  '相机', '微单', '单电', '单反', '机身', '套机', '镜头', '全画幅', '半画幅',
  'aps-c', '无反', '旁轴', '中画幅', 'm4/3'
]

const PENALTIES = [
  { words: ['套机', '含镜头', '带镜头', '配镜头', '搭镜头', '镜头套装', '套头'], weight: 25, flag: '套机' },
  { words: ['港版', '港行', '水货', '日版', '美版', '欧版', '韩版', '国际版', '亚太版', '海外版'], weight: 15, flag: '非国行' },
  { words: ['展示机', '样机', '演示机', '体验机'], weight: 12, flag: '非全新' },
  { words: ['拆机'], weight: 10, flag: '拆机' }
]
const BONUSES = [
  { words: ['国行'], weight: 8, flag: '国行', skipIfFlag: '非国行' },
  { words: ['全新'], weight: 5, flag: '全新' },
  { words: ['官方', '旗舰店', '自营'], weight: 3, flag: '官方渠道' },
  { words: ['正品'], weight: 2, flag: '正品' }
]
const CAMERA_BONUS = { words: ['单机身', '仅机身', '裸机', '单电'], weight: 10, flag: '单机身' }

export function fold(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase()
    .replace(/[αΑ]/g, 'a')
    .replace(/[～~–—−]/g, '-')
}

export function compact(text) {
  return fold(text).replace(/[^\p{L}\p{N}]+/gu, '')
}

function tokenSpans(text) {
  const folded = fold(text).replace(/f\//g, 'f')
  const out = []
  for (const m of folded.matchAll(/[a-z0-9.]+/g)) {
    out.push({ raw: m[0], start: m.index, end: m.index + m[0].length })
  }
  return { folded, spans: out }
}

function canonizeToken(t) {
  if (/^\d+(?:\.\d+)?mm$/.test(t)) t = t.slice(0, -2)
  t = t.replace(/^([ft]?\d+)\.0$/, '$1')
  if (ROMAN[t]) return ROMAN[t]
  let m = /^(.*\d)(viii|vii|iii|vi|iv|ix|ii|v|x|i)$/.exec(t)
  if (!m) m = /^(.*)(viii|vii|iii|vi|iv|ix|ii)$/.exec(t)
  return m ? m[1] + ROMAN[m[2]] : t
}

// Canonical tokens convert standalone roman numerals (II, VI, V…) and roman
// suffixes glued to a digit (Z6III, X100VI, 38V), so shops writing either
// "Mark II", "Mark 2" or "MarkII" agree. A leading digit is required before
// a glued suffix so tokens like "GFX" are not misread.
function canonTokens(text) {
  return tokenSpans(text).spans.map(s => canonizeToken(s.raw))
}

function modelGeneration(model) {
  const m = /(?:^|[\s-])(?:mark\s*)?(ii|iii|iv|v|vi)(?:$|[\s-])/i.exec(model ?? '')
  if (m) return Number(ROMAN[m[1].toLowerCase()])
  const alias = alphaAlias(model)
  if (alias) return Number(alias.at(-1))
  return 1
}

// Substring match against a key variant. Enforces token boundaries on the end
// of the match and rejects an immediately adjacent generation or variant suffix
// (e.g. "EOS R8 Mark II" or "EOS R8 二代" for "EOS R8", "Z5 II" for "Z5",
// "EOS R5 C" for "EOS R5"), while still allowing unrelated specs separated by
// Chinese text ("A7M4 全画幅 5轴防抖") or kit focal ranges ("A7M4 28-70 套机").
export function containsKey(entry, key, opts = {}) {
  if (!key) return false
  const haystack = typeof entry === 'string' ? entry : entry.s
  const bounds = typeof entry === 'string' ? null : entry.bounds
  const adjAfter = typeof entry === 'string' ? null : entry.adjAfter
  const rawAfter = typeof entry === 'string' ? null : entry.rawAfter
  const isCamera = opts.isCamera ?? false
  const gen = opts.gen ?? null
  for (let from = 0; ;) {
    const i = haystack.indexOf(key, from)
    if (i < 0) return false
    const j = i + key.length
    const before = haystack[i - 1] ?? ''
    const after = haystack[j] ?? ''
    const okBefore = !(/\d/.test(key[0]) && /\d/.test(before)) || bounds?.has(i)
    const okAfter = bounds
      ? bounds.has(j)
      : !(/\d/.test(key.at(-1)) && /\d/.test(after))
    if (okBefore && okAfter) {
      const nextTok = adjAfter?.get(j)
      const tail = rawAfter?.get(j) ?? ''
      let blocked = false
      if (nextTok && GEN_NEXT_RE.test(nextTok)) blocked = true
      if (!blocked && isCamera && nextTok && CAM_VARIANT_NEXT_RE.test(nextTok)) {
        // Don't mistake mount mentions like "L卡口" for a camera variant suffix.
        if (!new RegExp('^\\s*卡口').test(tail.replace(/^[\s-]*[a-z]+/, ''))) blocked = true
      }
      if (!blocked && gen != null) {
        const cn = /^[\s-]*([二三四五六2-6])代/.exec(tail)
        if (cn && CN_GEN_MAP[cn[1]] !== gen) blocked = true
      }
      if (!blocked) return true
    }
    from = i + 1
  }
}

// Collapsed keys tolerate spacing, dash style, "mm" omission and f/2.8 vs 2.8.
// Each variant records token boundaries and immediately adjacent suffixes.
export function keyVariants(text) {
  const { folded, spans } = tokenSpans(text)
  if (!spans.length) return []
  const base = spans.map(s => canonizeToken(s.raw))
  return [false, true].map(dropF => {
    let s = ''
    const bounds = new Set([0])
    const adjAfter = new Map()
    const rawAfter = new Map()
    for (let idx = 0; idx < base.length; idx++) {
      const t = base[idx]
      s += dropF ? t.replace(/^f(\d)/, '$1') : t
      const pos = s.length
      bounds.add(pos)
      rawAfter.set(pos, folded.slice(spans[idx].end, spans[idx].end + 16))
      if (idx + 1 < base.length) {
        const gap = folded.slice(spans[idx].end, spans[idx + 1].start)
        if (/^[\s-]*$/.test(gap)) adjAfter.set(pos, base[idx + 1])
      }
    }
    return { s, bounds, adjAfter, rawAfter }
  })
}

export function keys(text) {
  return new Set(keyVariants(text).map(v => v.s))
}

// Sony writes "α7R VI" while shops list "A7R6" or "A7M4", and compacts use "RX100M7" / "ZV-1M2".
export function alphaAlias(model) {
  const m = /^α(\d)([A-Za-z]?)\s+(I|II|III|IV|V|VI|VII|VIII|IX)$/.exec(model ?? '')
  if (m) {
    const [, n, letter, roman] = m
    return `A${n}${letter ? letter.toUpperCase() : 'M'}${ROMAN[roman.toLowerCase()]}`
  }
  const rx = /^(RX(?:100|10|1R?|0)|ZV-1)\s+(II|III|IV|V|VI|VII)(A)?$/i.exec(model ?? '')
  if (rx) {
    const [, base, roman, suffix = ''] = rx
    return `${base.toUpperCase()}M${ROMAN[roman.toLowerCase()]}${suffix.toUpperCase()}`
  }
  return null
}

export function productKeys(p) {
  const out = new Set()
  for (const text of [p.model, alphaAlias(p.model)]) {
    if (!text) continue
    for (const k of keys(text)) out.add(k)
  }
  return out
}

export function brandAliases(p) {
  return [p.brand, p.en, ...(BRAND_EXTRA[p.brand] ?? [])]
    .filter(Boolean).map(compact).filter(Boolean)
}

export function searchTerms(p) {
  const alias = alphaAlias(p.model)
  const terms = []
  if (alias) terms.push(`${p.brand} ${alias}`)
  else if (/^α/.test(p.model ?? '')) terms.push(`${p.brand} ${p.model.replace(/^α/, 'A')}`)
  if (/^PENTAX\s+/i.test(p.model ?? '')) terms.push(`宾得 ${p.model.replace(/^PENTAX\s+/i, '')}`)
  terms.push(`${p.brand} ${p.model}`)
  if (/^LUMIX\s+/i.test(p.model ?? '')) terms.push(`${p.brand} ${p.model.replace(/^LUMIX\s+/i, '')}`)
  terms.push(`${p.en} ${p.model}`)
  return [...new Set(terms.map(t => t.replace(/\s+/g, ' ').trim()))]
}

export function fallbackSearchTerms(p) {
  const out = []
  const model = p.model ?? ''
  if (!p.camera) {
    const focal = /\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?mm/i.exec(model)?.[0]
    const ap = /[FT]\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?/i.exec(model)?.[0]?.replace(/\.0(?=$|-)/g, '')
    const gen = /(?:^|\s)(II|III|IV)(?:$|\s)/.exec(model)?.[1]
    const mountLead = /^(FE|E|RF-S|RF|EF-M|EF|Z DX|Z|XF|GF|XCD)\b/i.exec(model)?.[1]
    const core = [mountLead, focal, ap, gen].filter(Boolean).join(' ')
    const bare = [focal, ap, gen].filter(Boolean).join(' ')
    const brands = [p.brand]
    if (p.brand === '奥之心') brands.push('奥林巴斯')
    if (p.brand === '理光' || /PENTAX/i.test(model)) brands.unshift('宾得')
    if (p.brand === '中一光学') brands.push('中一')
    if (p.brand === '星曜') brands.push('星耀')
    for (const b of [...new Set(brands)]) {
      if (core) out.push(`${b} ${core}`)
      if (bare && bare !== core) out.push(`${b} ${bare}`)
    }
    if (focal && ap) out.push(`${brands[0]} ${focal.replace(/mm$/i, '')} ${ap.replace(/^[FT]/i, '')}`)
  } else {
    const lumixGen = /^LUMIX\s+([A-Z]\d+[A-Z]?)\s+(II|III)(X|E)?$/i.exec(model)
    if (lumixGen) out.push(`${p.brand} ${lumixGen[1]}M${ROMAN[lumixGen[2].toLowerCase()]}${lumixGen[3] ?? ''}`)
    if (p.brand === '奥之心') out.push(`奥林巴斯 ${model}`)
  }
  const primary = new Set(searchTerms(p))
  return [...new Set(out.map(t => t.replace(/\s+/g, ' ').trim()))].filter(t => t && !primary.has(t))
}

const STRICT_LENS_PREFIX = new Set(['fe', 'e', 'rf', 'ef', 'z', 'xf', 'gf', 'xc', 'xcd'])

// Titles often drop trailing designators ("GF 45-100mm F4" for "GF 45-100mm
// F4 R LM OIS WR"). For lenses, accept a title whose numeric core (focal
// numbers, aperture or T-stop, generation digits) matches the model in order,
// while still refusing a wider aperture range such as "F4-7.1" for "F4".
function coreMatch(p, titleCanon, foldedTitle) {
  const numeric = /^(\d|[ft]\d)/
  const modelTokens = canonTokens(p.model)
  // A different mount or series prefix must not fall back to a look-alike
  // lens (FE 50mm F1.8 vs E 50mm F1.8): require known mount prefixes, while
  // letting optional brand marketing prefixes (YN, AF, CF, Speedmaster, HD) drop.
  if (!modelTokens.length) return false
  if (STRICT_LENS_PREFIX.has(modelTokens[0]) && !titleCanon.includes(modelTokens[0])) return false
  const core = modelTokens.filter(t => numeric.test(t))
  if (!core.length) return false
  const titleCore = titleCanon.filter(t => numeric.test(t))
  const genWord = { '2': '二代', '3': '三代', '4': '四代' }[core.at(-1)]
  const targetCore = genWord && foldedTitle.includes(genWord) && !titleCore.includes(core.at(-1))
    ? core.slice(0, -1) : core
  let found = false
  for (let i = 0; i + targetCore.length <= titleCore.length && !found; i++) {
    found = targetCore.every((t, j) => titleCore[i + j] === t)
  }
  if (!found) return false
  const aperture = core.filter(t => /^[ft]\d/.test(t))
  if (aperture.length === 1) {
    const esc = aperture[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (new RegExp(esc + '\\s*-\\s*\\d').test(foldedTitle)) return false
  }
  if (modelGeneration(p.model) === 1
    && /(?:gm|pro|wr|ois|usm|stm|oss|macro|is|vr|\b[sl]\b|f\d(?:\.\d)?)\s*(?:ii|iii|mark\s*[23]|二代|三代)(?![a-z0-9])/.test(foldedTitle)) {
    return false
  }
  return true
}

function hits(text, words) {
  return words.filter(w => text.includes(w))
}

export function evaluate(p, row) {
  const folded = fold(row.title)
  const packed = compact(row.title)
  if (!brandAliases(p).some(a => packed.includes(a))) return { rejected: '品牌不符' }
  const banned = hits(folded, REJECT_WORDS)
  if (banned.length) return { rejected: '排除词：' + banned[0] }
  if (USED_GRADE_RE.test(folded) || /二手/.test(fold(row.shop))) return { rejected: '排除词：二手/非全新' }
  if (folded.includes('闪光灯') && !/(?:内置|自带)闪光灯/.test(folded)) return { rejected: '排除词：闪光灯' }
  if (p.camera && CAMERA_COMPAT_RE.test(folded)) return { rejected: '疑似配件：适用型号' }
  const accessory = hits(folded, SOFT_ACCESSORY)
  const productWords = hits(folded, PRODUCT_WORDS)
  if (accessory.length && !productWords.length) return { rejected: '疑似配件：' + accessory[0] }
  const titleVariants = keyVariants(row.title)
  const titleCanon = canonTokens(row.title)
  const matchOpts = { isCamera: Boolean(p.camera), gen: modelGeneration(p.model) }
  const exact = titleVariants.length
    && [...productKeys(p)].some(k => titleVariants.some(t => containsKey(t, k, matchOpts)))
  const partial = !exact && !p.camera && coreMatch(p, titleCanon, folded)
  if (!exact && !partial) return { rejected: '型号不符' }

  let score = partial ? 55 : 60
  const flags = partial ? ['后缀省略'] : []
  if (p.camera) {
    const found = hits(folded, CAMERA_BONUS.words)
    if (found.length) { score += CAMERA_BONUS.weight; flags.push(CAMERA_BONUS.flag) }
  }
  for (const group of PENALTIES) {
    const found = hits(folded, group.words)
    if (found.length) { score -= group.weight; flags.push(group.flag) }
  }
  if (MULTI_MODEL_RE.test(folded)) { score -= 18; flags.push('多型号汇总') }
  for (const group of BONUSES) {
    if (group.skipIfFlag && flags.includes(group.skipIfFlag)) continue
    if (hits(folded, group.words).length) { score += group.weight; flags.push(group.flag) }
  }
  if (accessory.length) { score -= 8; flags.push('含配件词') }

  if (!(row.price > 0)) {
    score -= 5
    flags.push('无价格')
  } else if (p.base > 0) {
    const ratio = row.price / p.base
    if (ratio < 0.3) return { rejected: '价格异常偏低' }
    if (ratio < 0.55) { score -= 20; flags.push('价格明显偏低') }
    else if (ratio > 2.2) { score -= 15; flags.push('价格明显偏高') }
    else if (ratio > 1.6) { score -= 5; flags.push('价格偏高') }
  } else if (p.camera && row.price < 1000) {
    return { rejected: '价格异常偏低' }
  }

  return { candidate: {
    external: row.external, title: row.title, shop: row.shop ?? '',
    price: row.price ?? null, url: row.url ?? '',
    score: Math.max(5, Math.min(99, score)), flags
  } }
}

export function rankCandidates(p, rows, max = 5) {
  const seen = new Set()
  const kept = []
  let rejected = 0
  for (const row of rows) {
    if (!row?.external || !row?.title || seen.has(row.external)) continue
    seen.add(row.external)
    const res = evaluate(p, row)
    if (res.candidate) kept.push(res.candidate)
    else rejected++
  }
  kept.sort((a, b) => b.score - a.score
    || (a.price ?? Infinity) - (b.price ?? Infinity)
    || a.external.localeCompare(b.external))
  return { candidates: kept.slice(0, max), rejected }
}

// Search API response wrappers. Both platforms wrap JSON in per-method envelopes.
function cleanText(v) {
  return String(v ?? '').replace(/\s+/g, ' ').trim()
}

function toPrice(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) && n > 0 && n < 1e7 ? Math.round(n * 100) / 100 : null
}

export class MarketError extends Error {
  constructor(source, code, detail) {
    super(`${source === 'tb' ? '淘宝' : '京东'}接口报错：${detail}`)
    this.source = source
    this.code = code
  }
}

export function readTbSearch(json) {
  if (json?.error_response) {
    const e = json.error_response
    if (String(e.sub_code) === '50001' || /无结果|no[\s_-]*result/i.test(String(e.sub_msg ?? e.msg ?? ''))) {
      return []
    }
    throw new MarketError('tb', e.sub_code ?? e.code, e.sub_msg ?? e.msg ?? '未知错误')
  }
  const body = json?.tbk_dg_material_optional_upgrade_response
  if (!body) throw new MarketError('tb', 'unexpected', '响应缺少 tbk_dg_material_optional_upgrade_response')
  const rawList = body.result_list
  const rows = Array.isArray(rawList) ? rawList : (rawList?.map_data ?? body.results?.map_data ?? [])
  if (!Array.isArray(rows)) throw new MarketError('tb', 'unexpected', 'result_list 不是数组')
  return rows.map(row => {
    const info = row.item_basic_info ?? row
    const external = row.item_id == null ? '' : String(row.item_id)
    return {
      external,
      title: cleanText(info.title),
      shop: cleanText(info.shop_title),
      price: toPrice(row.zk_final_price ?? row.price_promotion_info?.zk_final_price ?? info.zk_final_price),
      url: external ? `https://uland.taobao.com/item/edetail?id=${encodeURIComponent(external)}` : ''
    }
  }).filter(x => x.external && x.title)
}

export function readJdSearch(json) {
  if (json?.error_response) {
    const e = json.error_response
    throw new MarketError('jd', e.code, e.zh_desc ?? e.en_desc ?? e.msg ?? '未知错误')
  }
  const envelope = json?.jd_union_open_goods_query_responce ?? json?.jd_union_open_goods_query_response
  if (!envelope) throw new MarketError('jd', 'unexpected', '响应缺少 jd_union_open_goods_query_responce')
  const raw = envelope.queryResult ?? envelope.result ?? envelope
  let result
  try {
    result = typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch {
    throw new MarketError('jd', 'unexpected', 'queryResult 不是合法 JSON')
  }
  if (Number(result?.code) !== 200) {
    throw new MarketError('jd', result?.code, result?.message ?? result?.zh_desc ?? '未知错误')
  }
  const rows = Array.isArray(result.data) ? result.data : []
  return rows.map(row => ({
    external: row.skuId == null ? '' : String(row.skuId),
    title: cleanText(row.skuName ?? row.title),
    shop: cleanText(row.shopInfo?.shopName),
    price: toPrice(row.priceInfo?.price ?? row.priceInfo?.lowestPrice ?? row.price),
    url: row.skuId == null ? '' : `https://item.jd.com/${row.skuId}.html`
  })).filter(x => x.external && x.title)
}

// Default search order: mainstream full-frame bodies/native lenses first,
// then APS-C and M4/3, domestic lens makers, and finally niche/legacy gear.
export const TIERS = [
  { key: 'T1', label: 'T1 主流全画幅机身与原生卡口镜头',
    match: p => ['索尼', '佳能', '尼康'].includes(p.brand) && p.format === '全画幅'
      && (p.camera ? p.kind === '无反' : ['E', 'RF', 'Z'].includes(p.mount)) },
  { key: 'T2', label: 'T2 APS-C、M4/3 与 L 卡口',
    match: p => ['索尼', '佳能', '尼康', '富士', '松下', '奥之心', '奥林巴斯'].includes(p.brand)
      && !(p.camera && p.kind === '单反')
      && !(!p.camera && ['EF', 'EF-M', 'F'].includes(p.mount)) },
  { key: 'T3', label: 'T3 国产镜头品牌',
    match: p => ['唯卓仕', '永诺', '老蛙', '铭匠', '七工匠', '思锐', '美科', '中一光学', '星曜', '岩石星'].includes(p.brand) },
  { key: 'T4', label: 'T4 中画幅、旁轴与经典/小众型号', match: () => true }
]

export function productYear(p) {
  return p.year ?? (Number(String(p.date ?? p.announced ?? '').slice(0, 4)) || 0)
}

export function priorityOrder(list) {
  const tierIndex = new Map(TIERS.map((t, i) => [t.key, i]))
  return list.map(p => {
    const tier = TIERS.find(t => t.match(p)) ?? TIERS.at(-1)
    return { p, tier: tier.key, tierLabel: tier.label, year: productYear(p) }
  }).sort((a, b) => tierIndex.get(a.tier) - tierIndex.get(b.tier)
    || b.year - a.year
    || Number(b.p.camera) - Number(a.p.camera)
    || a.p.id.localeCompare(b.p.id))
}

export function productName(p) {
  return `${p.brand} ${p.model}`
}

export function resolveChoice(entry, choice) {
  if (choice === null || choice === undefined || choice === false) return null
  if (Number.isInteger(choice)) {
    const c = entry.candidates?.[choice]
    if (!c) throw Error(`候选 #${choice} 不存在`)
    return c
  }
  if (typeof choice === 'string') {
    const c = entry.candidates?.find(x => x.external === choice)
    if (!c) throw Error(`候选列表中找不到商品 ${choice}`)
    return c
  }
  throw Error('choice 只能是候选序号、商品 ID 或 null')
}

export function mergeListings(existing, picks) {
  const out = structuredClone(existing ?? {})
  for (const [id, platforms] of Object.entries(picks)) {
    const entry = { ...(out[id] ?? {}) }
    for (const source of ['jd', 'tb']) {
      if (platforms[source]) entry[source] = platforms[source]
    }
    out[id] = entry
  }
  makeListings(out)
  return out
}

export function renderCandidatesMd(data) {
  const lines = [
    '# OpenCamera 候选商品',
    '',
    `> 生成时间：${data.updatedAt ?? ''}（北京时间）。本文件由 \`find-listings.js\` 生成，请勿手改；`,
    '> 选用时修改 `candidates.json` 里对应条目的 `choice` 字段：',
    '> 设为候选序号（如 `0`、`1`）或商品 ID 表示选用，设为 `false` 表示该平台暂不选用，`null` 表示未处理。',
    '> 然后运行 `npm run candidates -- --apply` 写入 `listings.json`。',
    '>',
    '> 标记中的套机、非国行、含配件词等为扣分项，分数越高越可能是正确的单机身或镜头商品。',
    '> 脚本只做初筛，写入前仍要点开链接核对店铺、型号、颜色、单机身/套机与保修版本。',
    ''
  ]
  for (const tier of TIERS) {
    const items = Object.entries(data.items ?? {}).filter(([, it]) => it.tier === tier.key)
    if (!items.length) continue
    lines.push(`## ${tier.label}（${items.length} 款）`, '')
    for (const [id, item] of items) {
      lines.push(`### ${item.name} · \`${id}\` · ${item.kind}`, '')
      for (const [source, label] of [['tb', '淘宝'], ['jd', '京东']]) {
        const entry = item[source]
        if (!entry) continue
        const query = entry.query ? `搜索词 \`${entry.query}\`` : '未搜索'
        if (!entry.candidates?.length) {
          lines.push(`**${label}** · ${query} · 暂无合格候选${entry.rejected ? `（过滤 ${entry.rejected} 个）` : ''}`, '')
          continue
        }
        lines.push(`**${label}** · ${query} · ${entry.candidates.length} 个候选${entry.rejected ? `（过滤 ${entry.rejected} 个）` : ''}`, '')
        lines.push('| choice | 价格 | 分数 | 标记 | 店铺 | 标题 |', '| --- | ---: | ---: | --- | --- | --- |')
        entry.candidates.forEach((c, i) => {
          const price = c.price == null ? '—' : '¥' + c.price.toLocaleString('en-US', { maximumFractionDigits: 2 })
          const esc = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\[|\]/g, m => '\\' + m)
          const title = `[${esc(c.title)}](${c.url})`
          lines.push(`| \`#${i}\` | ${price} | ${c.score} | ${c.flags?.join(' / ') || '—'} | ${esc(c.shop) || '—'} | ${title} |`)
        })
        lines.push('')
      }
    }
  }
  if (!Object.keys(data.items ?? {}).length) lines.push('_尚未生成候选，请先运行 `npm run candidates`。_', '')
  return lines.join('\n')
}
