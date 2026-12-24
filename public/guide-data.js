import guideA from './guide-data-a.js'
import guideB from './guide-data-b.js'
import guideC from './guide-data-c.js'
import TIPS from './guide-tips.js'

// 品牌识别色方案：color 为主色块/装饰用识别色；deep 为白底文字与细线使用的深阶同色，保证对比度。
export const BRAND_META = [
  { brand: '佳能', slug: 'canon', logo: '/assets/brands/canon.svg', color: '#C8102E', deep: '#A80C26', onColor: '#FFFFFF', group: 'body', origin: '日本', since: '1937 年' },
  { brand: '索尼', slug: 'sony', logo: '/assets/brands/sony.svg', color: '#1B4F9C', deep: '#16417F', onColor: '#FFFFFF', group: 'body', origin: '日本', since: '1996 年（Cyber-shot）' },
  { brand: '尼康', slug: 'nikon', logo: '/assets/brands/nikon.svg', color: '#FFD400', deep: '#7A6200', onColor: '#1F1B00', group: 'body', origin: '日本', since: '1948 年' },
  { brand: '富士', slug: 'fujifilm', logo: '/assets/brands/fujifilm.svg', color: '#00823A', deep: '#00662C', onColor: '#FFFFFF', group: 'body', origin: '日本', since: '1934 年（胶片）' },
  { brand: '松下', slug: 'panasonic', logo: '/assets/brands/panasonic.svg', color: '#0068B5', deep: '#005291', onColor: '#FFFFFF', group: 'body', origin: '日本', since: '2001 年（LUMIX）' },
  { brand: '奥之心', slug: 'om-system', logo: '/assets/brands/om-system.svg', color: '#0E7C7B', deep: '#0A5F5E', onColor: '#FFFFFF', group: 'body', origin: '日本', since: '2021 年（独立运营）' },
  { brand: '奥林巴斯', slug: 'olympus', logo: '/assets/brands/olympus.svg', color: '#0064B0', deep: '#004E8C', onColor: '#FFFFFF', group: 'body', origin: '日本', since: '1936 年' },
  { brand: '徕卡', slug: 'leica', logo: '/assets/brands/leica.svg', color: '#E20612', deep: '#B8050E', onColor: '#FFFFFF', group: 'body', origin: '德国', since: '1914 年（原型机）' },
  { brand: '哈苏', slug: 'hasselblad', logo: '/assets/brands/hasselblad.svg', color: '#B86B24', deep: '#94541A', onColor: '#FFFFFF', group: 'body', origin: '瑞典', since: '1948 年' },
  { brand: '理光', slug: 'ricoh', logo: '/assets/brands/ricoh.svg', color: '#A6192E', deep: '#821222', onColor: '#FFFFFF', group: 'body', origin: '日本', since: '1936 年（理光）/ 2011（并入宾得）' },
  { brand: '适马', slug: 'sigma', logo: '/assets/brands/sigma.svg', color: '#363B45', deep: '#23272E', onColor: '#FFFFFF', group: 'body', origin: '日本', since: '1961 年（镜头制造）' },
  { brand: '唯卓仕', slug: 'viltrox', logo: '/assets/brands/viltrox.png', color: '#E05A1F', deep: '#B94714', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '转接环到 AF 镜头自研' },
  { brand: '永诺', slug: 'yongnuo', logo: '/assets/brands/yongnuo.png', color: '#0B5CAD', deep: '#084785', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '2006 年（闪光灯起家）' },
  { brand: '老蛙', slug: 'laowa', logo: '/assets/brands/laowa.svg', color: '#1F6E6B', deep: '#165452', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '微距与特殊光学研发' },
  { brand: '铭匠', slug: 'ttartisan', logo: '/assets/brands/ttartisan.png', color: '#E67E22', deep: '#B96212', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '2019 年' },
  { brand: '七工匠', slug: '7artisans', logo: '/assets/brands/7artisans.png', color: '#C8931B', deep: '#946A0E', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '2015 年' },
  { brand: '思锐', slug: 'sirui', logo: '/assets/brands/sirui.png', color: '#2B5CE6', deep: '#1F45B5', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '三脚架制造 / 2021 光学镜头' },
  { brand: '美科', slug: 'meike', logo: '/assets/brands/meike.png', color: '#00838F', deep: '#00626B', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '闪光灯与手柄配件起家' },
  { brand: '中一光学', slug: 'zhongyi', logo: '/assets/brands/zhongyi.png', color: '#7B1E3B', deep: '#5E152D', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '光学制造 / Speedmaster' },
  { brand: '星曜', slug: 'brightin-star', logo: '/assets/brands/brightin-star.png', color: '#5B4BDB', deep: '#4536B5', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '微单手动镜头' },
  { brand: '岩石星', slug: 'astrhori', logo: '/assets/brands/astrhori.png', color: '#8C5A2B', deep: '#6B431E', onColor: '#FFFFFF', group: 'lens', origin: '中国', since: '微单手动与特殊镜头' }
]

