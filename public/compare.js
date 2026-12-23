import { t, formatName, kindName, specName, mountLabel, seriesName, brandName } from './i18n.js'
import { highlightText } from './highlights.js'

export const MAX_COMPARE = 4
const STORAGE_KEY = 'oc:compare:1'

export function visibleSlotCount(count) {
  return Math.min(MAX_COMPARE, Math.max(2, Number(count) || 0))
}

const FORMAT_RANK = { '中画幅': 5, '全画幅': 4, 'APS-C': 3, 'M4/3': 2, '1英寸': 1 }

export function parseAperture(str) {
  const m = String(str ?? '').match(/[FT](\d+(?:\.\d+)?)/i)
  return m ? Number(m[1]) : null
}

export function parseFocal(str) {
  const m = String(str ?? '').match(/(\d+(?:\.\d+)?)(?:[–-](\d+(?:\.\d+)?))?/)
  if (!m) return null
  const lo = Number(m[1]), hi = m[2] ? Number(m[2]) : lo
  return [lo, hi]
}

export function parsePixels(p) {
  if (Number.isFinite(p?.mp) && p.mp > 0) return p.mp
  const m = String(p?.spec ?? '').match(/(\d+(?:\.\d+)?)万像素/)
  return m ? Number(m[1]) : null
}

export function normalizeCompareState(raw, validId = () => true) {
  const mode = raw?.mode === 'lens' ? 'lens' : 'camera'
  const clean = arr => [...new Set((Array.isArray(arr) ? arr : []).filter(id => typeof id === 'string' && validId(id)))].slice(0, MAX_COMPARE)
  return { mode, camera: clean(raw?.camera), lens: clean(raw?.lens) }
}

export function addCompareItem(state, item) {
  if (!item?.id) return { state, added: false, reason: 'invalid' }
  const bucket = item.camera ? 'camera' : 'lens'
  const list = state[bucket]
  if (list.includes(item.id)) return { state: { ...state, mode: bucket }, added: false, reason: 'duplicate' }
  if (list.length >= MAX_COMPARE) return { state, added: false, reason: 'full' }
  return {
    state: { ...state, mode: bucket, [bucket]: [...list, item.id] },
    added: true,
    reason: 'ok'
  }
}

export function removeCompareItem(state, id, isCamera) {
  const bucket = isCamera ? 'camera' : 'lens'
  return { ...state, [bucket]: state[bucket].filter(x => x !== id) }
}

export function replaceCompareItem(state, index, item) {
  if (!item?.id) return state
  const bucket = item.camera ? 'camera' : 'lens'
  const list = [...state[bucket]]
  const existing = list.indexOf(item.id)
  if (existing >= 0 && existing !== index) {
    if (index >= 0 && index < list.length) {
      ;[list[existing], list[index]] = [list[index], list[existing]]
    }
    return { ...state, mode: bucket, [bucket]: list }
  }
  if (index >= 0 && index < list.length) list[index] = item.id
  else if (list.length < MAX_COMPARE) list.push(item.id)
  return { ...state, mode: bucket, [bucket]: list.slice(0, MAX_COMPARE) }
}

function numericBest(values, dir) {
  const valid = values.map((v, i) => [v, i]).filter(([v]) => typeof v === 'number' && Number.isFinite(v))
  if (valid.length < 2) return new Set()
  const unique = new Set(valid.map(([v]) => v))
  if (unique.size < 2) return new Set()
  const target = dir === 'min' ? Math.min(...unique) : Math.max(...unique)
  return new Set(valid.filter(([v]) => v === target).map(([, i]) => i))
}

