const $ = s=>document.querySelector(s)
const $$ = s=>[...document.querySelectorAll(s)]
const paths = {
  search:'<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
  heart:'<path d="M20.8 5.4C18 2.5 14.2 3.6 12 6.3 9.8 3.6 6 2.5 3.2 5.4.3 8.5 2 12.7 4 14.7L12 22l8-7.3c2-2 3.7-6.2.8-9.3Z"/>',
  camera:'<path d="M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  lens:'<rect x="5" y="2" width="14" height="17" rx="2"/><path d="M5 6h14M5 13h14M7 19v2q0 1 1 1h8q1 0 1-1v-2M9 8.5v2M12 8.5v2M15 8.5v2"/>',
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  filter:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.4"/><circle cx="15.5" cy="17" r="2.4"/>',
  focus:'<path d="M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4"/><circle cx="12" cy="12" r="4"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  rise:'<path d="M12 21V3M5 10l7-7 7 7"/>',
  fall:'<path d="M12 3v18M5 14l7 7 7-7"/>',
  plus:'<path d="M4 12h16M12 4v16"/>'
}
const icon = name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>'
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const search = $('.search input'), sort = $('#sort'), dialog = $('#modal')
let products=[],demo=true,page='home',camera=true,brand='',filters={},timer
let saved = new Set(JSON.parse(localStorage.getItem('oc:saved')||'[]'))
let kit = JSON.parse(localStorage.getItem('oc:kit')||'{}')
const price = n=> n ? '¥'+(n/100).toLocaleString('zh-CN',{maximumFractionDigits:2}) : '暂无报价'
const find = id=>products.find(p=>p.id===id)
const nameOf = p=>p.en+' '+p.model
const photo = p=>'<img src="/assets/'+p.id+'.jpg" alt="'+nameOf(p)+'">'
const specs = p=>[p.format,p.spec,p.mount+' 卡口'].join('<span>·</span>')
const shops = {tb:'淘宝',jd:'京东'}
const normal = text=>text.toLowerCase().replaceAll('α','a').replace(/[\s.\-]/g,'')
function match(p,q) {
  return normal([p.brand,nameOf(p),p.series,p.mount,p.id,p.format,p.spec].join(' ')).includes(normal(q))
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
async function load() {
  try {
    const data=await request('/api/products')
    products=data.products
    demo=data.demo
    const fresh=products.some(p=>p.price)
    $('#status').textContent=demo?'演示数据':fresh?'定时采集':'暂无有效报价'
    $('#status').classList.toggle('live',!demo&&fresh)
    render()
  } catch {
    $('#status').textContent='加载失败'
    $('#grid').innerHTML='<div class="empty"><button data-action="retry">重新加载</button></div>'
  }
}
function favorite(p) {
  const on=saved.has(p.id)
  return `<button class="love ${on?'on':''}" data-save="${p.id}" aria-label="${on?'取消收藏':'收藏'} ${nameOf(p)}" aria-pressed="${on}">${icon('heart')}</button>`
}
function spark(arr) {
  const values=arr.filter(Boolean)
  if (values.length<2) return ''
  const min=Math.min(...values),range=Math.max(...values)-min
  const line=arr.map((v,i)=>v?(arr[i-1]?'L':'M')+(i*3)+','+(range?26-22*(v-min)/range:14):'').join('')
  return `<svg class="spark" viewBox="0 0 87 30" aria-label="近30日走势"><path d="${line}"/></svg>`
}
function card(p,i) {
  const delta = p.change
  const dir=delta<0?'fall':delta>0?'rise':'flat'
  const rate=delta==null?'':`<span class="delta" title="较七日前">${delta?icon(dir):''}${Math.abs(delta).toFixed(1)}%</span>`
  return `<article class="${dir} ${p.camera?'body-card':'lens-card'}">
    <button data-detail="${p.id}" class="card">
      <div class="photo">${photo(p)}</div>
      <div class="info">
        <h3>${nameOf(p)}</h3><div class="specs">${specs(p)}</div>
        <div class="quote"><strong>${price(p.price)}</strong>${rate}${spark(p.trend)}</div>
      </div>
    </button>${favorite(p)}${page==='rank'?'<b class="badge">'+(i+1)+'</b>':''}
  </article>`
}
function render() {
  const home=page==='home'
  $('.hero').hidden=!home || !!search.value
  $('#pageTitle').hidden=home
  $('#pageTitle').innerHTML=page==='rank'?'降价榜 <small>近 7 天</small>':'我的收藏'
  $$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page))
  $$('[data-type]').forEach(b=>b.classList.toggle('active',b.dataset.type===(camera?'camera':'lens')))
  const brands = [...new Set(products.map(p=>p.brand))]
  $('#brands').innerHTML=['',...brands].map(b=>`<button data-brand="${b}" class="${b===brand?'selected':''}">${b || '全部品牌'}</button>`).join('')
  $('#criteria').innerHTML=Object.entries(filters).map(([k,v])=>`<button data-remove="${k}">${k==='max'?'≤ '+price(v):k==='series'?v+' 系列':v}${icon('close')}</button>`).join('')
  $('#filters').classList.toggle('filtered',!!Object.keys(filters).length)
  sort.parentElement.hidden=page==='rank'
  const pool=products.filter(p=>(page!=='saved'||saved.has(p.id))&&(page!=='rank'||p.change<0)&&match(p,search.value))
  let list=pool.filter(p=>p.camera===camera && (!brand||brand===p.brand)
    && Object.entries(filters).every(([k,v])=>k==='max'?p.price&&p.price<=v:p[k]===v))
  const order=page==='rank'?'drop':sort.value
  if(order!=='default') {
    const key=order==='drop'?'change':'price'
    list.sort((a,b)=>a[key]==null?(b[key]==null?0:1):b[key]==null?-1:(a[key]-b[key])*(order==='costly'?-1:1))
  }
  const other=pool.some(p=>p.camera!==camera)
  const empty=page==='saved'&&!saved.size?'还没有收藏的器材':'没有匹配的器材'
  $('#grid').innerHTML=list.map(card).join('')||`<div class="empty">${empty}
    ${other?'<button data-type="'+(camera?'lens':'camera')+'">查看'+(camera?'镜头':'机身')+'</button>':''}
    <button data-page="home">浏览全部器材</button></div>`
}
function show(title,content,style='') {
  dialog.className=style
  dialog.innerHTML=`<div class="modalTitle"><h2 id="title">${title}</h2><button aria-label="关闭" data-action="close">${icon('close')}</button></div>`+content
  if(!dialog.open) dialog.showModal()
  dialog.scrollTop=0
}
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
})
function filterModal() {
  const list=products.filter(p=>p.camera===camera&&(!brand||p.brand===brand))
  const choices=(label,key)=>`<label>${label}<select name="${key}"><option value="">不限</option>
    ${[...new Set(list.map(p=>p[key]))].map(v=>`<option ${filters[key]===v?'selected':''}>${v}</option>`).join('')}</select></label>`
  show('筛选器材',`<form id="filterForm">
    ${choices('系列','series')}${choices('画幅','format')}${choices('卡口','mount')}
    ${camera?'':choices('镜头类型','spec')}
    <label>最高价格（元）<input type="number" min="1" max="9999999" name="max" placeholder="不限" value="${filters.max/100||''}"></label>
    <div class="actions"><button type="button" data-action="reset">重置</button><button class="primary">应用筛选</button></div>
  </form>`,'small')
  $('#filterForm').onsubmit=e=>{
    e.preventDefault()
    filters=Object.fromEntries([...new FormData(e.target)].filter(([,v])=>v))
    if(filters.max) filters.max *= 100
    dialog.close()
    render()
  }
}
function available(p,s) {
  const o=p.offers[s]
  return o&&!o.stale?o.cents:null
}
function shop(s) {
  return `<span class="shop ${s}">${shops[s]}</span>`
}
function kitModal(p) {
  if(p) kit[p.camera?'body':'lens']=p.id
  let body=find(kit.body),lens=find(kit.lens)
  if (!body || (p&&!p.camera&&body.mount!==p.mount)) body=products.find(x=>x.camera&&(!p||x.mount===p.mount))
  const lenses=products.filter(x=>!x.camera&&x.mount===body.mount)
  if(!lenses.includes(lens)) lens=lenses[0]
  kit={body:body.id,lens:lens.id}
  localStorage.setItem('oc:kit',JSON.stringify(kit))
  function part(current,list,key) {
    return `<div class="part"><label>${key==='body'?'机身':'镜头'}
      <div class="photo">${photo(current)}</div>
      <select id="${key}">${list.map(x=>`<option value="${x.id}" ${x===current?'selected':''}>${nameOf(x)}</option>`).join('')}</select></label>
      <button data-detail="${current.id}">${price(current.price)} ${icon('arrow')}</button></div>`
  }
  const totals=Object.keys(shops).map(s=>{
    const a=available(body,s),b=available(lens,s)
    return `<div class="offer">${shop(s)}<span>${a&&b?price(a)+' + '+price(b):'报价不全'}</span><strong>${a&&b?price(a+b):'—'}</strong></div>`
  }).join('')
  show('机身与镜头搭配',`<div class="parts">${part(body,products.filter(p=>p.camera),'body')}${icon('plus')}${part(lens,lenses,'lens')}</div>
    <div class="compatible">${icon('check')}${body.mount} 卡口匹配</div>
    <h3>套装合计 <small>${demo?'演示数据':'按单品报价相加'}</small></h3>${totals}
    <button class="primary wide" data-action="done">完成搭配</button>`,'kit')
  $('#body').onchange=e=>kitModal(find(e.target.value))
  $('#lens').onchange=e=>kitModal(find(e.target.value))
}
const chinaDate = at=>new Date(at+28800000).toISOString().slice(5,16).replace('T',' ')
function chart(offers,days,now) {
  const values=Object.values(offers).flatMap(o=>o.points.map(v=>v[1]))
  if(!values.length) return '<div class="empty">暂无价格记录</div>'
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
    <div class="stats">区间最低 <b>${price(min)}</b>区间最高 <b>${price(max)}</b></div>`
}
async function history(p,days) {
  const area=$('#chart')
  area.innerHTML='加载中…'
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
        const [t,v]=o.points.reduce((a,b)=>Math.abs(a[0]-at)<Math.abs(b[0]-at)?a:b)
        return shops[s]+' '+chinaDate(t)+' '+price(v)
      }).join('<br>')
      tip.hidden=false
      tip.style.left=Math.max(0,Math.min(plot.clientWidth-tip.offsetWidth,ratio*plot.clientWidth-80))+'px'
    }
    plot.onpointerleave=()=>tip.hidden=true
  } catch { area.textContent='历史记录加载失败，请重试' }
}
function detail(p) {
  const rows=Object.keys(shops).map(s=>{
    const o=p.offers[s]
    const target=(s==='jd'?'https://search.jd.com/Search?keyword=':'https://s.taobao.com/search?q=')+encodeURIComponent(nameOf(p)+(p.camera?' 单机身':' 镜头'))
    return `<div class="offer">${shop(s)}<strong>${price(o?.cents)}</strong>
      <small>${o?.stale?'已过期 ':''}${!demo&&o?chinaDate(o.at):''}</small>
      <a href="${target}" target="_blank" rel="noopener noreferrer">去搜索 ${icon('arrow')}</a></div>`
  }).join('')
  show('器材详情',`<div class="summary"><div class="photo">${photo(p)}</div>
    <div><h2>${nameOf(p)}</h2><div class="specs">${specs(p)}</div></div>${favorite(p)}</div>
    <h3>平台比价 <small>${demo?'演示数据':'以结算价为准'}</small></h3>${rows}
    <div class="graphTitle"><h3>价格走势</h3><div class="period">${[7,30,90].map(d=>`<button data-days="${d}" data-id="${p.id}">${d} 天</button>`).join('')}</div></div>
    <div id="chart"></div><button class="primary wide" data-kit="${p.id}">搭配${p.camera?'镜头':'机身'} ${icon('arrow')}</button>`)
  history(p,30)
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const d=btn.dataset
  if(d.action==='close'||d.action==='done')return dialog.close()
  if(d.action==='retry')return load()
  if(!products.length)return
  if(d.action==='kit'||d.kit)return kitModal(find(d.kit))
  if(d.action==='filter')return filterModal()
  if(d.detail)return detail(find(d.detail))
  if(d.days)return history(find(d.id),Number(d.days))
  if(d.action==='reset') {
    filters={}
    dialog.close()
  } else if(d.save) {
    if(saved.has(d.save)) saved.delete(d.save)
    else saved.add(d.save)
    localStorage.setItem('oc:saved',JSON.stringify([...saved]))
    if(dialog.open)btn.outerHTML=favorite(find(d.save))
    else notify(saved.has(d.save)?'已加入我的收藏':'已取消收藏')
  } else if(d.page) {
    page=d.page
    search.value=brand=''
    camera=page!=='saved'||!saved.size||products.some(p=>p.camera&&saved.has(p.id))
    filters={}
    sort.value='default'
    window.scrollTo(0,0)
  } else if(d.type) {
    camera=d.type==='camera'
    brand=''
    filters={}
  } else if('brand' in d) {
    brand=d.brand
    filters={}
  } else if(d.remove)delete filters[d.remove]
  else return
  render()
})
search.oninput=()=>{
  filters={}
  brand=''
  if(search.value){
    page='home'
    const matched=products.filter(p=>match(p,search.value))
    if(matched.length&&!matched.some(p=>p.camera===camera)) camera=!camera
  }
  render()
}
sort.onchange=render
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!dialog.open&&document.activeElement!==search){
    e.preventDefault()
    search.focus()
  }
})
load()
setInterval(()=>{if(!demo&&!dialog.open&&!document.hidden)load()},60000)
