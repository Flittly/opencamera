import { createStudio } from './studio.js'
import { createCompare } from './compare.js'
import { createGuide } from './guide.js'
import { priceTier, tierRanges, kitTiers } from './tiers.js'
import { kitImages } from './kit-card.js'
import { t, applyStatic, setLang, onLangChange, getLang, brandName, seriesName, formatName, kindName, specName, mountLabel as mountText, shopLabel, kitTierName } from './i18n.js'
import { highlightText } from './highlights.js'
const $ = s=>document.querySelector(s)
const $$ = s=>[...document.querySelectorAll(s)]
const paths = {
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  share:'<path d="M12 15V3m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
  heart:'<path d="M20.8 5.4C18 2.5 14.2 3.6 12 6.3 9.8 3.6 6 2.5 3.2 5.4.3 8.5 2 12.7 4 14.7L12 22l8-7.3c2-2 3.7-6.2.8-9.3Z"/>',
  camera:'<path d="M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  cards:'<path d="M6 20 2 7l4-1"/><rect x="8" y="3" width="13" height="18" rx="2"/><path d="m14.5 8 3 4-3 4-3-4z"/>',
  lens:'<rect x="5" y="2" width="14" height="17" rx="2"/><path d="M5 6h14M5 13h14M7 19v2q0 1 1 1h8q1 0 1-1v-2M9 8.5v2M12 8.5v2M15 8.5v2"/>',
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  flip:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M3 10c-4 5 6 7 14 5s6-5 4-6M8 12l3 3-3 3"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  filter:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.4"/><circle cx="15.5" cy="17" r="2.4"/>',
  focus:'<path d="M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4"/><circle cx="12" cy="12" r="4"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  rise:'<path d="M12 21V3M5 10l7-7 7 7"/>',
  fall:'<path d="M12 3v18M5 14l7 7 7-7"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',
  minus:'<path d="M4 12h16"/>',
  arrange:'<rect x="3" y="9" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M9 12h3V6h3m-3 6v6h3"/>',
  undo:'<path d="m9 5-6 6 6 6M3 11h11q7 0 7 8"/>',
  redo:'<path d="m15 5 6 6-6 6m6-6H10q-7 0-7 8"/>',
  unlink:'<path d="m15 7 2-2a4 4 0 0 1 5 5l-4 4m-9 3-2 2a4 4 0 0 1-5-5l4-4M3 3l18 18"/>',
  compare:'<path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M12 2v20"/>'
}
const icon = name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>'
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
applyStatic()
const search = $('.search input'), sort = $('#sort'), dialog = $('#modal'), langSel = $('#lang')
const era=$('#era'), retired=$('#retired'), batch=24
let series='',limit=batch
const eraMatches={
  new:p=>p.isNew,
  recent:p=>p.year>=2021,
  history:p=>p.year && p.year<=2020,
  early:p=>p.year && p.year<=2015
}
function resetFilters(){
  filters={}
  mount=series=era.value=''
  retired.checked=false
}
let products=[],page='home',camera=true,brand='',mount='',filters={},timer,collector=null,newWindow=null
let saved = new Set(JSON.parse(localStorage.getItem('oc:saved')||'[]'))
const flipped = new Set()
let studio, compare, guide, modalState = null
const mountLabel = p=>mountText(p.mount, p.fixedLens)
const corner = p=>`<span class="mount" title="${mountLabel(p)}" aria-label="${mountLabel(p)}">${p.fixedLens?t('fixedShort'):p.mount}</span>`
const price = n=> n ? '¥'+(n/100).toLocaleString('zh-CN',{maximumFractionDigits:2}) : t('noQuote')
const usedTag=()=>'<span class="used-tag" title="'+t('usedTitle')+'">'+t('usedTag')+'</span>'
function itemPrice(p) {
  if(!p.used)return price(p.price)
  return `<span class="used-price">≈${price(p.used.cents)}${usedTag()}</span>`
}
function usedDetails(p) {
  const u=p.used
  if(!u)return ''
  const checked=new Date(u.at+28800000).toISOString().slice(0,10)
  if(u.source==='zhuanzhuan'||u.source==='xianyu'){
    const zz=u.source==='zhuanzhuan'
    const info=u.kind==='range'
      ? t('uRange',{low:price(u.low),high:price(u.high)})
      : t('uMedian',{n:u.samples})
    const url=zz?'https://www.zhuanzhuan.com/':'https://www.goofish.com/search?q='+encodeURIComponent(p.brand+' '+p.model+' 单机身')
    const srcName=getLang()==='zh'?(zz?'转转':'闲鱼'):(zz?'Zhuanzhuan':'Xianyu')
    return `<section class="used-details" aria-label="${t('usedTitle')}">
      <div><strong>${itemPrice(p)}</strong><a href="${url}" target="_blank" rel="noopener noreferrer">${srcName} ↗</a></div>
      <p>${info}</p><small>${t('uDomestic',{date:checked})}</small>
    </section>`
  }
  const jp=u.source==='kakaku'
  const url=jp?'https://kakaku.com/item/'+p.reference+'/used/':'https://kamerastore.com/en-fi/products/'+u.slug
  const info=jp
    ? t('uJpMin',{yen:u.yen.toLocaleString('zh-CN')})
    : t('uSalesMedian',{n:u.sales,eur:u.eur.toLocaleString('zh-CN',{maximumFractionDigits:2})})
  return `<section class="used-details" aria-label="${t('usedTitle')}">
    <div><strong>${itemPrice(p)}</strong><a href="${url}" target="_blank" rel="noopener noreferrer">${jp?'価格.com':'Kamerastore'} ↗</a></div>
    <p>${info}${jp?'':t('uLatestSale',{date:u.latest})}</p>
    <small>${t('uOverseasPre',{date:checked})}<a href="https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml" target="_blank" rel="noopener noreferrer">${t('ecbRate',{date:u.rateDate})}</a></small>
  </section>`
}
const find = id=>products.find(p=>p.id===id)
const nameOf = p=>p.en+' '+p.model
const cardName = p=>p.camera?nameOf(p):nameOf(p).replace(/\d+-\d+mm|F[\d.]+-[\d.]+/g,'<span class="optical-range">$&</span>')
const dateLabel = date=>getLang()==='en'?date:date.split('-').map((v,i)=>Number(v)+[t('dateY'),t('dateM'),t('dateD')][i]).join('')
const scene = p=>`style="--scene:url('/assets/series/${p.scene}.webp')"`
const tierMark = tier=>tier?`<span class="tier-mark" data-tier="${tier}" role="img" aria-label="${t('tierAria',{tier})}"><b>${tier}</b></span>`:''
const photo = p=>'<img loading="lazy" decoding="async" src="/assets/'+(p.noPhoto?'logo.svg':p.id+'.jpg')+'" alt="'+nameOf(p)+'">'
const newBadge = p=>p.isNew?'<span class="new-badge" title="'+p.announced+' · '+t('eraNew')+'">New</span>':''
const specs = p=>[...(!p.camera?[brandName(p.brand)]:[]),formatName(p.format),specName(p.spec,p.camera),mountLabel(p)].join('<span>·</span>')
const shops = {get tb(){return shopLabel('tb')},get jd(){return shopLabel('jd')}}
const normal = text=>text.normalize('NFKC').toLowerCase().replaceAll('α','a').replace(/mark|[\s.\-]/g,'')
function match(p,q) {
  const text=normal([p.brand,brandName(p.brand),nameOf(p),p.series,p.mount,p.id,p.format,p.spec,p.year,p.kind,p.en==='RICOH'?'宾得':''].join(' '))
  return q.trim().split(/\s+/).every(token=>text.includes(normal(token)))
}
function notify(text) {
  $('#toast').textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>$('#toast').textContent='',2100)
}
async function request(url) {
  const res=await fetch(url)
  if (!res.ok) throw Error()
  return res.json()
}
function updateCollectorStatus() {
  if(!collector)return
  if(collector.mode==='snapshot'&&collector.snapshotDate){
    $('#status').textContent=t('statusSnapshot',{date:collector.snapshotDate})
    $('#status').title=t('statusSnapshotTip',{date:collector.snapshotDate})
    $('#status').classList.toggle('live',false)
    $('#status').classList.toggle('snapshot',true)
    return
  }
  const fresh=products.some(p=>p.price)
  const src=Object.values(collector.sources??{})
  const active=src.some(s=>s.mapped&&s.configured)
  const status=fresh?t('statusLive'):active?t('statusWaiting')
    :src.some(s=>s.mapped)?t('statusNoKey'):src.some(s=>s.configured)?t('statusNoId'):t('statusOff')
  $('#status').textContent=status
  $('#status').title=Object.entries(collector.sources??{}).map(([s,v])=>{
    const name=shopLabel(s)
    if(!v.mapped&&!v.configured)return t('srcTipNone',{s:name})
    if(!v.mapped)return t('srcTipNoId',{s:name})
    if(!v.configured)return t('srcTipNoKey',{s:name,n:v.mapped})
    return v.lastAt?t('srcTipOk',{s:name,n:v.mapped,at:chinaDate(v.lastAt)}):t('srcTipNever',{s:name,n:v.mapped})
  }).join(getLang()==='zh'||getLang()==='ja'?'；':'; ')
  $('#status').classList.toggle('live',fresh)
  $('#status').classList.toggle('snapshot',false)
}
async function load() {
  try {
    const data=await request('/api/products')
    products=data.products.map(p=>({...p,tier:priceTier(p),displayPrice:p.price??p.used?.cents??null}))
    collector=data.collector
    newWindow=data.newWindow
    era.title=t('eraTitle',{start:newWindow.start,today:newWindow.today})
    updateCollectorStatus()
    if(!studio){
      studio=createStudio({root:$('#studio'),icon,price,shop,nameOf,find,studioCard,showKit,detail,notify,match,search})
    }
    if(!compare){
      compare=createCompare({
        root:$('#compare'),icon,price,itemPrice,shop,nameOf,cardName,corner,photo,
        tierMark,newBadge,spark,chinaDate,dateLabel,find,detail,openStudio,notify,match,search,
        onChange:updateCompareBadge
      })
    }
    if(!guide){
      guide=createGuide({
        root:$('#guide'),nameOf,price,itemPrice,photo,find,detail,notify,
        toggleCompare:p=>compare?.toggle(p),compareHas:id=>!!compare?.has(id),
        goCatalog:openCatalogFromGuide,navigate:openGuide
      })
    }
    studio.refresh(products)
    compare.refresh(products)
    guide.refresh(products)
    if(location.hash==='#studio'&&page!=='studio')return openStudio()
    if(location.hash==='#compare'&&page!=='compare')return openCompare()
    if((location.hash==='#guide'||location.hash.startsWith('#guide/'))&&(page!=='guide'||guide.hash()!==location.hash))return openGuide(location.hash)
    render()
  } catch {
    $('#status').textContent=t('loadFailed')
    $('#grid').innerHTML='<div class="empty"><button data-action="retry">'+t('retry')+'</button></div>'
  }
}
function favorite(p) {
  const on=saved.has(p.id)
  const label=t(on?'favRemove':'favAdd')
  return `<button class="love ${on?'on':''}" data-save="${p.id}" aria-label="${label} ${nameOf(p)}" title="${label}" aria-pressed="${on}">${icon('heart')}</button>`
}
function compareButton(p) {
  const on=!!compare?.has(p.id)
  return `<button class="compare-btn ${on?'on':''}" data-compare="${p.id}" title="${t(on?'cmpRemoveTip':'cmpAddedTip')}" aria-label="${t(on?'cmpRemove':'cmpAdd')} ${nameOf(p)}" aria-pressed="${on}">${icon('compare')}</button>`
}
function updateCompareBadge(info) {
  const el=$('nav [data-action="compare"] .nav-count')
  if(!el)return
  el.textContent=info.total
  el.hidden=!info.total
}
function spark(arr) {
  const values=arr.filter(Boolean)
  if (values.length<2) return ''
  const min=Math.min(...values),range=Math.max(...values)-min
  const line=arr.map((v,i)=>v?(arr[i-1]?'L':'M')+(i*3)+','+(range?26-22*(v-min)/range:14):'').join('')
  return `<svg class="spark" viewBox="0 0 87 30" aria-label="${t('sparkAria')}"><path d="${line}"/></svg>`
}
function profileFacts(p,detail=false) {
  const link=(href,text)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`
  const date=p.announced?`<time datetime="${p.announced}">${dateLabel(p.announced)}</time>`:t('dateUnknown')
  const source=p.releaseUrl || p.announcement
  const release=p.announcedBy?t('notLaterThan',{date}):date
  const facts=[
    [t('fSeries'),brandName(p.brand)+' · '+seriesName(p.series)],
    [t('fAnnounced'),detail&&source?link(source,release):release]
  ]
  if(!p.camera)facts.push([t('fFocal'),p.focalLength],[t('fAperture'),p.aperture])
  if(detail&&p.camera)facts.push(
    !p.announcement&&p.date&&[t('fJapanDate'),link('https://kakaku.com/item/'+p.reference+'/spec/',dateLabel(p.date))],
    [t('fKind'),kindName(p.kind)],
    p.lens&&[t('fBuiltLens'),p.lens],
    p.weight&&[t('fWeight'),p.weight+' g'],
    p.size&&[t('fSize'),p.size.replaceAll('x',' × ')+' mm'],
    p.discontinued&&[t('fStatus'),link(p.discontinued,t('discontinuedLabel'))]
  )
  facts.push([t('fHighlight'),highlightText(p)])
  return facts.filter(Boolean).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')
}
function profile(p,profileId='') {
  return `<div class="profile-heading">${tierMark(p.tier)}<h3>${cardName(p)}</h3></div>
    <dl class="profile-facts" ${profileId?`id="${profileId}"`:''}>
      ${profileFacts(p)}
    </dl>`
}
function flipButton(p,profileId='') {
  const back=!!profileId
  const label=t(back?'flipBack':'flipFront')
  return `<button class="flip" data-flip="${p.id}" title="${t(back?'flipBackTitle':'flipFrontTitle')}"
    aria-label="${t('flipAria',{label,name:nameOf(p),side:t(back?'frontWord':'introWord')})}" ${back?`aria-describedby="${profileId}"`:''}>${icon('flip')}<span>${label}</span></button>`
}
function flipCard(button) {
  const article=button.closest('article')
  const id=article.querySelector('.profile-facts').id
  const back=article.classList.toggle('flipped')
  if(back)flipped.add(id)
  else flipped.delete(id)
  // Keep keyboard focus on the same card and only expose the readable face.
  for(const face of article.querySelectorAll('.card-face')){
    face.inert=face.classList.contains('card-back')!==back
    if(!face.inert)face.querySelector('[data-flip]').focus({preventScroll:true})
  }
}
// A model can appear in the catalog, inventory and canvas at the same time.
function productCard(p,scope,front,extra='') {
  const id=`profile-${scope}-${p.id}`
  const back=flipped.has(id)
  const inspect=scope==='piece'?'data-inspect':'data-detail'
  return `<article data-mount="${p.mount}" data-tier="${p.tier||''}" ${scene(p)} class="${scope} ${extra} ${p.camera?'body-card':'lens-card'}${back?' flipped':''}">
    <div class="card-shell">
      <div class="card-face card-front" ${back?'inert':''}>${front}</div>
      <div class="card-face card-back" ${back?'':'inert'}>
        ${profile(p,id)}
        <div class="profile-actions">${flipButton(p,id)}<button ${inspect}="${p.id}">${t('viewDetail')} ${icon('arrow')}</button></div>
      </div>
    </div>
  </article>`
}
function cardPhoto(p) {
  const brand=!p.camera?`<span class="card-brand">${brandName(p.brand)}</span>`:''
  const series=p.camera||p.series!==p.mount?`<span class="series-name">${seriesName(p.series)}</span>`:''
  return `<div class="photo">${photo(p)}<span class="series-label">${corner(p)}${brand}${series}</span>${tierMark(p.tier)}${newBadge(p)}</div>`
}
function cardSpecs(p) {
  return `<div class="specs">${formatName(p.format)}<span>·</span>${specName(p.spec,p.camera)}${p.year?'<span>·</span>'+p.year:''}</div>`
}
function studioCard(p,scope) {
  if(scope==='stock')return productCard(p,scope,`
    <button class="inspect" data-detail="${p.id}" title="${t('inspectTip')}">
      <span class="photo">${photo(p)}${corner(p)}${tierMark(p.tier)}${newBadge(p)}</span>
      <span>${nameOf(p)}<small>${p.camera?(p.year?p.year+' · ':''):brandName(p.brand)+' · '}${itemPrice(p)}</small></span>
    </button>${flipButton(p)}`)
  return productCard(p,scope,`
    ${cardPhoto(p)}
    <h3><button class="card" data-inspect="${p.id}" aria-label="${t('viewItemAria',{name:nameOf(p)})}">${cardName(p)}</button></h3>
    ${cardSpecs(p)}
    <div class="piece-price"><strong>${itemPrice(p)}</strong>${flipButton(p)}</div>`)
}
function card(p,i) {
  const delta = p.change
  const dir=delta<0?'fall':delta>0?'rise':'flat'
  const rate=delta==null?'':`<span class="delta" title="${t('deltaTitle')}">${delta?icon(dir):''}${Math.abs(delta).toFixed(1)}%</span>`
  const trend=page==='rank'?`<b class="badge">${i+1}</b>`:p.used?'':spark(p.trend)
  return productCard(p,'catalog-card',`
    ${cardPhoto(p)}
    <div class="info">
      <h3><button data-detail="${p.id}" class="card" aria-label="${t('viewItemAria',{name:nameOf(p)})}">${cardName(p)}</button></h3>
      ${flipButton(p)}
      ${cardSpecs(p)}
      <div class="quote">${p.displayPrice?'<strong>'+itemPrice(p)+'</strong>':'<span class="unpriced">'+t('noQuote')+'</span>'}${rate}${trend}</div>
    </div>
    ${favorite(p)}${compareButton(p)}`,dir)
}
function openStudio(p) {
  if(dialog.open)dialog.close()
  if(page!=='studio') {
    if(location.hash!=='#studio')window.history.pushState(null,'','#studio')
    page='studio'
    search.value=''
    render()
    studio.enter()
  }
  if(p)studio.add(p)
}
function openCompare(p) {
  if(dialog.open)dialog.close()
  if(page!=='compare') {
    if(location.hash!=='#compare')window.history.pushState(null,'','#compare')
    page='compare'
    search.value=''
    render()
  }
  compare.enter(p)
  window.scrollTo(0,0)
}
function openGuide(hash='#guide') {
  if(!guide)return
  if(dialog.open)dialog.close()
  const target=hash||'#guide'
  if(location.hash!==target)window.history.pushState(null,'',target)
  page='guide'
  search.value=''
  render()
  guide.open(target)
  if(target.split('/').filter(Boolean).length<2)window.scrollTo(0,0)
}
function openCatalogFromGuide(brandZh,seriesNameStr,isCamera) {
  if(dialog.open)dialog.close()
  page='home'
  camera=!!isCamera
  search.value=''
  resetFilters()
  brand=brandZh||''
  series=seriesNameStr||''
  sort.value='default'
  limit=batch
  if(location.hash)window.history.pushState(null,'',location.pathname+location.search)
  render()
  window.scrollTo(0,0)
}
const syncFromHash=()=>{
  if(!studio||!guide)return
  if(location.hash==='#studio')openStudio()
  else if(location.hash==='#compare')openCompare()
  else if(location.hash==='#guide'||location.hash.startsWith('#guide/')){
    if(page!=='guide'||guide.hash()!==location.hash)openGuide(location.hash)
  } else if(page!=='home'||location.hash) {
    if(dialog.open)dialog.close()
    page='home';search.value='';render()
  }
}
window.addEventListener('popstate',syncFromHash)
window.addEventListener('hashchange',syncFromHash)
function filterChipLabel(k,v) {
  if(k==='max')return '≤ '+price(v)
  if(k==='tier')return t('tierChip',{t:v})
  if(k==='format')return formatName(v)
  if(k==='kind')return kindName(v)
  if(k==='spec')return specName(v,false)
  if(k==='mount')return v==='固定'?t('fixedLens'):v
  return v
}
function render() {
  const editing=page==='studio'
  const comparing=page==='compare'
  const guiding=page==='guide'
  $('main').hidden=editing||comparing||guiding
  $('#studio').hidden=!editing
  $('#compare').hidden=!comparing
  $('#guide').hidden=!guiding
  document.body.classList.toggle('editing',editing)
  $('nav [data-action="kit"]').classList.toggle('active',editing)
  $('nav [data-action="compare"]').classList.toggle('active',comparing)
  $$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page))
  if(editing||comparing||guiding)return
  const home=page==='home'
  $('.hero').hidden=!home || !!search.value
  $('#pageTitle').hidden=home
  $('#pageTitle').innerHTML=page==='rank'?t('rankTitle'):t('savedTitle')
  $$('[data-type]').forEach(b=>b.classList.toggle('active',b.dataset.type===(camera?'camera':'lens')))
  const pool=products.filter(p=>(page!=='saved'||saved.has(p.id))&&(page!=='rank'||p.change<0)&&match(p,search.value))
  const typed=pool.filter(p=>p.camera===camera)
  const typedBrands=[...new Set(typed.map(p=>p.brand))]
  if(brand&&!typedBrands.includes(brand)) brand=''
  const typedMounts=[...new Set(typed.map(p=>p.mount))]
  if(camera||(mount&&!typedMounts.includes(mount))) mount=''
  if(brand&&mount&&!typed.some(p=>p.brand===brand&&p.mount===mount)) mount=''
  const brands=[...new Set(typed.filter(p=>!mount||p.mount===mount).map(p=>p.brand))]
  const mounts=camera?[]:[...new Set(typed.filter(p=>!brand||p.brand===brand).map(p=>p.mount))]
  const showMounts=!camera&&mounts.length>0
  $('#brands').innerHTML=(showMounts?`<span class="filter-label">${t('brandLabel')}</span>`:'')
    +['',...brands].map(b=>`<button data-brand="${b}" aria-pressed="${b===brand}" class="${b===brand?'selected':''}">${b ? brandName(b) : t('allBrands')}</button>`).join('')
  $('#mounts').innerHTML=showMounts?`<span class="filter-label">${t('mountLabel')}</span>`
    +['',...mounts].map(m=>`<button data-lens-mount="${m}" data-mount="${m}" aria-pressed="${m===mount}" class="${m===mount?'selected':''}">${m || t('allMounts')}</button>`).join(''):''
  const family=typed.filter(p=>(!brand||brand===p.brand)&&(!mount||mount===p.mount))
  const eligible=family.filter(p=>!camera||((!era.value||eraMatches[era.value](p))&&(!retired.checked||p.discontinued)))
  const groups=Map.groupBy(family,p=>p.series)
  const counts=Map.groupBy(eligible,p=>p.series)
  const seriesList=[...groups.keys()]
  if(camera) seriesList.sort((a,b)=>(groups.get(a)[0].seriesOrder??1e9)-(groups.get(b)[0].seriesOrder??1e9)
    || a.localeCompare(b,'zh-CN',{numeric:true}))
  if(!brand||!groups.has(series))series=''
  $('#series').innerHTML=brand?['',...seriesList].map(s=>
    `<button data-series="${s}" aria-pressed="${s===series}">${s ? seriesName(s) : t('allSeries')}<small>${s?counts.get(s)?.length??0:eligible.length}</small></button>`).join(''):''
  $('#criteria').innerHTML=Object.entries(filters).map(([k,v])=>`<button data-remove="${k}">${filterChipLabel(k,v)}${icon('close')}</button>`).join('')
  $('#filters').classList.toggle('filtered',!!Object.keys(filters).length)
  sort.parentElement.hidden=page==='rank'
  $('#archive').hidden=!camera
  for(const value of ['newest','oldest']){
    const opt=sort.querySelector('[value="'+value+'"]')
    opt.hidden=opt.disabled=!camera
    if(!camera&&sort.value===value)sort.value='default'
  }
  const list=eligible.filter(p=>(!series||series===p.series)
    && Object.entries(filters).every(([k,v])=>k==='max'?p.displayPrice&&p.displayPrice<=v:p[k]===v))
  const order=page==='rank'?'drop':sort.value
  if(order==='newest'||order==='oldest'||(order==='default'&&camera&&brand)){
    list.sort((a,b)=>!a.date?Number(!!b.date):!b.date?-1:a.date.localeCompare(b.date)*(order==='oldest'?1:-1))
  }else if(order!=='default') {
    const key=order==='drop'?'change':'displayPrice'
    list.sort((a,b)=>a[key]==null?(b[key]==null?0:1):b[key]==null?-1:(a[key]-b[key])*(order==='costly'?-1:1))
  }else if(!brand){
    // Give each brand a spot before repeating one in the default view.
    const featured=new Set([...Map.groupBy(list,p=>p.brand).values()].map(group=>group[0]))
    list.sort((a,b)=>Number(b.isNew)-Number(a.isNew) ||
      (a.isNew?b.announced.localeCompare(a.announced):Number(featured.has(b))-Number(featured.has(a))))
  }
  $('#resultCount').textContent=t('resultCount',{n:list.length,kind:t(camera?'kindCamera':'kindLens')})
  $('#more').hidden=list.length<=limit
  $('#more').textContent=t('moreCount',{shown:Math.min(limit,list.length),total:list.length})
  const other=pool.some(p=>p.camera!==camera)
  const empty=page==='saved'&&!saved.size?t('emptySaved'):t('emptyMatch')
  $('#grid').innerHTML=list.slice(0,limit).map(card).join('')||`<div class="empty">${empty}
    ${other?'<button data-type="'+(camera?'lens':'camera')+'">'+t('viewOtherType',{kind:t(camera?'lensTab':'cameraTab')})+'</button>':''}
    <button data-page="home">'+t('browseAll')+'</button></div>`
}
function show(title,content,style='',from,p) {
  const wasOpen=dialog.open,scrollTop=dialog.scrollTop
  dialog.getAnimations().forEach(a=>a.cancel())
  dialog.className=style
  dialog.dataset.tier=p?.tier||''
  const face=`<div class="modalTitle"><h2 id="title">${title}</h2>${tierMark(p?.tier)}<button aria-label="${t('close')}" data-action="close">${icon('close')}</button></div>`+content
  const reverse=p?`<div class="back camera-profile" ${scene(p)} aria-hidden="true">${profile(p)}</div>`:
    '<div class="back" aria-hidden="true"><img src="/assets/logo.svg?v=2" alt="">OpenCamera</div>'
  dialog.innerHTML=style==='detail'?`<div class="front">${face}</div>${reverse}`:face
  if(!wasOpen) dialog.showModal()
  dialog.scrollTop=wasOpen?scrollTop:0
  if(style==='detail'&&!wasOpen&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const r=from?.getBoundingClientRect()
    const dx=r?r.x+r.width/2-innerWidth/2:0
    const dy=r?r.y+r.height/2-innerHeight/2:0
    const frame=(t,s,y,z)=>({transform:`perspective(1600px) translate(${dx*t}px,${dy*t}px) scale(${s}) rotateZ(${z}deg) rotateY(${y}deg)`})
    dialog.animate([
      frame(1,.34,0,-7),
      {...frame(.20,.72,360,4),offset:.39},
      {...frame(0,.96,650,-1),offset:.78,easing:'ease-out'},
      frame(0,1,720,0)
    ],{duration:640})
  }
}
dialog.addEventListener('close',()=>{modalState=null})
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
})
async function showKit(kit) {
  modalState={type:'kit',kit}
  const {body,lens,tier,rows,best}=kit
  const names=nameOf(body)+t('kitNameJoin')+nameOf(lens)
  const summary=[kitTierName(tier?.name),names,price(best?.total)].join(t('kitAltSep'))
  const labels=kitTiers.map((kt,i)=>{
    const amount=i?kt.min:kitTiers[1].min
    return `<span class="${kt===tier?'chosen':''}">${kitTierName(kt.name)}<small>${i?'':t('kitBelow')}${price(amount)}${i?t('kitFrom'):''}</small></span>`
  })
  show(t('kitModalTitle'),`
    <button class="kit-art" disabled aria-label="${t('kitFlipAria')}">
      <span><img id="kit-cover" alt=""><img id="kit-details" alt=""></span>
    </button>
    <div class="kit-levels">${labels.join('')}</div>
    <p role="status">${t('kitGenerating')}</p>
    <div class="kit-actions">
      <button class="turn-kit" disabled>${icon('flip')}<span>${t('flipFront')}</span></button>
      <button class="share-kit" hidden>${icon('share')}${t('share')}</button>
      <a class="save-kit" aria-disabled="true">${icon('download')}${t('saveImage')}</a>
    </div>`,'kit-preview')
  const art=dialog.querySelector('.kit-art')
  const status=dialog.querySelector('[role=status]')
  const save=dialog.querySelector('.save-kit')
  const turn=dialog.querySelector('.turn-kit')
  const share=dialog.querySelector('.share-kit')
  const sides=[t('kitFrontSide'),t('kitBackSide')]
  let blobs
  try {
    blobs=await kitImages(kit,{price,nameOf,shops})
  } catch {
    status.textContent=t('kitGenFail')
    return
  }
  if(!art.isConnected||!dialog.open||modalState?.kit!==kit)return
  const images=[...art.querySelectorAll('img')]
  const urls=blobs.map(blob=>URL.createObjectURL(blob))
  dialog.addEventListener('close',()=>urls.forEach(url=>URL.revokeObjectURL(url)),{once:true})
  images.forEach((img,i)=>img.src=urls[i])
  images[0].alt=summary
  images[1].alt=[summary,formatName(body.format),specName(body.spec,true),highlightText(body),lens.focalLength,lens.aperture,highlightText(lens),
    ...rows.map(r=>shops[r.source]+' '+t('kcTotalCol')+' '+price(r.total))].join(t('kitAltSep'))
  let file
  function face(i) {
    const back=i===1
    art.classList.toggle('turned',back)
    art.setAttribute('aria-label',t(back?'kitBackAria':'kitFlipAria'))
    art.setAttribute('aria-describedby',images[i].id)
    images.forEach((img,j)=>img.setAttribute('aria-hidden',i!==j))
    turn.querySelector('span').textContent=t(back?'flipBack':'flipFront')
    status.textContent=(best?t('kitByShopMin'):t('kitNoGrade'))+t('kitSaveTip',{side:sides[i]})
    save.href=urls[i]
    save.download=`OpenCamera-${body.id}-${lens.id}-${back?'back':'front'}.png`
    save.removeAttribute('aria-disabled')
    file=new File([blobs[i]],save.download,{type:'image/png'})
    share.hidden=!navigator.share||!navigator.canShare?.({files:[file]})
  }
  art.disabled=turn.disabled=false
  art.onclick=turn.onclick=()=>face(art.classList.contains('turned')?0:1)
  share.onclick=async()=>{
    try {
      await navigator.share({title:names,files:[file]})
    } catch(e) {
      if(e.name!=='AbortError')status.textContent=t('kitShareFail')
    }
  }
  face(0)
}
function tierRange({min,max}) {
  if(!min)return t('tierRangeBelow',{max:price(max)})
  if(!max)return t('tierRangeFrom',{min:price(min)})
  return t('tierRangeTo',{min:price(min),max:price(max)})
}
function tierGuide() {
  modalState={type:'tiers'}
  const from=range=>range.min?t('tierRangeFrom',{min:price(range.min)}):tierRange(range)
  const lenses=tierRanges(false)
  const rows=tierRanges(true).map((body,i)=>`<button data-pick-tier="${body.tier}" aria-pressed="${filters.tier===body.tier}"
    aria-label="${t('tierMarkAria',{tier:body.tier,body:tierRange(body),lens:tierRange(lenses[i])})}">
    ${tierMark(body.tier)}<span>${from(body)}</span><span>${from(lenses[i])}</span>
    ${icon(filters.tier===body.tier?'check':'arrow')}</button>`).join('')
  show(t('tierGuideTitle'),`<p>${t('tierGuideIntro')}</p>
    <div class="tier-list ${camera?'for-camera':'for-lens'}">
      <div><span>${t('tierColLevel')}</span><span>${t('tierColBody')}</span><span>${t('tierColLens')}</span></div>${rows}
    </div>
    <small>${t('tierGuideFoot',{kind:t(camera?'cameraTab':'lensTab')})}</small>`,'small tier-guide')
}
function filterModal() {
  modalState={type:'filter'}
  const base=products.filter(p=>p.camera===camera&&(!brand||p.brand===brand)&&(!series||p.series===series))
  const list=camera?base:base.filter(p=>!mount||p.mount===mount)
  const choices=(label,key,source=list,current=filters[key],fmt=v=>v)=>`<label>${label}<select name="${key}"><option value="">${t('unlimited')}</option>
    ${[...new Set(source.map(p=>p[key]))].map(v=>`<option value="${v}" ${current===v?'selected':''}>${fmt(v)}</option>`).join('')}</select></label>`
  show(t('filterTitle'),`<form id="filterForm">
    ${choices(t('fmtLabel'),'format',list,filters.format,formatName)}
    ${choices(t('mountLabel'),'mount',base,camera?filters.mount:mount,m=>m==='固定'?t('fixedLens'):m)}
    ${camera?choices(t('kindLabel'),'kind',list,filters.kind,kindName):choices(t('lensTypeLabel'),'spec',list,filters.spec,v=>specName(v,false))}
    <label>${t('tierFilterLabel')}<select name="tier"><option value="">${t('unlimited')}</option>
      ${tierRanges(camera).map(range=>`<option value="${range.tier}" ${filters.tier===range.tier?'selected':''}>${range.tier} · ${tierRange(range)}</option>`).join('')}
    </select></label>
    <label>${t('maxPriceLabel')}<input type="number" min="1" max="9999999" name="max" placeholder="${t('unlimited')}" value="${filters.max/100||''}"></label>
    <div class="actions"><button type="button" data-action="reset">${t('reset')}</button><button class="primary">${t('applyFilter')}</button></div>
  </form>`,'small')
  $('#filterForm').onsubmit=e=>{
    e.preventDefault()
    filters=Object.fromEntries([...new FormData(e.target)].filter(([,v])=>v))
    if(!camera){
      mount=filters.mount||''
      delete filters.mount
    }
    if(filters.max) filters.max *= 100
    dialog.close()
    limit=batch
    render()
  }
}
function shop(s) {
  return `<span class="shop ${s}">${shops[s]}</span>`
}
const chinaDate = at=>new Date(at+28800000).toISOString().slice(5,16).replace('T',' ')
function chart(offers,days,now) {
  const values=Object.values(offers).flatMap(o=>o.points.map(v=>v[1]))
  if(!values.length) return '<div class="empty">'+t('chartEmpty')+'</div>'
  const start=Math.floor((now+28800000)/86400000)*86400000-28800000-(days-1)*86400000
  const min=Math.min(...values),max=Math.max(...values),range=max-min||100
  const x=t=>70+(t-start)/(now-start||1)*485
  const y=v=>max===min?89:155-132*(v-min)/range
  const axes=[max,(max+min)/2,min].map((v,i)=>i===1||min!==max?`<path d="M70 ${23+i*66}H555"/><text x="0" y="${28+i*66}">${price(Math.round(v))}</text>`:'').join('')
  const dates=[0,.5,1].map((u,i)=>`<text x="${70+u*485}" text-anchor="${['start','middle','end'][i]}" y="182">${chinaDate(start+u*(now-start)).slice(0,5)}</text>`).join('')
  const lines=Object.entries(offers).map(([s,o])=>{
    const pts=o.points
    const path=pts.map(([at,v],i)=>(!i||at-pts[i-1][0]>86400000*1.5?'M':'L')+x(at)+','+y(v)).join('')
    return `<g class="${s}"><path d="${path}"/>${pts.map(([at,v],i)=>i===pts.length-1||pts.length<=30?`<circle cx="${x(at)}" cy="${y(v)}" r="3"/>`:'').join('')}</g>`
  }).join('')
  return `<div class="plot"><svg viewBox="0 0 565 192">${axes+dates+lines}</svg><output hidden></output></div>
    <div class="stats">${t('chartLow')}<b>${price(min)}</b>${t('chartHigh')}<b>${price(max)}</b></div>`
}
async function history(p,days) {
  const area=$('#chart')
  area.innerHTML=t('loading')
  $$('.period button').forEach(b=>b.classList.toggle('selected',Number(b.dataset.days)===days))
  area.dataset.days=days
  try {
    const {offers,now}=await request('/api/history?id='+p.id+'&days='+days)
    if(area.dataset.days!=days||!area.isConnected)return
    area.innerHTML=chart(offers,days,now)
    const plot=$('.plot')
    if(!plot)return
    const start=Math.floor((now+28800000)/86400000)*86400000-28800000-(days-1)*86400000
    const tip=$('output')
    plot.onpointermove=plot.onpointerdown=e=>{
      const ratio=(e.clientX-plot.getBoundingClientRect().left)/plot.clientWidth
      const at=start+(ratio*565-70)/485*(now-start)
      tip.innerHTML=Object.entries(offers).map(([s,o])=>{
        const [t0,v]=o.points.reduce((a,b)=>Math.abs(a[0]-at)<Math.abs(b[0]-at)?a:b)
        return shopLabel(s)+' '+chinaDate(t0)+' '+price(v)
      }).join('<br>')
      tip.hidden=false
      tip.style.left=Math.max(0,Math.min(plot.clientWidth-tip.offsetWidth,ratio*plot.clientWidth-80))+'px'
    }
    plot.onpointerleave=()=>tip.hidden=true
  } catch { if(area.isConnected)area.textContent=t('historyFail') }
}
function detail(p,from) {
  modalState={type:'detail',p,from}
  const days=Number(dialog.querySelector('.period button.selected')?.dataset.days)||30
  const rows=Object.keys(shops).map(s=>{
    const o=p.offers[s]
    const target=(s==='jd'?'https://search.jd.com/Search?keyword=':'https://s.taobao.com/search?q=')+encodeURIComponent(nameOf(p)+(p.camera?(p.fixedLens?' 相机':' 单机身'):' 镜头'))
    return `<div class="offer">${shop(s)}<strong>${price(o?.cents)}</strong>
      <small>${o?(o.stale?t('staleTag'):'')+chinaDate(o.at):''}</small>
      <a href="${target}" target="_blank" rel="noopener noreferrer">${t('offerGoSearch')} ${icon('arrow')}</a></div>`
  }).join('')
  const label=page==='studio'?(studio.has(p.id)?t('inBoardLocate'):t('addToBoard')):t(p.camera?'pairLens':'pairBody')
  const showHistory=Object.keys(p.offers).length>0
  show(t('viewDetail'),`<div class="summary"><div class="photo" data-mount="${p.mount}">${photo(p)}${corner(p)}</div>
    <div><h2>${nameOf(p)}</h2><div class="specs">${specs(p)}</div></div>${favorite(p)}</div>
    ${usedDetails(p)}
    <dl class="facts">${profileFacts(p,true)}</dl>
    <h3>${t('priceCompareTitle')}</h3>${rows}
    ${showHistory?`<div class="graphTitle"><h3>${t('trendTitle')}</h3><div class="period">${[7,30,90].map(d=>`<button data-days="${d}" data-id="${p.id}" class="${d===days?'selected':''}">${t('dayUnit',{d})}</button>`).join('')}</div></div>
    <div id="chart"></div>`:''}<div class="detail-actions">
      <button class="${p.fixedLens?'primary wide':'secondary'} ${compare?.has(p.id)?'on':''}" data-compare-open="${p.id}">${icon('compare')}${compare?.has(p.id)?t('viewCompare'):t('cmpAdd')}</button>
      ${p.fixedLens?'':`<button class="primary wide" data-kit="${p.id}">${label} ${icon('arrow')}</button>`}
    </div>`,'detail',from?.closest('article')||from,p)
  if(showHistory)history(p,days)
}
function refreshModal() {
  if(!dialog.open||!modalState)return
  const m=modalState
  if(m.type==='detail')detail(m.p,m.from)
  else if(m.type==='filter')filterModal()
  else if(m.type==='tiers')tierGuide()
  else if(m.type==='kit')showKit(m.kit)
}
langSel.value=getLang()
langSel.addEventListener('change',()=>setLang(langSel.value))
onLangChange(()=>{
  render()
  studio?.relabel()
  compare?.relabel()
  guide?.relabel()
  updateCollectorStatus()
  if(newWindow)era.title=t('eraTitle',{start:newWindow.start,today:newWindow.today})
  refreshModal()
})
document.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const d=btn.dataset
  if(d.action==='close')return dialog.close()
  if(d.action==='retry')return load()
  if(!products.length)return
  if(d.action==='kit'||d.kit)return openStudio(find(d.kit))
  if(d.action==='compare')return openCompare()
  if(d.compareOpen)return openCompare(find(d.compareOpen))
  if(d.compare){
    compare.toggle(find(d.compare))
    if(page!=='studio'&&page!=='compare')render()
    return
  }
  if(d.action==='filter')return filterModal()
  if(d.action==='tiers')return tierGuide()
  if(d.flip)return flipCard(btn)
  if(d.detail)return detail(find(d.detail),btn)
  if(d.days)return history(find(d.id),Number(d.days))
  if(d.action==='more'){
    limit+=batch
    return render()
  }
  if(!d.save)limit=batch
  if(d.pickTier) {
    if(filters.tier===d.pickTier)delete filters.tier
    else filters.tier=d.pickTier
    dialog.close()
  } else if(d.action==='reset') {
    resetFilters()
    dialog.close()
  } else if(d.save) {
    if(saved.has(d.save)) saved.delete(d.save)
    else saved.add(d.save)
    localStorage.setItem('oc:saved',JSON.stringify([...saved]))
    if(dialog.open)btn.outerHTML=favorite(find(d.save))
    else notify(saved.has(d.save)?t('favAdded'):t('favRemoved'))
  } else if(d.page==='guide') {
    openGuide('#guide')
    return
  } else if(d.page) {
    if(page==='studio'||page==='compare'||page==='guide')window.history.pushState(null,'',location.pathname+location.search)
    page=d.page
    search.value=brand=''
    camera=page!=='saved'||!saved.size||products.some(p=>p.camera&&saved.has(p.id))
    resetFilters()
    sort.value='default'
    window.scrollTo(0,0)
  } else if(d.type) {
    camera=d.type==='camera'
    brand=''
    resetFilters()
  } else if('brand' in d) {
    brand=d.brand
    series=''
    filters={}
  } else if('lensMount' in d) {
    mount=d.lensMount
    series=''
    filters={}
  } else if('series' in d){
    series=d.series
    filters={}
  } else if(d.remove)delete filters[d.remove]
  else return
  render()
})
search.oninput=()=>{
  if(page==='studio')return studio.search()
  if(page==='compare')return compare.search()
  if(page==='guide'&&search.value)window.history.pushState(null,'',location.pathname+location.search)
  limit=batch
  resetFilters()
  brand=''
  if(search.value){
    page='home'
    const matched=products.filter(p=>match(p,search.value))
    if(matched.length&&!matched.some(p=>p.camera===camera)) camera=!camera
  }
  render()
}
sort.onchange=era.onchange=retired.onchange=()=>{limit=batch;render()}
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!dialog.open&&!e.target.closest('input,textarea,select,[contenteditable]')){
    e.preventDefault()
    search.focus()
  }
})
load()
setInterval(()=>{if(!dialog.open&&!document.hidden)load()},60000)