const EDITORIAL = { ...guideA, ...guideB, ...guideC }

function normalizeSeries(group, series) {
  if (group !== 'lens') return series
  const out = {}
  for (const [k, v] of Object.entries(series)) out[k.startsWith('lens:') ? k : 'lens:' + k] = v
  return out
}

export const GUIDE_LIST = BRAND_META.map(meta => {
  const raw = EDITORIAL[meta.brand]
  if (!raw) throw new Error('Missing editorial guide for ' + meta.brand)
  return { ...meta, ...raw, color: meta.color, deep: meta.deep, onColor: meta.onColor, group: meta.group, series: normalizeSeries(meta.group, raw.series), tips: TIPS[meta.brand] || [] }
})

export const GUIDE_MAP = Object.fromEntries(GUIDE_LIST.map(g => [g.brand, g]))
export const GUIDE_SLUGS = Object.fromEntries(GUIDE_LIST.map(g => [g.slug, g]))

export function guideForBrand(brandZh) {
  return GUIDE_MAP[brandZh] || null
}

export function guideBySlug(slug) {
  return GUIDE_SLUGS[slug] || null
}

export function seriesKeyOf(p) {
  return (p.camera ? '' : 'lens:') + p.series
}

export function seriesInfoFor(guide, p) {
  return guide?.series?.[seriesKeyOf(p)] || null
}

export function isEditorialModel(guide, p) {
  return Boolean(guide?.models?.[p.id])
}

export function productYear(p) {
  return Number((p.announced || p.date || '').slice(0, 4)) || p.year || 0
}

export function productDateKey(p) {
  const raw = p.announced || p.date || ''
  return raw.length === 4 ? raw + '-01' : raw
}

function zhDate(p) {
  const raw = p.announced || p.date || ''
  const y = Number(raw.slice(0, 4))
  if (!y) return p.year ? `${p.year} 年` : '早年'
  const m = raw.length >= 7 ? Number(raw.slice(5, 7)) : 0
  const label = m ? `${y} 年 ${m} 月` : `${y} 年`
  return p.announcedBy ? `不晚于 ${label}` : label
}

function hashOf(id) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h
}

const cleanEnd = s => String(s || '').replace(/[。．.\s]+$/, '')

