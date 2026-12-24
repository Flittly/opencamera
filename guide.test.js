import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from './catalog.js'
import {
  buildGuideTree, BRAND_META, GUIDE_LIST, GUIDE_SLUGS, guideBySlug, guideForBrand,
  seriesKeyOf, seriesInfoFor, modelIntroFor, isEditorialModel, productYear
} from './public/guide-data.js'
import TIPS from './public/guide-tips.js'

// Verbatim excerpts from the three reference Zhihu articles, kept only for anti-copy regression checks.
const ZHIHU_QUOTES = [
  '这是《从型号了解一台相机》系列的第一篇文章！我将给大家简单盘点一下佳能近年的主要机型，并总结它们的命名规律，希望大家对佳能相机有个全面完整的大体认识，由此找到最适合自己的相机！',
  'D前面的数字位数越少，型号越高端。例如：全画幅和旗舰APS-C画幅单反：一位数机型',
  'M微单本质上是佳能进军微单市场的“实验性”产品，本身没有长远考虑，其基本构造设计无法支撑长周期的性能升级迭代',
  '有人说“底大一级压死人”，R8传感器大、画质好，比R7高档；但也有人说“宁做鸡头，不做凤尾”，R7各方面均衡，比R8实用',
  'R100在佳能官方描述中是“亲民的EOS R普及机型”，但讲白话就是非常差，用的老一代处理器、老一代对焦技术',
  'R50用上了新款传感器、新款处理器、最新一代自动对焦技术，在画质、对焦、连拍、视频等各方面都有不错表现',
  'R6M3算是没有明显缺点的全能机型，强化了前代本身很强的对焦、连拍、防抖，还重点升级了传感器',
  'R3逐渐进入一个专业用户看不上、大众用户用不到的尴尬位置，暂时不值得购买',
  '拥抱短视频创作市场是佳能选择的转型路线',
  '这可能是最混乱的命名方式……新手见到这一堆A6X00真的很容易弄错高低档次和新旧关系',
  'A6X00内部其实藏有高中低三档，并且每档都已有两三代产品',
  '但考虑到索尼现在配置相近但价格明显更低的ZV-E10在售，A6400只推荐给专注摄影不拍视频的索尼用户',
  '字母R是“Resolution”（分辨率）的缩写，R系列被索尼描述为高像素和高画质',
  '因为A7S系列的技能点全花在了视频上，祖孙三代都不那么适合静态的图片拍摄',
  '这款相机适合对画质、像素要求极高的风光摄影师、商业人像摄影师等专业用户购买',
  '这款相机适合创作题材种类丰富且对相机性能有较高要求的进阶摄影爱好者乃至专业用户',
  '其中具有三防功能（防水、防尘、防摔）的RX0和具有超强变焦的RX10产品线已停产停售多年',
  '它的优势仅在于自动对焦依然出色并且拥有丰富的镜头选择',
  '在“1”系列退市后的几年，微单产品在相机市场的地位与日俱增，同时单反产品颓势愈发明显',
  'Z30轻便小巧，基础套机才540g，出门只相当于带了瓶矿泉水，总体适合照片视频兼修的业余用户',
  'Zf是Z5II的复古版也不为过。二者之间怎么选更看价格变化和个人颜值喜好',
  '这款相机适合创作题材种类丰富且对相机性能有较高要求的进阶摄影爱好者乃至专业用户，特别适合照片、视频兼修的人群',
  '特别是因为Z9明显更贵、更沉、更大，所以大多数人都找不出选Z9不选Z8的理由',
  '数字位数越少（长度越短），则型号定位越高端',
  '拍鸟一族喜欢它价格便宜、小巧便携，追星一族喜欢它其貌不扬，往往能带入限制“长焦大炮”的场合'
]

const normForCompare = s => String(s || '').replace(/[\s\p{P}\p{S}0-9a-zA-Z]+/gu, '')

