import { t, getLang, brandName, seriesName, formatName, kindName, specName, mountLabel } from './i18n.js'
import { highlightText } from './highlights.js'
import { GUIDE_LIST, buildGuideTree, guideBySlug, seriesKeyOf, seriesInfoFor, isEditorialModel, modelIntroFor, productYear, productDateKey } from './guide-data.js'

const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
const ic = (d, vb = '0 0 24 24') => `<svg aria-hidden="true" viewBox="${vb}">${d}</svg>`
const ICONS = {
  chevron: ic('<path d="m9 6 6 6-6 6"/>'),
  down: ic('<path d="m6 9 6 6 6-6"/>'),
  arrow: ic('<path d="M3 12h17m-7-7 7 7-7 7"/>'),
  back: ic('<path d="M21 12H4m7-7-7 7 7 7"/>'),
  tree: ic('<path d="M4 4v16M4 8h6M4 16h6"/><rect x="10" y="5" width="10" height="6" rx="1.5"/><rect x="10" y="13" width="10" height="6" rx="1.5"/>'),
  timeline: ic('<path d="M6 3v18"/><circle cx="6" cy="7" r="2.3"/><circle cx="6" cy="16" r="2.3"/><path d="M11 7h9M11 16h6"/>'),
  camera: ic('<path d="M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>'),
  lens: ic('<rect x="5" y="2" width="14" height="17" rx="2"/><path d="M5 6h14M5 13h14M7 19v2q0 1 1 1h8q1 0 1-1v-2M9 8.5v2M12 8.5v2M15 8.5v2"/>'),
  external: ic('<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>'),
  close: ic('<path d="M6 6l12 12M6 18 18 6"/>'),
  search: ic('<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 4.5 4.5"/>'),
}