function defaultModelIntro(p, sInfo) {
  const when = zhDate(p)
  const tag = sInfo?.tag ? `「${sInfo.tag}」` : '产品'
  const highlight = cleanEnd(p.highlight)
  const status = p.discontinued
    ? '该型号已被日本官网列为停产，目前主要作为历史产品或二手器材流通，适合用于对照产品线演进。'
    : '它在本站目录中属于尚未标记停产的产品，可点击「查看详情与报价」跟踪平台价格与历史走势。'
  const v = hashOf(p.id) % 5

  if (p.camera) {
    const mount = p.fixedLens
      ? (p.lens ? `内置 ${p.lens} 固定镜头，不可换镜头` : '不可换镜头设计')
      : `${p.mount} 卡口可换镜头`
    const mpText = p.mp ? `像素规格 ${p.spec}` : `画幅规格 ${p.format}`
    const weight = p.weight ? `机身重约 ${p.weight}g` : '机身走紧凑便携路线'
    const kind = p.kind || '相机'
    switch (v) {
      case 0:
        return `${when}发布的 ${p.model} 属于${tag}系列，产品类型为 ${p.format} · ${kind}，配置方案为 ${mount}，${mpText}，${weight}。核心亮点：${highlight}。放回同系列的发展脉络里，可以看到这一型号当时对画质、操控与便携平衡的选择。${status}`
      case 1:
        return `${p.model} 是${tag}系列中的一员，于${when}问世，属于 ${p.format} · ${kind}，配置方案为 ${mount}，${mpText}${p.weight ? `、机身重量约 ${p.weight}g` : ''}。硬件配置的主打方向为：${highlight}。把发布时间、传感器规格与机身定位放在一起看，更容易判断它与同门换代机型之间的取舍。${status}`
      case 2:
        return `在${tag}产品线上，${p.model} 是${when}推出的机型（${p.format} · ${kind}），配置方案为 ${mount}。硬件层面，${mpText}${p.weight ? `，机体重量约 ${p.weight}g` : ''}；主要亮点：${highlight}。这一型号延续了该系列面向特定题材的使用思路，结合定位与参数一起看会更清晰。${status}`
      case 3:
        return `这款于${when}发布的 ${p.model} 来自「${sInfo?.tier || p.series}」定位阵营（${p.format} · ${kind}），配置方案为 ${mount}。${mpText}${p.weight ? `，机身约 ${p.weight}g` : ''}，亮点在于：${highlight}。把它放回系列时间线中，可以看到当时这一档位的主要技术取向。${status}`
      default:
        return `如果您正在了解${tag}系列，${p.model} 是其中一款于${when}推出的产品（${p.format} · ${kind}）：${mount}，${mpText}${p.weight ? `，重量约 ${p.weight}g` : ''}。最值得注意的卖点为：${highlight}。对于想通过具体型号理解系列演进的新手来说，这台机器的规格组合具有直观的参考价值。${status}`
    }
  }

  const cover = p.format === '全画幅' ? '覆盖全画幅像场' : p.format === '中画幅' ? '覆盖中画幅像场' : `适配 ${p.format} 像场`
  const optics = `焦距 ${p.focalLength}、最大光圈 ${p.aperture}`
  const lensType = p.spec ? `${p.spec}结构` : '光学结构'
  switch (v) {
    case 0:
      return `${when}推出的这支 ${p.model} 属于${tag}系列，${lensType}，采用 ${p.mount} 卡口，${cover}，${optics}。成像与操控亮点：${highlight}。在扩展同卡口镜头群时，可以把它与同系列其他焦段组合比较。${status}`
    case 1:
      return `${p.model} 来自${tag}镜头线，于${when}发布，采用 ${p.mount} 卡口并${cover}。规格：${optics}（${p.spec || '定焦'}）；特色：${highlight}。对于想补齐常用焦段的机身用户，它的焦段与光圈定位提供了明确的参考坐标。${status}`
    case 2:
      return `在${tag}镜头阵容中，${p.model} 是一支${when}发布的 ${p.mount} 卡口镜头，${cover}，${optics}。实际拍摄主打：${highlight}。理解焦段与光圈的搭配关系，比单看型号数字大小更能判断它是否适合你的题材。${status}`
    case 3:
      return `于${when}发布的 ${p.model} 属于${tag}系列，采用 ${p.mount} 卡口、${cover}，${optics}。设计重点：${highlight}。作为${tag}镜头矩阵的一员，它适合与同卡口互补焦段搭配使用。${status}`
    default:
      return `想了解${tag}镜头群，${p.model} 是一款值得留意的型号：于${when}推出，${p.mount} 卡口、${cover}，${optics}。主要亮点：${highlight}。它延续了该系列在焦段布局与成像定位上的统一思路。${status}`
  }
}

export function modelIntroFor(guide, p) {
  return guide?.models?.[p.id] || defaultModelIntro(p, seriesInfoFor(guide, p))
}

export function brandGroupItems(guide, products) {
  return products.filter(p => p.brand === guide.brand)
}