test('guide metadata covers all 21 catalog brands with unique slugs and valid hex colors', () => {
  const catalogBrands = [...new Set(catalog.map(p => p.brand))].sort()
  assert.equal(GUIDE_LIST.length, 21)
  assert.equal(BRAND_META.length, 21)
  assert.deepEqual(GUIDE_LIST.map(g => g.brand).sort(), catalogBrands)
  assert.equal(new Set(GUIDE_LIST.map(g => g.slug)).size, 21)
  assert.equal(GUIDE_LIST.filter(g => g.group === 'body').length, 11)
  assert.equal(GUIDE_LIST.filter(g => g.group === 'lens').length, 10)
  for (const g of GUIDE_LIST) {
    for (const key of ['color', 'deep', 'onColor']) assert.match(g[key], /^#[0-9A-Fa-f]{6}$/, `${g.brand} ${key}`)
    assert.equal(GUIDE_SLUGS[g.slug], g)
    assert.equal(guideBySlug(g.slug), g)
    assert.equal(guideForBrand(g.brand), g)
    assert.ok(g.tagline.length >= 8, g.brand)
    assert.ok(Array.isArray(g.summary) && g.summary.length === 3, g.brand)
    assert.ok(g.summary.every(p => p.length >= 50), g.brand)
    assert.ok(g.subBrands.length >= 2, g.brand)
    assert.ok(g.naming.length >= 3, g.brand)
    assert.ok(g.milestones.length >= 2, g.brand)
  }
})

test('every catalog body and lens series has exact guide mapping with non-empty positioning text', () => {
  for (const g of GUIDE_LIST) {
    const items = catalog.filter(p => p.brand === g.brand)
    const keys = new Set(items.map(seriesKeyOf))
    assert.deepEqual(Object.keys(g.series).sort(), [...keys].sort(), `series keys mismatch for ${g.brand}`)
    for (const p of items) {
      const info = seriesInfoFor(g, p)
      assert.ok(info && info.tag && info.desc && info.desc.length >= 35, `series info missing for ${p.id}`)
      assert.equal(info, seriesInfoFor(guideForBrand(p.brand), p))
    }
  }
})

test('all 534 models receive a readable intro and every bespoke model entry belongs to its brand', () => {
  let bespoke = 0
  for (const g of GUIDE_LIST) {
    const ids = new Set(catalog.filter(p => p.brand === g.brand).map(p => p.id))
    for (const [id, text] of Object.entries(g.models)) {
      assert.ok(ids.has(id), `bespoke model ${id} does not belong to ${g.brand}`)
      assert.ok(typeof text === 'string' && text.length >= 60, `bespoke text too short for ${id}`)
    }
    for (const p of catalog.filter(x => x.brand === g.brand)) {
      const intro = modelIntroFor(g, p)
      assert.ok(intro && intro.length >= 60, `intro missing for ${p.id}`)
      assert.doesNotMatch(intro, /undefined|null|\{n\}/, `placeholder artifact in ${p.id}: ${intro}`)
      if (isEditorialModel(g, p)) bespoke++
      else assert.equal(modelIntroFor(g, p), intro, 'fallback intro should be deterministic')
      assert.ok(productYear(p) > 1990, `product year resolvable for ${p.id}`)
    }
  }
  assert.ok(bespoke >= 280, `expected at least 280 bespoke model write-ups, got ${bespoke}`)
})

test('every brand has original buying-guide Q&A tips', () => {
  for (const g of GUIDE_LIST) {
    assert.ok(Array.isArray(g.tips) && g.tips.length >= 3, `tips missing for ${g.brand}`)
    assert.deepEqual(g.tips, TIPS[g.brand])
    for (const tip of g.tips) {
      assert.ok(tip.q.length >= 8 && tip.a.length >= 50, `tip too short for ${g.brand}`)
    }
  }
})

test('guide prose does not copy 16-character verbatim runs from the reference Zhihu articles', () => {
  const gramSet = new Set()
  for (const quote of ZHIHU_QUOTES) {
    const n = normForCompare(quote)
    for (let i = 0; i + 16 <= n.length; i++) gramSet.add(n.slice(i, i + 16))
  }
  for (const g of GUIDE_LIST) {
    const texts = [
      g.tagline, ...g.summary,
      ...g.subBrands.flatMap(x => [x.name, x.desc]),
      ...g.naming.flatMap(x => [x.rule, x.desc]),
      ...g.milestones.flatMap(x => [x.title, x.text]),
      ...Object.values(g.series).map(s => s.desc),
      ...g.tips.flatMap(x => [x.q, x.a]),
      ...catalog.filter(p => p.brand === g.brand).map(p => modelIntroFor(g, p))
    ]
    for (const text of texts) {
      const n = normForCompare(text)
      for (let i = 0; i + 16 <= n.length; i++) {
        assert.ok(!gramSet.has(n.slice(i, i + 16)), `16-char verbatim overlap in ${g.brand}: ${n.slice(i, i + 16)}`)
      }
    }
  }
})

test('server static whitelist serves guide assets and rejects lookalike files', () => {
  const src = readFileSync(new URL('./server.js', import.meta.url), 'utf8')
  const m = src.match(/if \(!(\/\^\\\/\(.*?\)\$\/)\.test\(file\)\)/)
  assert.ok(m, 'static whitelist regex found in server.js')
  const re = eval(m[1])
  for (const f of ['/guide.css', '/guide.js', '/guide-data.js', '/guide-data-a.js', '/guide-data-b.js', '/guide-data-c.js', '/guide-tips.js', ...GUIDE_LIST.map(g => g.logo)]) {
    assert.ok(re.test(f), `whitelist should allow ${f}`)
  }
  for (const f of ['/guide-data-x.js', '/guide-data-a.css', '/guide-secret.txt', '/guide-tips.css', '/guide.js.bak', '/assets/brands/../secret.js', '/assets/brands/canon.webp']) {
    assert.ok(!re.test(f), `whitelist should reject ${f}`)
  }
})

test('every guide brand has a local logo file with valid image signature', () => {
  for (const g of GUIDE_LIST) {
    assert.match(g.logo, new RegExp(`^/assets/brands/${g.slug}\\.(svg|png)$`), `${g.brand} logo path`)
    const buf = readFileSync(new URL(`./public${g.logo}`, import.meta.url))
    assert.ok(buf.length > 500, `${g.logo} too small`)
    if (g.logo.endsWith('.svg')) {
      assert.ok(buf.toString('utf8').includes('<svg'), `${g.logo} missing <svg>`)
    } else {
      assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${g.logo} invalid PNG signature`)
    }
  }
  // Guide directory renders brand logos instead of camera covers.
  const guideJs = readFileSync(new URL('./public/guide.js', import.meta.url), 'utf8')
  assert.ok(guideJs.includes('g-product g-logo-box">${brandLogo(g)}'), 'directory entries should use brandLogo()')
})

function linesOf(frame) {
  return frame.lines.flatMap(line => [line, ...line.variants])
}

test('the tree partitions the entire catalog by brand, system, coverage and series exactly once', () => {
  const found = []
  for (const guide of GUIDE_LIST) {
    const systems = buildGuideTree(guide, catalog)
    assert.ok(systems.length, guide.slug)
    const branches = new Set()
    for (const system of systems) {
      assert.equal(system.count, system.formats.reduce((sum, f) => sum + f.count, 0))
      for (const frame of system.formats) {
        assert.equal(frame.count, linesOf(frame).reduce((sum, l) => sum + l.items.length, 0))
        for (const line of linesOf(frame)) {
          assert(!branches.has(line.id))
          branches.add(line.id)
          assert(line.items.length > 0)
          for (const p of line.items) {
            assert.equal(p.brand, guide.brand)
            assert.equal(p.camera, system.camera)
            if (p.camera) assert.equal(p.mount, system.mount)
            assert.equal(p.format, frame.format)
            assert.equal(seriesKeyOf(p), line.key)
            found.push(p.id)
          }
        }
      }
    }
  }
  assert.deepEqual(found.sort(), catalog.map(p => p.id).sort())
})

test('Nikon separates the two retro lines and keeps their original catalog key', () => {
  const nikon = guideBySlug('nikon')
  const [full, dx] = buildGuideTree(nikon, catalog).find(s => s.mount === 'Z').formats
  assert.deepEqual(full.lines.slice(0, 5).map(l => l.name), ['Z9','Z8','Z7','Z6','Z5'])
  for (const [frame, parent, model] of [[full,'Z6','Z f'], [dx,'Z50','Z fc']]) {
    const [branch] = frame.lines.find(l => l.name === parent).variants
    assert.equal(branch.name, model)
    assert.equal(branch.key, 'Z f / fc')
    assert.deepEqual(branch.items.map(p => p.model), [model])
    const [filtered] = buildGuideTree(nikon, branch.items)
    assert.equal(filtered.formats[0].lines[0].name, model)
  }
})

test('new series work without guide metadata and sibling formats do not share expansion IDs', () => {
  const sony = guideBySlug('sony')
  const extra = {...catalog.find(p => p.id === 'a74'), series:'Future', model:'Future II', id:'newtest'}
  const [system] = buildGuideTree(sony, [...catalog, extra])
  const [full, crop] = system.formats
  assert.equal(full.lines.find(l => l.name === 'Future').items[0], extra)
  assert.notEqual(full.lines.find(l => l.name === 'ZV-E').id, crop.lines.find(l => l.name === 'ZV-E').id)
})