export function createGuide({
  root, nameOf, price, itemPrice, photo, find,
  detail, notify, toggleCompare, compareHas, goCatalog, navigate
}) {
  const state = {
    hash: '#guide',
    feature: 0, filter: 'all', chapter: 'overview', tip: 0,
    slug: null,
    modelFocus: null,
    view: 'tree',
    query: '',
    cat: 'all',
    hideRetired: false,
    year: 'all',
    series: 'all',
    showMilestones: true,
    folded: new Set(),
    openSeries: new Set(),
    openModels: new Set(),
    initializedFor: null
  }

  let currentProducts = []
  const brandItems = g => currentProducts.filter(p => p.brand === g.brand)

  function brandCounts(g) {
    const list = brandItems(g)
    const body = list.filter(p => p.camera).length
    return { body, lens: list.length - body }
  }

  function seriesMeta(g, items) {
    const map = new Map()
    for (const p of items) {
      const key = seriesKeyOf(p)
      if (!map.has(key)) map.set(key, { key, series: p.series, camera: p.camera, items: [], info: seriesInfoFor(g, p) || { tag: '', tier: '', desc: '' } })
      map.get(key).items.push(p)
    }
    const list = [...map.values()]
    for (const s of list) {
      const years = s.items.map(productYear).filter(Boolean)
      s.minYear = years.length ? Math.min(...years) : 0
      s.maxYear = years.length ? Math.max(...years) : 0
      s.order = s.items.reduce((m, p) => Math.min(m, p.seriesOrder ?? 999), 999)
      s.items.sort((a, b) => productDateKey(b).localeCompare(productDateKey(a)) || nameOf(a).localeCompare(nameOf(b), 'en', { numeric: true }))
    }
    list.sort((a, b) => Number(b.camera) - Number(a.camera) || a.order - b.order || a.minYear - b.minYear || a.series.localeCompare(b.series, 'zh-CN', { numeric: true }))
    return list
  }

  function initBrandState(g) {
    if (state.initializedFor === g.brand) return
    state.initializedFor = g.brand
    state.view = 'tree'
    state.query = ''
    state.cat = 'all'
    state.hideRetired = false
    state.year = 'all'
    state.series = 'all'
    state.showMilestones = true
    initTree(g)
  }

  function initTree(g) {
    state.openModels.clear()
    setExpansion(g,true,line=>!line.items[0].camera && line.items.length<=3)
  }

  function render() {
    if (!state.slug) renderHome()
    else {
      const g = guideBySlug(state.slug)
      if (!g?.slug) { state.slug = null; state.hash = '#guide'; renderHome(); return }
      initBrandState(g)
      renderBrand(g)
      if (state.modelFocus) {
        const id = state.modelFocus
        state.modelFocus = null
        requestAnimationFrame(() => scrollToModel(id))
      }
    }
  }

  // Use the same products as the catalog so the illustrations follow the inventory.
  const features = [
    { slug: 'nikon', tip: 1, ids: ['zf', 'zfc'], title: 'gQnikon' },
    { slug: 'canon', tip: 0, ids: ['r7', 'r8'], title: 'gQcanon' },
    { slug: 'sony', tip: 0, ids: ['a7r5', 'a7c'], title: 'gQsony' }
  ]
  const covers = {
    canon: 'r5', sony: 'a74', nikon: 'z8', fujifilm: 'xt5', panasonic: 's52',
    'om-system': 'om3', olympus: 'ep7', leica: 'm11', hasselblad: 'x2d2', ricoh: 'k1m2',
    sigma: 'sbf', viltrox: 'vt5617', yongnuo: 'yn8518s', laowa: 'lw100', ttartisan: 'tt3514',
    '7artisans': 'qa50105', sirui: 'sr7512', meike: 'mk8518', zhongyi: 'zy50095',
    'brightin-star': 'by3512', astrhori: 'ah502'
  }
  const chapters = {
    overview: 'gSecOverview', family: 'gSecSubBrands', naming: 'gSecNaming',
    series: 'gSecSeries', tree: 'gSecTree', tips: 'gSecTips'
  }

  const shortLabels = {overview:'简介', family:'产品线', naming:'命名', series:'系列', tree:'型号', tips:'问答'}

  function brandTitle(g) {
    const en = brandItems(g)[0]?.en
    return esc(brandName(g.brand)) + (en && getLang() === 'zh' ? `<small>${esc(en)}</small>` : '')
  }

  function counts(g) {
    const {body, lens} = brandCounts(g)
    return [body && t('gBodyCount', {n:body}), lens && t('gLensCount', {n:lens})].filter(Boolean).map(esc).join(' · ')
  }

  function picture(p, loading='lazy') {
    return p ? `<img src="/assets/${p.noPhoto ? 'logo.svg' : esc(p.id)+'.jpg'}" alt="" loading="${loading}">` : ''
  }

  function cover(g, loading) {
    return picture(find(covers[g.slug]) || brandItems(g)[0], loading)
  }

  function brandLogo(g) {
    return `<img src="${esc(g.logo)}" alt="${esc(brandName(g.brand))} logo" loading="lazy">`
  }

  function renderFeature() {
    const f = features[state.feature]
    return `<button class="g-feature-link" data-g-path="${f.slug}/tips/${f.tip+1}">
      <span class="g-feature-copy">
        <span class="g-kicker">${esc(t('gFeatured'))}</span>
        <strong>${esc(t(f.title))}</strong>
        <span class="g-read">${esc(t('gRead'))} ${ICONS.arrow}</span>
      </span>
      <span class="g-pair" aria-hidden="true">${f.ids.map(id=>picture(find(id),'eager')).join('')}</span>
    </button>`
  }

  function renderHome() {
    const filters = [['all','gFilterAll'], ['body','gBodyCam'], ['lens','gLensBrands']]
    root.innerHTML = `<div class="wrap g-home">
      <section class="g-feature" aria-label="${esc(t('gFeatured'))}">
        <div data-g-feature aria-live="polite">${renderFeature()}</div>
        <div class="g-pages">
          <button data-g-step="-1" aria-label="${esc(t('gPrevQuestion'))}">${ICONS.back}</button>
          <span><b data-g-number>0${state.feature+1}</b> / 0${features.length}</span>
          <button data-g-step="1" aria-label="${esc(t('gNextQuestion'))}">${ICONS.arrow}</button>
        </div>
      </section>
      <div class="g-directory">
        <h1>${esc(t('gHomeTitle'))}</h1>
        <div class="g-filters" role="group" aria-label="${esc(t('gAllBrands'))}">
          ${filters.map(([id,key])=>`<button data-g-filter="${id}" aria-pressed="${id===state.filter}">${esc(t(key))}<small>${GUIDE_LIST.filter(g=>id==='all'||id===g.group).length}</small></button>`).join('')}
        </div>
      </div>
      <div class="g-index">
        ${GUIDE_LIST.map(g=>`<button class="g-entry" data-g-slug="${g.slug}" data-group="${g.group}" ${state.filter!=='all'&&state.filter!==g.group?'hidden':''}>
          <span class="g-product g-logo-box">${brandLogo(g)}</span>
          <span class="g-entry-copy"><strong>${brandTitle(g)}</strong><span>${counts(g)}</span></span>
          ${ICONS.chevron}
        </button>`).join('')}
      </div>
    </div>`
  }

  function renderBrand(g) {
    const idx = GUIDE_LIST.indexOf(g)
    const prev = GUIDE_LIST.at(idx-1)
    const next = GUIDE_LIST[(idx+1)%GUIDE_LIST.length]
    root.innerHTML = `<div class="wrap g-brand">
      <div class="g-breadcrumb">
        <button data-g-home="1">${ICONS.back}${esc(t('gHomeTitle'))}</button>
        <label class="g-select">
          <select data-g-switch aria-label="${esc(t('gAllBrands'))}">
            ${GUIDE_LIST.map(x=>`<option value="${x.slug}" ${x===g?'selected':''}>${esc(brandName(x.brand))}</option>`).join('')}
          </select>${ICONS.down}
        </label>
      </div>
      <div class="g-masthead">
        <div class="g-product">${cover(g,'eager')}</div>
        <div><h1>${brandTitle(g)}</h1><p>${counts(g)}</p></div>
        <button class="g-btn g-btn-brand" data-g-catalog-brand="1">${esc(t('gBrowseBrandCatalog'))} ${ICONS.arrow}</button>
      </div>
      <div class="g-chapters" role="group" aria-label="${esc(t('gHomeTitle'))}">
        ${Object.entries(chapters).map(([key,label])=>`<button data-g-path="${g.slug}/${key}" data-short="${shortLabels[key]}" aria-label="${esc(t(label))}" ${state.chapter===key?'aria-current="page"':''}>${esc(t(label))}</button>`).join('')}
      </div>
      ${getLang()!=='zh'?`<p class="g-lang-note">${esc(t('gBodyLangNote'))}</p>`:''}
      <div class="g-content">${chapterBody(g)}</div>
      <footer class="g-pager">
        <button data-g-slug="${prev.slug}" aria-label="${esc(t('gPrevBrand')+' '+brandName(prev.brand))}">${ICONS.back}${esc(brandName(prev.brand))}</button>
        <button data-g-home="1">${esc(t('gAllBrands'))}</button>
        <button data-g-slug="${next.slug}" aria-label="${esc(t('gNextBrand')+' '+brandName(next.brand))}">${esc(brandName(next.brand))}${ICONS.arrow}</button>
      </footer>
    </div>`
    const tabs = root.querySelector('.g-chapters')
    const active = tabs.querySelector('[aria-current]')
    tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth-active.offsetWidth)/2
  }

  function chapterBody(g) {
    switch(state.chapter) {
      case 'overview':
        return `<div class="g-overview">
          <div class="g-summary">${g.summary.map(p=>`<p>${esc(p)}</p>`).join('')}</div>
          <aside>
            <dl class="g-facts">
              ${[['gFactOrigin',g.origin],['gFactSince',g.since],['gFactMounts',g.mounts]].map(([key,value])=>`<div><dt>${esc(t(key))}</dt><dd>${esc(value)}</dd></div>`).join('')}
            </dl>
            <h2>${esc(t('gSecTips'))}</h2>
            ${g.tips.map((tip,i)=>`<button data-g-path="${g.slug}/tips/${i+1}">${esc(tip.q)}${ICONS.chevron}</button>`).join('')}
          </aside>
        </div>`
      case 'family':
      case 'naming':
        return `<div class="g-notes">${(state.chapter==='naming'?g.naming:g.subBrands).map(n=>`
          <article><div><h2>${esc(n.name||n.rule)}</h2>${n.example?`<small>${esc(n.example)}</small>`:''}</div>
          <p>${esc(n.desc)}</p></article>`).join('')}</div>`
      case 'tips':
        return `<div class="g-questions">${g.tips.map((tip,i)=>`<details ${state.tip===i?'open':''}>
          <summary>${esc(tip.q)}${ICONS.down}</summary><p>${esc(tip.a)}</p>
        </details>`).join('')}</div>`
      case 'series':
        return `<div class="g-series-index">${seriesMeta(g,brandItems(g)).map(s=>`
          <article>
            <div class="g-product">${picture(s.items[0])}</div>
            <div class="g-series-heading"><h2>${esc(seriesName(s.series))}</h2>
              <small>${[s.info.tag || s.info.tier,t('gSeriesModelsUnit',{n:s.items.length})].filter(Boolean).map(esc).join(' · ')}</small>
            </div>
            <p>${esc(s.info.desc)}</p>
            <div class="g-series-actions">
              <button data-g-locate-series="${esc(s.key)}">${ICONS.tree}${esc(t('gTreeView'))}</button>
              <button data-g-catalog-series="${esc(s.key)}">${ICONS.external}${esc(t('gGoSeriesCatalog'))}</button>
            </div>
          </article>`).join('')}</div>`
      case 'tree':
        return renderExplorer(g)
    }
  }

  function renderExplorer(g) {
    const sList = seriesMeta(g,brandItems(g))
    return `<div class="g-explorer">
          <div class="g-exp-toolbar">
            <div class="g-seg" role="tablist">
              <button role="tab" aria-selected="${state.view === 'tree'}" class="${state.view === 'tree' ? 'active' : ''}" data-g-view="tree">${ICONS.tree}${esc(t('gTreeView'))}</button>
              <button role="tab" aria-selected="${state.view === 'timeline'}" class="${state.view === 'timeline' ? 'active' : ''}" data-g-view="timeline">${ICONS.timeline}${esc(t('gTimelineView'))}</button>
            </div>
            <label class="g-search-box">${ICONS.search}<input type="search" data-g-search placeholder="${esc(t('gTreeSearchPh'))}" value="${esc(state.query)}" aria-label="${esc(t('gTreeSearchPh'))}"></label>
            <div class="g-exp-btns" ${state.view==='tree'?'':'hidden'}>
              <button class="g-mini-btn" data-g-expand-all>${esc(t('gExpandAll'))}</button>
              <button class="g-mini-btn" data-g-collapse-all>${esc(t('gCollapseAll'))}</button>
            </div>
          </div>
          <div class="g-exp-filters" data-g-filters>${renderFilters(g, sList)}</div>
          <div id="g-tree-body" class="g-tree-body">${renderExplorerBody(g)}</div>
          <dialog class="gt-reader" aria-labelledby="gt-title"></dialog>
    </div>`
  }

  function matchingProducts(g) {
    const items = brandItems(g)
    const q = state.query.trim()
    if (!q) return items
    const norm = s => s.normalize('NFKC').toLowerCase().replaceAll('mark','').replace(/\s+/g, '')
    // Shared notes (e.g. Z f / fc) can mention a different model in the same family.
    const key = norm(q)
    const exact = items.filter(p=>[p.model,nameOf(p),p.series,seriesName(p.series)].some(s=>norm(s)===key))
    if (exact.length) return exact
    const tokens = q.split(/\s+/).map(norm).filter(Boolean)
    return items.filter(p=>{
      const info = seriesInfoFor(g,p)
      const hay = norm([p.brand, brandName(p.brand), p.model, p.en, nameOf(p), p.series, seriesName(p.series),
        p.format, formatName(p.format), p.mount, p.kind, p.spec, info?.tag, info?.desc, p.highlight, highlightText(p)].filter(Boolean).join(' '))
      return tokens.every(tok => hay.includes(tok))
    })
  }

  function renderFilters(g, sList) {
    const catBtn = (key, label) => `<button class="${state.cat === key ? 'selected' : ''}" data-g-cat="${key}" aria-pressed="${state.cat === key}">${label}</button>`
    const years = [...new Set(brandItems(g).map(productYear).filter(Boolean))].sort((a, b) => b - a)
    const {body,lens} = brandCounts(g)
    const categories = body && lens ? `<div class="g-chip-row">
      ${catBtn('all', esc(t('gFilterAll')))}
      ${catBtn('camera', esc(t('gFilterBody')))}
      ${catBtn('lens', esc(t('gFilterLens')))}
    </div>` : ''
    if (state.view === 'tree') {
      return `${categories}
      ${body && state.cat !== 'lens' ? `<label class="g-check"><input type="checkbox" data-g-hide-retired ${state.hideRetired ? 'checked' : ''}><span>${esc(t('gHideRetired'))}</span></label>` : ''}`
    }
    const seriesOpts = sList
      .filter(s => state.cat === 'all' || (state.cat === 'camera') === s.camera)
      .map(s => `<option value="${esc(s.key)}" ${state.series === s.key ? 'selected' : ''}>${esc(seriesName(s.series))} (${s.items.length})</option>`).join('')
    return `${categories}
      <div class="g-tl-selects">
        <label class="g-select"><select data-g-year aria-label="${esc(t('gTimelineAllYears'))}">
          <option value="all">${esc(t('gTimelineAllYears'))}</option>
          ${years.map(y => `<option value="${y}" ${String(state.year) === String(y) ? 'selected' : ''}>${y}</option>`).join('')}
        </select>${ICONS.down}</label>
        <label class="g-select"><select data-g-tl-series aria-label="${esc(t('gFilterAll'))}">
          <option value="all">${esc(t('allSeries'))}</option>
          ${seriesOpts}
        </select>${ICONS.down}</label>
      </div>
      <label class="g-check"><input type="checkbox" data-g-milestones ${state.showMilestones ? 'checked' : ''}><span>${esc(t('gMilestonesToggle'))}</span></label>`
  }

  function modelMetaLine(p) {
    const parts = [formatName(p.format), p.camera ? kindName(p.kind) : specName(p.spec, false), mountLabel(p.mount, p.fixedLens)]
    if (!p.camera && p.focalLength) parts.push(p.focalLength)
    return parts.filter(Boolean).map(esc).join(' · ')
  }

  function modelDetailCard(g, p) {
    const intro = modelIntroFor(g, p)
    const dateStr = fmtDate(p)
    return `<div class="g-model-detail">
      <div class="g-md-photo">${photo(p)}<span class="g-md-mount">${esc(p.fixedLens ? t('fixedShort') : p.mount)}</span></div>
      <div class="g-md-body">
        <div class="g-md-head">
          <h4>${esc(nameOf(p))}</h4>
          <span class="g-price">${itemPrice(p)}</span>
        </div>
        <div class="g-md-chips">
          ${p.camera ? `<span>${esc(kindName(p.kind))}</span>` : `<span>${esc(specName(p.spec, false))}</span>`}
          <span>${esc(formatName(p.format))}</span>
          <span>${esc(mountLabel(p.mount, p.fixedLens))}</span>
          ${p.weight && p.camera ? `<span>${esc(p.weight + ' g')}</span>` : ''}
          ${p.focalLength ? `<span>${esc(p.focalLength)}</span>` : ''}
          ${p.aperture ? `<span>${esc(p.aperture)}</span>` : ''}
          <span>${esc(dateStr)}</span>
        </div>
        ${getLang() !== 'zh' ? `<p class="g-md-highlight">${esc(highlightText(p))}</p>` : ''}
        <p class="g-md-intro">${esc(intro)}</p>
        <div class="g-md-actions">
          <button class="g-btn g-btn-brand" data-detail="${esc(p.id)}">${esc(t('viewDetail'))} ${ICONS.arrow}</button>
          <button class="g-btn g-btn-ghost" data-g-cmp="${esc(p.id)}">${compareHas(p.id) ? esc(t('cmpRemove')) : esc(t('cmpAdd'))}</button>
        </div>
      </div>
    </div>`
  }

  function treeFor(g) {
    return buildGuideTree(g,matchingProducts(g).filter(p=>
      (state.cat==='all' || (state.cat==='camera')===p.camera) &&
      !(state.hideRetired && p.discontinued)
    ))
  }

  function modelLeaf(p) {
    const date = productYear(p)
    const meta = [!p.camera && p.mount, date, p.discontinued && t('gRetiredBadge')].filter(Boolean).join(' · ')
    return `<li class="gt-branch gt-leaf">
      <button class="gt-node gt-model" id="g-model-${esc(p.id)}" data-g-read="${esc(p.id)}" aria-haspopup="dialog">
        <span class="gt-photo">${picture(p)}</span>
        <span class="gt-label"><strong>${esc(p.model)}</strong><small>${esc(meta)}</small></span>
        ${ICONS.chevron}
      </button>
    </li>`
  }

  function lineNode(line, side=false) {
    const open = state.openSeries.has(line.id)
    const tag = line.specialty ? t(line.specialty) : getLang()==='zh' ? line.info?.tag : ''
    const children = line.variants.map(v=>lineNode(v,true)).join('') + (open ? line.items.map(modelLeaf).join('') : '')
    return `<li class="gt-branch gt-line${side?' gt-side':''}" data-series-key="${esc(line.key)}">
      <button class="gt-node gt-series" aria-expanded="${open}" data-g-series-toggle="${esc(line.id)}">
        <span class="gt-photo">${picture(line.items[0])}</span>
        <span class="gt-label">
          <strong>${esc(seriesName(line.name))}</strong>
          <small>${tag ? esc(tag)+' · ' : ''}<span style="white-space:nowrap">${esc(t('gSeriesModelsUnit',{n:line.items.length}))}</span></small>
        </span>
        <span class="gt-sign" aria-hidden="true"></span>
      </button>
      ${children ? `<ul class="gt-children">${children}</ul>` : ''}
    </li>`
  }

  function formatNode(frame) {
    const open = !state.folded.has(frame.id)
    return `<li class="gt-branch gt-frame">
      <button class="gt-node gt-format" aria-expanded="${open}" data-g-fold="${esc(frame.id)}">
        <span>${esc(formatName(frame.format))}</span>
        <span class="gt-sign" aria-hidden="true"></span>
      </button>
      ${open ? `<ul class="gt-children">${frame.lines.map(s=>lineNode(s)).join('')}</ul>` : ''}
    </li>`
  }

  function systemNode(g,system) {
    const open = !state.folded.has(system.id)
    const mount = system.mount === 'M43' ? 'M4/3' : system.mount
    const label = system.camera ? [system.mount!=='固定' && mount,kindName(system.kind)].filter(Boolean).join(' ') : t('gFilterLens')
    const hasSide = system.formats.some(f=>f.lines.some(s=>s.variants.length))
    const heading = [brandName(g.brand),label].join(' ')
    return `<section class="gt-board" aria-label="${esc(heading)}">
      <div class="gt-branch gt-system">
        <button class="gt-node gt-root" aria-expanded="${open}" data-g-fold="${esc(system.id)}">
          ${system.camera ? ICONS.camera : ICONS.lens}
          <span class="gt-label"><strong>${esc(heading)}</strong><small>${esc(t('gSeriesModelsUnit',{n:system.count}))}</small></span>
          <span class="gt-sign" aria-hidden="true"></span>
        </button>
        ${open ? `<ul class="gt-children">${system.formats.map(formatNode).join('')}</ul>` : ''}
      </div>
      ${open && hasSide ? `<div class="gt-legend">${esc(t('gSideNote'))}</div>` : ''}
    </section>`
  }

  function renderExplorerBody(g) {
    if (state.view === 'timeline') return renderTimeline(g)
    const systems = treeFor(g)
    if (!systems.length) return `<div class="g-empty">${esc(t('gNoGuideMatch'))}<br><button class="g-btn g-btn-ghost" data-g-reset-filter>${esc(t('reset'))}</button></div>`
    return systems.map(system=>systemNode(g,system)).join('')
  }

  // Keep long reads out of the diagram so opening a profile never moves its siblings.
  function readModel(id) {
    const p = find(id)
    const g = guideBySlug(state.slug)
    if (!p || p.brand!==g?.brand) return
    const modal = root.querySelector('.gt-reader')
    if (!modal) return
    const info = seriesInfoFor(g,p)
    modal.innerHTML = `<div class="modalTitle"><h3 id="gt-title">${esc(seriesName(p.series))}</h3>
      <button data-g-close aria-label="${esc(t('close'))}">${ICONS.close}</button></div>
      ${modelDetailCard(g,p)}
      <div class="gt-more">
        ${info ? `<p>${esc(info.desc)}</p>` : ''}
        <button data-g-catalog-series="${esc(seriesKeyOf(p))}">${esc(t('gGoSeriesCatalog'))} ${ICONS.external}</button>
      </div>`
    modal.showModal()
    modal.scrollTop = 0
  }

  function setExpansion(g,expand,match=()=>true) {
    state.folded.clear()
    state.openSeries.clear()
    for (const system of treeFor(g)) {
      for (const frame of system.formats) {
        for (const line of frame.lines.flatMap(l=>[l,...l.variants])) {
          if (expand && match(line)) state.openSeries.add(line.id)
        }
      }
    }
  }

  function renderTimeline(g) {
    const list = matchingProducts(g).filter(p => {
      if (state.cat !== 'all' && ((state.cat === 'camera') !== p.camera)) return false
      if (state.series !== 'all' && seriesKeyOf(p) !== state.series) return false
      if (state.year !== 'all' && String(productYear(p)) !== String(state.year)) return false
      return true
    })
    list.sort((a, b) => productDateKey(b).localeCompare(productDateKey(a)) || nameOf(a).localeCompare(nameOf(b), 'en', { numeric: true }))

    const groups = new Map()
    for (const p of list) {
      const y = productYear(p) || 0
      if (!groups.has(y)) groups.set(y, { items: [] })
      groups.get(y).items.push(p)
    }
    if (state.showMilestones) {
      for (const m of g.milestones) {
        const my = Number((m.date || '').slice(0, 4))
        if (!my) continue
        if (state.year !== 'all' && String(state.year) !== String(my)) continue
        if (state.query.trim()) {
          const hay = (m.title + ' ' + m.text + ' ' + m.date).toLowerCase()
          if (!state.query.trim().split(/\s+/).every(tok => hay.includes(tok.toLowerCase()))) continue
        }
        if (!groups.has(my)) groups.set(my, { items: [] })
        groups.get(my).milestones = groups.get(my).milestones || []
        groups.get(my).milestones.push(m)
      }
    }
    const years = [...groups.keys()].sort((a, b) => b - a)
    if (!years.length) return `<div class="g-empty">${esc(t('gNoGuideMatch'))}<br><button class="g-btn g-btn-ghost" data-g-reset-filter>${esc(t('reset'))}</button></div>`

    return `<div class="g-timeline">${years.map(y => {
      const grp = groups.get(y)
      const entries = [
        ...grp.items.map(p => ({ kind: 'model', key: productDateKey(p), html: timelineModelHtml(g, p) })),
        ...(grp.milestones || []).map(m => ({ kind: 'mile', key: m.date || String(y), html: milestoneHtml(m) }))
      ].sort((a, b) => b.key.localeCompare(a.key))
      return `<section class="g-tl-year"><h3><span>${esc(y || '—')}</span><i></i></h3><div class="g-tl-list">${entries.map(e => e.html).join('')}</div></section>`
    }).join('')}</div>`
  }

  function timelineModelHtml(g, p) {
    const open = state.openModels.has(p.id)
    const sInfo = seriesInfoFor(g, p)
    return `<article class="g-tl-entry model ${open ? 'open' : ''}" id="g-model-${esc(p.id)}" data-model-id="${esc(p.id)}">
      <span class="g-tl-dot"></span>
      <div class="g-tl-card">
        <button class="g-tl-model-btn" data-g-model-toggle="${esc(p.id)}" aria-expanded="${open}">
          <span class="g-tl-date">${esc(fmtDate(p))}</span>
          <span class="g-thumb">${picture(p)}</span>
          <span class="g-tl-m-main">
            <strong>${esc(nameOf(p))}</strong>
            <span class="g-mr-meta">${modelMetaLine(p)}</span>
          </span>
          <span class="g-mr-badges">
            ${sInfo?.tag ? `<span class="g-tag">${esc(sInfo.tag)}</span>` : ''}
            ${isEditorialModel(g, p) ? `<span class="g-badge ed">${esc(t('gEditorBadge'))}</span>` : ''}
            ${p.discontinued ? `<span class="g-badge retired">${esc(t('gRetiredBadge'))}</span>` : ''}
          </span>
          <span class="g-mr-chev">${ICONS.chevron}</span>
        </button>
        ${open ? `<div class="g-tl-detail">${modelDetailCard(g, p)}</div>` : ''}
      </div>
    </article>`
  }

  function milestoneHtml(m) {
    return `<div class="g-tl-entry mile">
      <span class="g-tl-diamond"></span>
      <div class="g-tl-mile-card">
        <div class="g-tl-mile-head"><span class="g-mile-badge">${esc(t('gMilestoneBadge'))}</span><time>${esc(m.date)}</time></div>
        <h4>${esc(m.title)}</h4>
        <p>${esc(m.text)}</p>
      </div>
    </div>`
  }

  function fmtDate(p) {
    const raw = p.announced || p.date || ''
    if (!raw) return String(p.year || t('dateUnknown'))
    const label = getLang() === 'en' ? raw : raw.split('-').slice(0, 2).map((v, i) => Number(v) + t(i ? 'dateM' : 'dateY')).join('')
    return p.announcedBy ? t('notLaterThan', { date: label }) : label
  }

  function refreshExplorerOnly() {
    if (!state.slug) return
    const g = guideBySlug(state.slug)
    const focused = document.activeElement
    const key = focused && Object.keys(focused.dataset).find(k=>k.startsWith('g'))
    const body = root.querySelector('#g-tree-body')
    const filters = root.querySelector('[data-g-filters]')
    if (body) body.innerHTML = renderExplorerBody(g)
    if (filters) filters.innerHTML = renderFilters(g, seriesMeta(g, brandItems(g)))
    root.querySelectorAll('[data-g-view]').forEach(b => {
      const on = b.dataset.gView === state.view
      b.classList.toggle('active', on)
      b.setAttribute('aria-selected', String(on))
    })
    const btns = root.querySelector('.g-exp-btns')
    if (btns) btns.hidden = state.view !== 'tree'
    if (key && !focused.isConnected) {
      const attr = 'data-' + key.replace(/[A-Z]/g, c=>'-'+c.toLowerCase())
      root.querySelector(`[${attr}="${CSS.escape(focused.dataset[key])}"]`)?.focus({preventScroll:true})
    }
  }

  function refreshCompareButtons() {
    root.querySelectorAll('[data-g-cmp]').forEach(btn => {
      const on = compareHas(btn.dataset.gCmp)
      btn.textContent = on ? t('cmpRemove') : t('cmpAdd')
    })
  }

  function scrollToModel(id) {
    const el = root.querySelector(`#g-model-${CSS.escape(id)}`)
    if (!el) return
    el.scrollIntoView({ block: 'center' })
    el.focus({preventScroll:true})
    readModel(id)
  }

  root.addEventListener('click', e => {
    const dialog = e.target.closest('.gt-reader')
    if (dialog) {
      if (e.target===dialog) {
        const r = dialog.getBoundingClientRect()
        if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close()
        return
      }
      if (e.target.closest('[data-g-close],[data-detail],[data-g-catalog-series]')) dialog.close()
    }
    const btn = e.target.closest('button')
    if (!btn || !root.contains(btn)) return
    const d = btn.dataset
    if (d.gStep) {
      state.feature = (state.feature+Number(d.gStep)+features.length)%features.length
      root.querySelector('[data-g-feature]').innerHTML = renderFeature()
      root.querySelector('[data-g-number]').textContent = '0'+(state.feature+1)
      return
    }
    if (d.gFilter) {
      state.filter = d.gFilter
      root.querySelectorAll('[data-g-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
      root.querySelectorAll('.g-entry').forEach(b=>{ b.hidden = state.filter!=='all' && b.dataset.group!==state.filter })
      return
    }
    if (d.gPath) {
      navigate('#guide/'+d.gPath)
      root.querySelector('.g-chapters [aria-current]')?.focus({preventScroll:true})
      return
    }
    if (d.gSlug) { navigate('#guide/' + d.gSlug); return }
    if (d.gHome) { navigate('#guide'); return }
    if (d.gCatalogBrand && state.slug) {
      const g = guideBySlug(state.slug)
      if (g) goCatalog(g.brand, '', g.group === 'body')
      return
    }
    if (d.gView) { state.view = d.gView; refreshExplorerOnly(); return }
    if (d.gCat) {
      state.cat = d.gCat
      if (state.view==='tree') {
        const g = guideBySlug(state.slug)
        if (state.query.trim()) setExpansion(g,true)
        else initTree(g)
      }
      if (state.series !== 'all') state.series = 'all'
      refreshExplorerOnly()
      return
    }
    if (d.gResetFilter !== undefined) {
      state.query = ''
      state.cat = 'all'
      state.year = 'all'
      state.series = 'all'
      state.hideRetired = false
      initTree(guideBySlug(state.slug))
      const inp = root.querySelector('[data-g-search]')
      if (inp) inp.value = ''
      refreshExplorerOnly()
      return
    }
    if (d.gExpandAll !== undefined || d.gCollapseAll !== undefined) {
      setExpansion(guideBySlug(state.slug),d.gExpandAll !== undefined)
      refreshExplorerOnly()
      return
    }
    if (d.gRead) { readModel(d.gRead); return }
    if (d.gFold || d.gSeriesToggle) {
      const key = d.gFold || d.gSeriesToggle
      const set = d.gFold ? state.folded : state.openSeries
      const top = btn.getBoundingClientRect().top
      set.has(key) ? set.delete(key) : set.add(key)
      refreshExplorerOnly()
      const current = root.querySelector(`[data-g-${d.gFold?'fold':'series-toggle'}="${CSS.escape(key)}"]`)
      if (current) window.scrollBy(0,current.getBoundingClientRect().top-top)
      return
    }
    if (d.gModelToggle) {
      state.openModels.has(d.gModelToggle) ? state.openModels.delete(d.gModelToggle) : state.openModels.add(d.gModelToggle)
      refreshExplorerOnly()
      return
    }
    if (d.gLocateSeries) {
      const key = d.gLocateSeries
      const isLens = key.startsWith('lens:')
      state.view = 'tree'
      state.query = ''
      state.cat = isLens ? 'lens' : 'camera'
      state.hideRetired = false
      setExpansion(guideBySlug(state.slug),true,line=>line.key===key)
      state.series = state.year = 'all'
      navigate('#guide/'+state.slug+'/tree')
      const row = root.querySelector(`.gt-line[data-series-key="${CSS.escape(key)}"]`)
      row?.scrollIntoView({block:'start'})
      return
    }
    if (d.gCatalogSeries) {
      const g = guideBySlug(state.slug)
      if (!g) return
      const isLens = d.gCatalogSeries.startsWith('lens:')
      const series = d.gCatalogSeries.replace(/^lens:/, '')
      goCatalog(g.brand, series, !isLens)
      return
    }
    if (d.gCmp) {
      const p = currentProducts.find(x => x.id === d.gCmp)
      if (p) { toggleCompare(p); refreshCompareButtons() }
      return
    }
  })

  root.addEventListener('input', e => {
    if (e.target.matches('[data-g-search]')) {
      state.query = e.target.value
      if (state.query.trim()) {
        const g = guideBySlug(state.slug)
        setExpansion(g,true)
      } else {
        initTree(guideBySlug(state.slug))
      }
      // Only re-render results so search input keeps focus and caret.
      const body = root.querySelector('#g-tree-body')
      if (body && state.slug) body.innerHTML = renderExplorerBody(guideBySlug(state.slug))
    }
  })

  root.addEventListener('change', e => {
    const el = e.target
    if (el.matches('[data-g-switch]')) { navigate('#guide/'+el.value); return }
    if (el.matches('[data-g-hide-retired]')) {
      state.hideRetired = el.checked
      if (state.query.trim()) setExpansion(guideBySlug(state.slug),true)
    }
    else if (el.matches('[data-g-milestones]')) state.showMilestones = el.checked
    else if (el.matches('[data-g-year]')) state.year = el.value
    else if (el.matches('[data-g-tl-series]')) state.series = el.value
    else return
    refreshExplorerOnly()
  })

  return {
    open(hash = '#guide', { keepScroll = false } = {}) {
      const y = window.scrollY
      const clean = (hash || '#guide').replace(/^#/, '')
      const parts = clean.split('/')
      state.hash = hash.startsWith('#') ? hash : '#' + clean
      state.slug = parts[0] === 'guide' ? (parts[1] || null) : null
      const chapter = Object.hasOwn(chapters,parts[2])
      state.chapter = chapter ? parts[2] : 'overview'
      state.tip = Math.max(0,Number(parts[3] || 1)-1)
      state.modelFocus = chapter ? null : parts[2] || null
      if (state.modelFocus && state.slug) {
        const g = guideBySlug(state.slug)
        if (g?.slug) {
          initBrandState(g)
          const p = currentProducts.find(x => x.id === state.modelFocus)
          if (p && p.brand === g.brand) {
            state.chapter = 'tree'
            state.view = 'tree'
            state.cat = 'all'
            state.hideRetired = false
            state.query = ''
            setExpansion(g,true,line=>line.items.includes(p))
          }
        }
      }
      render()
      if (keepScroll) window.scrollTo(0, y)
      else if (!state.modelFocus) window.scrollTo(0,0)
    },
    refresh(products) {
      const prevCount = currentProducts.length
      currentProducts = products || []
      if (root.hidden) return
      if (currentProducts.length === prevCount && prevCount > 0) return
      if (root.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return
      render()
    },
    relabel() {
      if (root.hidden) return
      const y = window.scrollY
      render()
      window.scrollTo(0, y)
    },
    hash: () => state.hash,
    notify
  }
}