function dateRank(str) {
  if (!str) return null
  const [y, m = '01', d = '01'] = String(str).split('-')
  const ts = Date.parse(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`)
  return Number.isFinite(ts) ? ts : null
}

function makeRow({ key, group, label, values, raw, best = new Set(), badge = '', kind = 'text' }) {
  const comparable = raw.filter(v => v != null && v !== '')
  const diff = new Set(comparable.map(v => String(v))).size > 1
  return { key, group, label, values, raw, best, badge, kind, diff }
}

export function compareRows(items, isCamera) {
  if (!items.length) return []
  const displayPrices = items.map(p => p.displayPrice ?? p.price ?? p.used?.cents ?? null)
  const tbPrices = items.map(p => p.offers?.tb && !p.offers.tb.stale ? p.offers.tb.cents : null)
  const jdPrices = items.map(p => p.offers?.jd && !p.offers.jd.stale ? p.offers.jd.cents : null)
  const announcedDates = items.map(p => p.announced || null)

  const rows = [
    makeRow({
      key: 'price', group: '价格与行情', label: '参考现价', kind: 'price',
      values: items, raw: displayPrices,
      best: numericBest(displayPrices, 'min'), badge: '最低'
    }),
    makeRow({
      key: 'tb', group: '价格与行情', label: '淘宝实时价', kind: 'offer-tb',
      values: items, raw: tbPrices,
      best: numericBest(tbPrices, 'min'), badge: '更低'
    }),
    makeRow({
      key: 'jd', group: '价格与行情', label: '京东实时价', kind: 'offer-jd',
      values: items, raw: jdPrices,
      best: numericBest(jdPrices, 'min'), badge: '更低'
    })
  ]

  if (isCamera) {
    const usedPrices = items.map(p => p.used?.cents ?? null)
    if (usedPrices.some(Boolean)) {
      rows.push(makeRow({
        key: 'used', group: '价格与行情', label: '二手参考价', kind: 'used',
        values: items, raw: usedPrices,
        best: numericBest(usedPrices, 'min'), badge: '更低'
      }))
    }
  }

  const changes = items.map(p => p.change ?? null)
  if (changes.some(v => v != null)) {
    rows.push(makeRow({
      key: 'change', group: '价格与行情', label: '近 7 日走势', kind: 'trend',
      values: items, raw: changes,
      best: numericBest(changes, 'min')
    }))
  }

  rows.push(
    makeRow({
      key: 'tier', group: '价格与行情', label: '卡牌等级', kind: 'tier',
      values: items, raw: items.map(p => p.tier || '')
    }),
    makeRow({
      key: 'brand', group: '核心规格', label: '品牌 / 系列', kind: 'text',
      values: items.map(p => `${p.brand} · ${p.series}`),
      raw: items.map(p => `${p.brand} · ${p.series}`)
    }),
    makeRow({
      key: 'mount', group: '核心规格', label: '卡口', kind: 'mount',
      values: items, raw: items.map(p => p.mount)
    }),
    makeRow({
      key: 'format', group: '核心规格', label: isCamera ? '传感器画幅' : '像场画幅', kind: 'text',
      values: items.map(p => p.format),
      raw: items.map(p => p.format),
      best: numericBest(items.map(p => FORMAT_RANK[p.format] ?? null), 'max'),
      badge: '更大画幅'
    })
  )

  if (isCamera) {
    const pixels = items.map(parsePixels)
    const weights = items.map(p => p.weight || null)
    const volumes = items.map(p => {
      if (!p.size) return null
      const parts = p.size.split('x').map(Number)
      return parts.length === 3 && parts.every(n => n > 0) ? Math.round(parts[0] * parts[1] * parts[2] / 1000) : null
    })
    rows.push(
      makeRow({
        key: 'mp', group: '核心规格', label: '有效像素', kind: 'text',
        values: items.map((p, i) => pixels[i] ? `${pixels[i]} 万像素` : '—'),
        raw: pixels, best: numericBest(pixels, 'max'), badge: '更高'
      }),
      makeRow({
        key: 'kind', group: '核心规格', label: '机身类型', kind: 'text',
        values: items.map(p => p.kind || '—'), raw: items.map(p => p.kind || '')
      })
    )
    if (items.some(p => p.lens)) {
      rows.push(makeRow({
        key: 'lens', group: '核心规格', label: '内置镜头', kind: 'text',
        values: items.map(p => p.lens || '可换镜头'), raw: items.map(p => p.lens || '')
      }))
    }
    rows.push(
      makeRow({
        key: 'weight', group: '体积与发布', label: '机身重量', kind: 'weight',
        values: weights, raw: weights,
        best: numericBest(weights, 'min'), badge: '最轻'
      }),
      makeRow({
        key: 'size', group: '体积与发布', label: '尺寸（宽×高×厚）', kind: 'text',
        values: items.map(p => p.size ? p.size.replaceAll('x', ' × ') + ' mm' : '—'),
        raw: items.map(p => p.size || ''),
        best: numericBest(volumes, 'min'), badge: '更紧凑'
      }),
      makeRow({
        key: 'announced', group: '体积与发布', label: '发布时间', kind: 'date',
        values: items, raw: announcedDates,
        best: numericBest(announcedDates.map(dateRank), 'max'), badge: '最新'
      }),
      makeRow({
        key: 'date', group: '体积与发布', label: '日本上市', kind: 'sale-date',
        values: items, raw: items.map(p => p.date || '')
      }),
      makeRow({
        key: 'status', group: '体积与发布', label: '生产状态', kind: 'status',
        values: items, raw: items.map(p => p.discontinued ? '已停产' : '未标注停产')
      })
    )
  } else {
    const apertures = items.map(p => parseAperture(p.aperture))
    const focals = items.map(p => parseFocal(p.focalLength))
    const zoomRatios = focals.map(f => f && f[1] > f[0] ? Math.round((f[1] / f[0]) * 10) / 10 : null)
    rows.push(
      makeRow({
        key: 'spec', group: '核心规格', label: '镜头类型', kind: 'text',
        values: items.map(p => p.spec || '—'), raw: items.map(p => p.spec || '')
      }),
      makeRow({
        key: 'focal', group: '核心规格', label: '焦段', kind: 'text',
        values: items.map((p, i) => zoomRatios[i] ? `${p.focalLength}（${zoomRatios[i]}×）` : (p.focalLength || '—')),
        raw: items.map(p => p.focalLength || '')
      }),
      makeRow({
        key: 'aperture', group: '核心规格', label: '最大光圈', kind: 'text',
        values: items.map(p => p.aperture || '—'),
        raw: apertures, best: numericBest(apertures, 'min'), badge: '更大光圈'
      }),
      makeRow({
        key: 'announced', group: '发布与特点', label: '发布时间', kind: 'date',
        values: items, raw: announcedDates,
        best: numericBest(announcedDates.map(dateRank), 'max'), badge: '最新'
      })
    )
  }

  rows.push(makeRow({
    key: 'highlight', group: isCamera ? '主要特点' : '发布与特点', label: '主要特点', kind: 'highlight',
    values: items.map(p => p.highlight || '—'),
    raw: items.map(p => p.highlight || '')
  }))

  return rows
}

const PRESETS = {
  camera: [
    { key: 'cmpPreset1', label: '主流全画幅四强', ids: ['a74', 'r62', 'z63', 's52'] },
    { key: 'cmpPreset2', label: '高像素旗舰对比', ids: ['a7r5', 'r5', 'z8', 'gfx100s2'] },
    { key: 'cmpPreset3', label: '热门 APS-C 对比', ids: ['xt5', 'a67', 'r7', 'z502'] },
    { key: 'cmpPreset4', label: '索尼黑卡 & ZV 卡片机', ids: ['rx100m7', 'zv1m2', 'zv1', 'rx1rm3'] }
  ],
  lens: [
    { key: 'cmpLensPreset1', label: '四家 24-70mm F2.8', ids: ['fe24', 'rf24', 'z2470s', 'l2470'] },
    { key: 'cmpLensPreset2', label: '四家 50mm F1.8', ids: ['fe50', 'rf50', 'z50', 'l50'] },
    { key: 'cmpLensPreset3', label: '佳能 RF-S 三支对比', ids: ['rfs1018', 'rfs1815', 'rfs5521'] },
    { key: 'cmpLensPreset4', label: 'RF 第三方手动定焦', ids: ['lw15', 'lw10', 'tt90125', 'by5518'] }
  ]
}

// Row translation for display only. compareRows() itself keeps canonical values for tests and logic.
function localizeRows(rows, items, isCamera) {
  const labelKeys = {
    price: 'cmpLabelPrice', tb: 'cmpLabelTb', jd: 'cmpLabelJd', used: 'cmpLabelUsed', change: 'cmpLabelChange',
    tier: 'cmpLabelTier', brand: 'cmpLabelBrand', mount: 'cmpLabelMount',
    format: isCamera ? 'cmpLabelFormatCam' : 'cmpLabelFormatLens', mp: 'cmpLabelMp', kind: 'cmpLabelKind',
    lens: 'cmpLabelLens', weight: 'cmpLabelWeight', size: 'cmpLabelSize', announced: 'cmpLabelAnnounced',
    date: 'cmpLabelSaleDate', status: 'cmpLabelStatus', spec: 'cmpLabelSpec', focal: 'cmpLabelFocal',
    aperture: 'cmpLabelAperture', highlight: 'cmpLabelHighlight'
  }
  const groupKeys = {
    '价格与行情': 'cmpGroupPrice', '核心规格': 'cmpGroupCore', '体积与发布': 'cmpGroupSize',
    '发布与特点': 'cmpGroupRelease', '主要特点': 'cmpLabelHighlight'
  }
  const badgeKeys = {
    '最低': 'cmpBadgeMin', '更低': 'cmpBadgeLower', '更大画幅': 'cmpBadgeBiggerFmt', '更高': 'cmpBadgeHigher',
    '最轻': 'cmpBadgeLightest', '更紧凑': 'cmpBadgeCompact', '最新': 'cmpBadgeNewest', '更大光圈': 'cmpBadgeWiderAp'
  }
  return rows.map(row => {
    let values = row.values
    if (row.key === 'brand') values = items.map(p => `${brandName(p.brand)} · ${seriesName(p.series)}`)
    else if (row.key === 'format') values = items.map(p => formatName(p.format))
    else if (row.key === 'kind') values = items.map(p => kindName(p.kind) || '—')
    else if (row.key === 'lens') values = items.map(p => p.lens || t('cmpSwappable'))
    else if (row.key === 'spec') values = items.map(p => specName(p.spec, false) || '—')
    else if (row.key === 'mp') values = row.values.map((v, i) => row.raw[i] ? t('cmpMpUnit', { n: row.raw[i] }) : '—')
    else if (row.key === 'highlight') values = items.map(p => highlightText(p) || '—')
    return {
      ...row,
      label: labelKeys[row.key] ? t(labelKeys[row.key]) : row.label,
      group: groupKeys[row.group] ? t(groupKeys[row.group]) : row.group,
      badge: badgeKeys[row.badge] ? t(badgeKeys[row.badge]) : row.badge,
      values
    }
  })
}

export function createCompare({
  root, icon, price, itemPrice, shop, nameOf, cardName, corner, photo,
  tierMark, newBadge, spark, chinaDate, dateLabel, find, detail, openStudio,
  notify, match, search, onChange
}) {
  let list = []
  let diffOnly = false
  let pickerSlot = null
  let pickerBrand = ''
  let pickerMount = ''
  let pickerSeries = ''
  let pickerQuery = ''
  let state = loadState()

  function loadState() {
    try {
      return normalizeCompareState(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'))
    } catch {
      return { mode: 'camera', camera: [], lens: [] }
    }
  }
  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    onChange?.(summary())
  }
  function summary() {
    return {
      mode: state.mode,
      camera: state.camera,
      lens: state.lens,
      total: state.camera.length + state.lens.length,
      ids: new Set([...state.camera, ...state.lens])
    }
  }
  function activeItems() {
    return state[state.mode].map(find).filter(Boolean)
  }

  function renderCell(row, idx, items) {
    const isBest = row.best.has(idx)
    const mark = isBest && row.badge ? `<span class="cmp-best">${row.badge}</span>` : ''
    const v = row.values[idx]
    switch (row.kind) {
      case 'price': {
        const p = v
        if (!p.displayPrice) return `<span class="cmp-muted">${t('noQuote')}</span>`
        const minPrice = Math.min(...row.raw.filter(n => typeof n === 'number'))
        const delta = !isBest && row.raw.filter(n => typeof n === 'number').length >= 2 && p.displayPrice > minPrice
          ? `<small class="cmp-sub">+${price(p.displayPrice - minPrice)}</small>` : ''
        return `<div class="cmp-val"><strong>${itemPrice(p)}</strong>${mark}</div>${delta}`
      }
      case 'offer-tb':
      case 'offer-jd': {
        const src = row.kind === 'offer-tb' ? 'tb' : 'jd'
        const o = v.offers?.[src]
        if (!o) return '<span class="cmp-muted">—</span>'
        return `<div class="cmp-val"><span>${price(o.cents)}</span>${mark}</div><small class="cmp-sub">${o.stale ? t('staleTag') : ''}${chinaDate(o.at)}</small>`
      }
      case 'used': {
        const u = v.used
        if (!u) return '<span class="cmp-muted">—</span>'
        const src = u.source === 'zhuanzhuan' ? (shopLocaleZh() ? '转转' : 'Zhuanzhuan')
          : u.source === 'xianyu' ? (shopLocaleZh() ? '闲鱼' : 'Xianyu')
          : { kakaku: '価格.com', kamerastore: 'Kamerastore' }[u.source] ?? u.source
        return `<div class="cmp-val"><span>≈${price(u.cents)}</span>${mark}</div><small class="cmp-sub">${src}</small>`
      }
      case 'trend': {
        const p = v
        if (p.change == null) return '<span class="cmp-muted">—</span>'
        const dir = p.change < 0 ? 'fall' : p.change > 0 ? 'rise' : 'flat'
        const delta = `<span class="delta ${dir}">${p.change ? icon(dir) : ''}${Math.abs(p.change).toFixed(1)}%</span>`
        return `<div class="cmp-trend">${delta}${p.used ? '' : spark(p.trend)}</div>`
      }
      case 'tier':
        return v.tier ? tierMark(v.tier) : `<span class="cmp-muted">${t('cmpUnrated')}</span>`
      case 'mount':
        return `<span class="cmp-mount" data-mount="${v.mount}">${mountLabel(v.mount, v.fixedLens)}</span>`
      case 'weight': {
        if (!v) return '<span class="cmp-muted">—</span>'
        const minW = Math.min(...row.raw.filter(n => typeof n === 'number'))
        const diff = !isBest && row.raw.filter(n => typeof n === 'number').length >= 2 && v > minW
          ? `<small class="cmp-sub">+${v - minW} g</small>` : ''
        return `<div class="cmp-val"><span>${v} g</span>${mark}</div>${diff}`
      }
      case 'date': {
        const p = v
        if (!p.announced) return `<span class="cmp-muted">${t('dateUnknown')}</span>`
        const text = p.announcedBy ? t('notLaterThan', { date: dateLabel(p.announced) }) : dateLabel(p.announced)
        return `<div class="cmp-val"><span>${text}</span>${mark}</div>`
      }
      case 'sale-date':
        return v.date ? `<span>${dateLabel(v.date)}</span>` : '<span class="cmp-muted">—</span>'
      case 'status':
        return v.discontinued
          ? `<span class="cmp-status retired">${t('cmpRetired')}</span>`
          : `<span class="cmp-status">${t('cmpOnSale')}</span>`
      case 'highlight':
        return `<p class="cmp-highlight">${v}</p>`
      default:
        return `<div class="cmp-val"><span>${v}</span>${mark}</div>`
    }
  }

  function shopLocaleZh() {
    return document.documentElement.lang === 'zh-CN'
  }

  function renderPicker() {
    if (pickerSlot == null) return ''
    const isCamera = state.mode === 'camera'
    const selected = new Set(state[state.mode])
    const pool = list.filter(p => p.camera === isCamera && (!pickerQuery || match(p, pickerQuery)))
    const brands = [...new Set(pool.filter(p => !pickerMount || p.mount === pickerMount).map(p => p.brand))]
    if (pickerBrand && !brands.includes(pickerBrand)) pickerBrand = ''
    const mounts = isCamera ? [] : [...new Set(pool.filter(p => !pickerBrand || p.brand === pickerBrand).map(p => p.mount))]
    if (pickerMount && !mounts.includes(pickerMount)) pickerMount = ''
    const branded = pool.filter(p => (!pickerBrand || p.brand === pickerBrand) && (!pickerMount || p.mount === pickerMount))
    const seriesMap = Map.groupBy(branded, p => p.series)
    const seriesList = [...seriesMap.keys()]
    if (isCamera) {
      seriesList.sort((a, b) => (seriesMap.get(a)[0].seriesOrder ?? 1e9) - (seriesMap.get(b)[0].seriesOrder ?? 1e9)
        || a.localeCompare(b, 'zh-CN', { numeric: true }))
    }
    if (!pickerBrand || !seriesMap.has(pickerSeries)) pickerSeries = ''
    const results = branded.filter(p => !pickerSeries || p.series === pickerSeries)
    if (isCamera) {
      results.sort((a, b) => !a.date ? Number(!!b.date) : !b.date ? -1 : b.date.localeCompare(a.date))
    }
    const replacing = pickerSlot < state[state.mode].length ? find(state[state.mode][pickerSlot]) : null
    const title = replacing
      ? t('cmpReplaceSlot', { n: pickerSlot + 1, name: nameOf(replacing) })
      : t('cmpAddKindToCompare', { kind: t(isCamera ? 'kindCamera' : 'kindLens'), count: state[state.mode].length, max: MAX_COMPARE })
    const countVars = { n: results.length, kind: t(isCamera ? 'kindCamera' : 'kindLens') }
    return `<div class="cmp-picker-backdrop" data-cmp="close-picker">
      <div class="cmp-picker" role="dialog" aria-modal="true" aria-label="${title}">
        <div class="cmp-picker-head">
          <h3>${title}</h3>
          <button data-cmp="close-picker" aria-label="${t('close')}">${icon('close')}</button>
        </div>
        <div class="cmp-picker-controls">
          <label class="cmp-search">${icon('search')}<input type="search" data-cmp-input="query" value="${pickerQuery.replaceAll('"', '&quot;')}" placeholder="${t('cmpSearchPickerPh')}" autofocus></label>
          <select data-cmp-select="brand" aria-label="${t('cmpByBrandAria')}">
            <option value="">${t('allBrands')}</option>
            ${brands.map(b => `<option value="${b}" ${b === pickerBrand ? 'selected' : ''}>${brandName(b)}</option>`).join('')}
          </select>
          ${isCamera
            ? `<select data-cmp-select="series" aria-label="${t('cmpBySeriesAria')}" ${!pickerBrand ? 'disabled' : ''}>
                <option value="">${t('allSeries')}</option>
                ${seriesList.map(s => `<option value="${s}" ${s === pickerSeries ? 'selected' : ''}>${seriesName(s)}</option>`).join('')}
              </select>`
            : `<select data-cmp-select="mount" aria-label="${t('cmpByMountAria')}">
                <option value="">${t('allMounts')}</option>
                ${mounts.map(m => `<option value="${m}" ${m === pickerMount ? 'selected' : ''}>${mountLabel(m, false)}</option>`).join('')}
              </select>`}
        </div>
        <div class="cmp-picker-meta">${t('cmpMatchCount', countVars)}</div>
        <div class="cmp-picker-list">
          ${results.slice(0, 80).map(p => {
            const chosen = selected.has(p.id)
            const sub = isCamera
              ? `${brandName(p.brand)} · ${p.mount} · ${formatName(p.format)} · ${specName(p.spec, true)}`
              : `${brandName(p.brand)} · ${p.mount} · ${formatName(p.format)} · ${p.focalLength} ${p.aperture}`
            return `<button class="cmp-pick-item ${chosen ? 'chosen' : ''}" data-cmp-pick="${p.id}">
              <span class="cmp-pick-photo" data-mount="${p.mount}">${photo(p)}${corner(p)}</span>
              <span class="cmp-pick-info">
                <strong>${nameOf(p)}</strong>
                <small>${sub}</small>
              </span>
              <span class="cmp-pick-right">
                <b>${itemPrice(p)}</b>
                <span class="cmp-pick-tag">${t(chosen ? 'cmpChosen' : 'cmpChoose')}</span>
              </span>
            </button>`
          }).join('') || `<div class="cmp-picker-empty">${t('cmpNoMatch')}</div>`}
          ${results.length > 80 ? `<div class="cmp-picker-more">${t('cmpFirst80')}</div>` : ''}
        </div>
      </div>
    </div>`
  }

  function render() {
    if (root.hidden) return
    const isCamera = state.mode === 'camera'
    const items = activeItems()
    const slotCount = visibleSlotCount(items.length)
    const slots = Array.from({ length: slotCount }, (_, i) => items[i] ?? null)
    const canAddMore = items.length >= 2 && items.length < MAX_COMPARE
    const rows = localizeRows(compareRows(items, isCamera), items, isCamera)
    const visibleRows = diffOnly ? rows.filter(r => r.diff || r.kind === 'highlight') : rows
    const presets = PRESETS[state.mode].filter(pr => pr.ids.every(id => find(id)))
    const kindWord = t(isCamera ? 'kindCamera' : 'kindLens')
    const kindWordZh = t(isCamera ? 'cameraTab' : 'lensTab')

    const slotCards = slots.map((p, i) => {
      if (!p) {
        return `<div class="cmp-slot empty">
          <button class="cmp-add-card" data-cmp-slot="${i}">
            <span class="cmp-add-icon">${icon('plus')}</span>
            <strong>${i === 0 ? t('cmpPickFirst', { kind: kindWord }) : t('cmpPickAnother')}</strong>
            <small>${t('cmpRangeTip', { max: MAX_COMPARE })}</small>
          </button>
        </div>`
      }
      const brandLabel = !p.camera ? `<span class="card-brand">${brandName(p.brand)}</span>` : ''
      const seriesLabel = p.camera || p.series !== p.mount ? `<span class="series-name">${seriesName(p.series)}</span>` : ''
      return `<div class="cmp-slot filled" data-mount="${p.mount}" data-tier="${p.tier || ''}">
        <div class="cmp-card-top">
          <span class="series-label">${corner(p)}${brandLabel}${seriesLabel}</span>
          <div class="cmp-card-btns">
            <button data-cmp-slot="${i}" title="${t('cmpReplaceBtn')}" aria-label="${t('cmpReplaceBtn')} ${nameOf(p)}">${t('cmpReplaceBtn')}</button>
            <button data-cmp-remove="${p.id}" title="${t('cmpRemove')}" aria-label="${t('cmpRemove')} ${nameOf(p)}">${icon('close')}</button>
          </div>
        </div>
        <button class="cmp-card-body" data-detail="${p.id}" aria-label="${t('viewItemAria', { name: nameOf(p) })}">
          <span class="cmp-photo" style="--scene:url('/assets/series/${p.scene}.webp')">${photo(p)}${tierMark(p.tier)}${newBadge(p)}</span>
          <h3>${cardName(p)}</h3>
        </button>
        <div class="cmp-card-foot">
          <strong>${itemPrice(p)}</strong>
          ${p.fixedLens ? `<span class="cmp-fixed-tag">${t('fixedLens')}</span>` : `<button class="cmp-kit-btn" data-kit="${p.id}">${t('cmpGoKit')} ${icon('arrow')}</button>`}
        </div>
      </div>`
    }).join('')

    let tableHtml = ''
    if (items.length) {
      let lastGroup = ''
      const bodyRows = visibleRows.map(row => {
        const groupHead = row.group !== lastGroup
          ? `<tr class="cmp-group"><th colspan="${slotCount + 1}">${row.group}</th></tr>`
          : ''
        lastGroup = row.group
        const cells = slots.map((p, i) => {
          if (!p) return '<td class="cmp-empty-cell">—</td>'
          return `<td class="${row.best.has(i) ? 'is-best' : ''}">${renderCell(row, i, items)}</td>`
        }).join('')
        return `${groupHead}<tr class="${row.diff && items.length > 1 ? 'has-diff' : ''}"><th>${row.label}</th>${cells}</tr>`
      }).join('')
      tableHtml = `<div class="cmp-table-wrap">
        <table class="cmp-table" aria-label="${t('cmpTableAria', { kind: kindWordZh })}">
          <colgroup><col class="cmp-col-label">${slots.map(() => '<col class="cmp-col-item">').join('')}</colgroup>
          <tbody>${bodyRows || `<tr><td colspan="${slotCount + 1}" class="cmp-no-diff">${t('cmpNoDiff')}</td></tr>`}</tbody>
        </table>
      </div>`
    } else {
      tableHtml = `<div class="cmp-empty-guide">
        <p>${t('cmpEmptyGuide', { max: MAX_COMPARE, kind: kindWord })}</p>
        ${presets.length ? `<div class="cmp-presets"><span>${t('cmpQuickPresets')}</span>${presets.map((pr, idx) =>
          `<button data-cmp-preset="${idx}">${t(pr.key)}</button>`).join('')}</div>` : ''}
      </div>`
    }

    const cornerHtml = items.length === 0
      ? `<span>${t('cmpSelectCount', { max: MAX_COMPARE })}</span><small>${t('cmpFull2Tip')}</small>`
      : items.length === 1
        ? `<span>${t('cmpSelected1', { max: MAX_COMPARE })}</span><small>${t('cmpSelect1More')}</small>`
        : `<span>${t('cmpComparing', { n: items.length })}</span>
          ${canAddMore ? `<button class="cmp-corner-add" data-cmp-slot="${items.length}">${icon('plus')}${t('cmpAddOneMore')}</button>` : ''}
          <small>${t('cmpGreenTip')}</small>`

    root.innerHTML = `<div class="wrap cmp-page">
      <div class="cmp-head">
        <div>
          <h2>${t('cmpHeadTitle')} <small>${t('cmpHeadSub', { max: MAX_COMPARE })}</small></h2>
        </div>
        <div class="cmp-head-tools">
          <div class="cmp-mode" role="tablist" aria-label="${t('cmpCompareKindAria')}">
            <button role="tab" aria-selected="${isCamera}" class="${isCamera ? 'active' : ''}" data-cmp-mode="camera">${icon('camera')}${t('cmpCameraMode')}<b>${state.camera.length}/${MAX_COMPARE}</b></button>
            <button role="tab" aria-selected="${!isCamera}" class="${!isCamera ? 'active' : ''}" data-cmp-mode="lens">${icon('lens')}${t('cmpLensMode')}<b>${state.lens.length}/${MAX_COMPARE}</b></button>
          </div>
          ${canAddMore ? `<button class="cmp-add-more" data-cmp-slot="${items.length}">${icon('plus')}${t('cmpAddKindToCompare', { kind: kindWord, count: items.length, max: MAX_COMPARE })}</button>` : ''}
          <label class="cmp-diff-toggle" ${items.length < 2 ? 'hidden' : ''}>
            <input type="checkbox" data-cmp-diff ${diffOnly ? 'checked' : ''}>${t('cmpOnlyDiff')}
          </label>
          ${items.length ? `<button class="cmp-clear" data-cmp="clear">${t('cmpClear')}</button>` : ''}
        </div>
      </div>
      ${items.length && presets.length ? `<div class="cmp-presets inline"><span>${t('cmpHotPlans')}</span>${presets.map((pr, idx) =>
        `<button data-cmp-preset="${idx}">${t(pr.key)}</button>`).join('')}</div>` : ''}
      <div class="cmp-board" style="--cols:${slotCount}">
        <div class="cmp-slots-row">
          <div class="cmp-corner-cell">${cornerHtml}</div>
          ${slotCards}
        </div>
        ${tableHtml}
      </div>
    </div>${renderPicker()}`
  }

  root.addEventListener('click', e => {
    const btn = e.target.closest('button')
    if (!btn) {
      if (e.target.dataset.cmp === 'close-picker') {
        pickerSlot = null
        render()
      }
      return
    }
    const d = btn.dataset
    if (d.cmpMode) {
      state = { ...state, mode: d.cmpMode }
      pickerSlot = null
      pickerBrand = pickerMount = pickerSeries = pickerQuery = ''
      saveState()
      render()
    } else if (d.cmp === 'clear') {
      state = { ...state, [state.mode]: [] }
      diffOnly = false
      saveState()
      render()
    } else if (d.cmp === 'close-picker') {
      pickerSlot = null
      render()
    } else if ('cmpSlot' in d) {
      pickerSlot = Number(d.cmpSlot)
      pickerBrand = pickerMount = pickerSeries = pickerQuery = ''
      render()
      root.querySelector('[data-cmp-input="query"]')?.focus()
    } else if (d.cmpRemove) {
      state = removeCompareItem(state, d.cmpRemove, state.mode === 'camera')
      saveState()
      render()
    } else if (d.cmpPick) {
      const p = find(d.cmpPick)
      if (!p) return
      state = replaceCompareItem(state, pickerSlot, p)
      pickerSlot = null
      saveState()
      render()
    } else if ('cmpPreset' in d) {
      const presets = PRESETS[state.mode].filter(pr => pr.ids.every(id => find(id)))
      const preset = presets[Number(d.cmpPreset)]
      if (!preset) return
      state = { ...state, [state.mode]: preset.ids.slice(0, MAX_COMPARE) }
      saveState()
      render()
    }
  })

  root.addEventListener('change', e => {
    const el = e.target
    if (el.matches('[data-cmp-diff]')) {
      diffOnly = el.checked
      render()
    } else if (el.dataset.cmpSelect === 'brand') {
      pickerBrand = el.value
      pickerSeries = ''
      render()
    } else if (el.dataset.cmpSelect === 'mount') {
      pickerMount = el.value
      render()
    } else if (el.dataset.cmpSelect === 'series') {
      pickerSeries = el.value
      render()
    }
  })

  root.addEventListener('input', e => {
    if (e.target.dataset.cmpInput === 'query') {
      pickerQuery = e.target.value
      const pos = e.target.selectionStart
      render()
      const input = root.querySelector('[data-cmp-input="query"]')
      if (input) {
        input.focus()
        input.setSelectionRange(pos, pos)
      }
    }
  })

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !root.hidden && pickerSlot != null) {
      pickerSlot = null
      render()
    }
  })

  return {
    summary,
    relabel: render,
    has: id => state.camera.includes(id) || state.lens.includes(id),
    toggle(p) {
      if (!p) return
      const bucket = p.camera ? 'camera' : 'lens'
      const kind = t(p.camera ? 'kindCamera' : 'kindLens')
      if (state[bucket].includes(p.id)) {
        state = removeCompareItem(state, p.id, p.camera)
        saveState()
        render()
        notify(t('cmpRemovedToast', { kind }))
        return false
      }
      const res = addCompareItem(state, p)
      if (!res.added && res.reason === 'full') {
        notify(t('cmpFullToast', { max: MAX_COMPARE, kind }))
        return false
      }
      state = res.state
      saveState()
      render()
      notify(t('cmpAddedToast', { n: state[bucket].length, max: MAX_COMPARE }))
      return true
    },
    add(p) {
      if (!p) return
      const res = addCompareItem(state, p)
      if (!res.added && res.reason === 'full') {
        notify(t('cmpFullShort', { max: MAX_COMPARE, kind: t(p.camera ? 'kindCamera' : 'kindLens') }))
      } else {
        state = res.state
        saveState()
      }
      render()
    },
    enter(p) {
      if (p) {
        const res = addCompareItem(state, p)
        if (!res.added && res.reason === 'full') {
          state = { ...state, mode: p.camera ? 'camera' : 'lens' }
          notify(t('cmpBarFull', { max: MAX_COMPARE }))
        } else {
          state = res.state
        }
        saveState()
      }
      render()
    },
    search() {
      const q = search.value.trim()
      if (!q) return
      const matched = list.filter(p => match(p, q))
      if (matched.length && !matched.some(p => p.camera === (state.mode === 'camera'))) {
        state = { ...state, mode: matched[0].camera ? 'camera' : 'lens' }
        saveState()
      }
      pickerSlot = Math.min(state[state.mode].length, MAX_COMPARE - 1)
      pickerQuery = q
      pickerBrand = pickerMount = pickerSeries = ''
      render()
      const input = root.querySelector('[data-cmp-input="query"]')
      if (input) {
        input.focus()
        input.setSelectionRange(q.length, q.length)
      }
    },
    refresh(products) {
      list = products
      const valid = new Set(products.map(p => p.id))
      state = normalizeCompareState(state, id => valid.has(id))
      saveState()
      render()
    }
  }
}