// Order comparable lines within each system and format by their intended use.
// Special-purpose lines are peers, not price ranks or a chronology of successors.
const lineOrder = {
  nikon: ['Z9','Z8','Z7','Z6','Z5','ZR','Z70','Z50','Z30','D 单位数','D800','D700','D600','Df','D500','D200 / D300','D7000','D5000','D3000','D 两位数'],
  canon: ['EOS R1','EOS R3','EOS R5','EOS R6','EOS R8','EOS R / RP','EOS R7','EOS R10','EOS R50','EOS R100','EOS-1D','EOS 5D','EOS 6D','EOS 7D','EOS 两位数','EOS 三位数','EOS 四位数'],
  sony: ['α1','α9','α7R','α7S','α7','α6000','α5000','NEX','ZV-E','RX1','RX10','RX100','ZV','RX0'],
  fujifilm: ['GFX','X-H','X-Pro','X-T 单位数','X-S','X-E','X-T 两位数','X-M','X-T 三位数','X-A'],
  panasonic: ['LUMIX S1','LUMIX S5','LUMIX S9','LUMIX GH','LUMIX G','LUMIX GX','LUMIX GF','LUMIX GM'],
  'om-system': ['OM-1','OM-3','OM-5','PEN'],
  olympus: ['OM-D E-M1','OM-D E-M5','OM-D E-M10','PEN-F','PEN E-P','PEN E-PL','PEN E-PM']
}
const formats = ['中画幅','全画幅','APS-C','M4/3','1英寸']

function rank(order, value) {
  const i = order.indexOf(value)
  return i < 0 ? order.length : i
}

// A display branch never changes the catalog key used by search, pricing or comparison.
function displayLine(guide, p) {
  if (p.camera && guide.slug === 'nikon' && p.series === 'Z f / fc') {
    return p.format === '全画幅' ? ['Z f', 'Z6', 'gRetro'] : ['Z fc', 'Z50', 'gRetro']
  }
  if (p.camera && guide.slug === 'sony' && p.series === 'α7C') return ['α7C','α7','gCompact']
  if (p.camera && guide.slug === 'canon' && ['r5c','r6v','r50v'].includes(p.id)) return [p.model,p.series,'gVideo']
  return [p.series]
}

export function buildGuideTree(guide, products) {
  const catalogOrder = Object.keys(guide.series)
  const systems = new Map()
  for (const p of products) {
    if (p.brand !== guide.brand) continue
    const id = p.camera ? p.kind + ':' + p.mount : 'lens'
    if (!systems.has(id)) systems.set(id, { id, camera:p.camera, kind:p.kind, mount:p.camera?p.mount:null, formats:new Map(), count:0 })
    const system = systems.get(id)
    system.count++
    if (!system.formats.has(p.format)) system.formats.set(p.format, { id:id+':'+p.format, format:p.format, lines:new Map(), count:0 })
    const frame = system.formats.get(p.format)
    frame.count++
    const [name, parent, specialty] = displayLine(guide, p)
    if (!frame.lines.has(name)) frame.lines.set(name, {
      id:frame.id+':'+name, key:seriesKeyOf(p), name, parent, specialty,
      info:seriesInfoFor(guide,p), items:[], variants:[]
    })
    frame.lines.get(name).items.push(p)
  }
  const result = [...systems.values()]
  for (const system of result) {
    const order = system.camera && lineOrder[guide.slug] || catalogOrder
    system.formats = [...system.formats.values()].sort((a,b)=>rank(formats,a.format)-rank(formats,b.format))
    for (const frame of system.formats) {
      const lines = frame.lines
      const trunks = []
      for (const line of lines.values()) {
        line.items.sort((a,b)=>productDateKey(b).localeCompare(productDateKey(a)) || a.model.localeCompare(b.model,'en',{numeric:true}))
        // When filtering removes the related line, keep the matching variant visible.
        if (line.parent && lines.has(line.parent)) lines.get(line.parent).variants.push(line)
        else trunks.push(line)
      }
      const field = system.camera ? 'name' : 'key'
      frame.lines = trunks.sort((a,b)=>rank(order,a[field])-rank(order,b[field]))
    }
  }
  const priorities = ['无反','旁轴','单反','卡片机']
  return result.sort((a,b)=>Number(b.camera)-Number(a.camera) || rank(priorities,a.kind)-rank(priorities,b.kind))
}
