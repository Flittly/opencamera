import { kitTier } from './tiers.js'
import { t, applyStatic, brandName, seriesName, mountLabel } from './i18n.js'

export const nodeSize={width:218,height:228}
const {width:W,height:H}=nodeSize
const STEP=248,VERTICAL_SCALE=.78
const key='oc:studio:1'
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
export const mountFamily=m=>m==='RF-S'?'RF':m
export function pairing(a,b){
  if(!a||!b||a.camera===b.camera||a.fixedLens||b.fixedLens||a.mount==='固定'||b.mount==='固定'||mountFamily(a.mount)!==mountFamily(b.mount))return null
  const [body,lens]=a.camera?[a,b]:[b,a]
  if(lens.format!==body.format&&!(lens.format==='全画幅'&&body.format==='APS-C'))return null
  return [body.id,lens.id]
}
function validPrice(p,s){
  const offer=p.offers[s]
  return !offer?.stale&&Number.isSafeInteger(offer?.cents)&&offer.cents>0?offer.cents:null
}
function shopQuote(a,b,source){
  const body=validPrice(a,source),lens=validPrice(b,source)
  return {source,body,lens,total:body&&lens?body+lens:null}
}
export function total(a,b,s){
  return shopQuote(a,b,s).total
}
export function kitQuote(body,lens){
  const rows=['tb','jd'].map(source=>shopQuote(body,lens,source))
  const best=rows.filter(r=>r.total).sort((a,b)=>a.total-b.total)[0]??null
  return {body,lens,rows,best,tier:kitTier(best?.total)}
}
export function layout(nodes,find){
  const mounts=[...new Set(nodes.map(n=>mountFamily(find(n.id).mount)))]
  let top=0
  for(const m of mounts){
    const group=nodes.filter(n=>mountFamily(find(n.id).mount)===m)
    const columns=[true,false].map(type=>group.filter(n=>find(n.id).camera===type))
    const count=Math.max(...columns.map(c=>c.length))
    columns.forEach((col,i)=>col.forEach((n,j)=>{
      n.x=i*424
      n.y=top+(j+(count-col.length)/2)*STEP
    }))
    top+=count*STEP+32
  }
}
// Store one layout. On narrow screens the camera-to-lens axis runs downward.
export const screenPoint=(n,vertical)=>vertical?{x:n.y,y:n.x*VERTICAL_SCALE}:{x:n.x,y:n.y}
export const boardPoint=(n,vertical)=>vertical?{x:n.y/VERTICAL_SCALE,y:n.x}:n
function curve(a,b,vertical){
  if(vertical){
    const dy=Math.max(48,Math.abs(a.y-b.y)*.55)
    if(b.y<a.y+28){
      const x=(a.x+b.x)/2+(Math.abs(a.x-b.x)<W+36?W*.8:0)
      return `M${a.x} ${a.y} C${a.x} ${a.y+82} ${x} ${a.y+82} ${x} ${a.y} V${b.y} C${x} ${b.y-82} ${b.x} ${b.y-82} ${b.x} ${b.y}`
    }
    return `M${a.x} ${a.y} C${a.x} ${a.y+dy} ${b.x} ${b.y-dy} ${b.x} ${b.y}`
  }
  const reach=Math.max(72,Math.abs(a.x-b.x)*.54)
  if(b.x<a.x+36){
    const y=(a.y+b.y)/2+(Math.abs(a.y-b.y)<H+36?H*.8:0)
    return `M${a.x} ${a.y} C${a.x+88} ${a.y} ${a.x+88} ${y} ${a.x} ${y} H${b.x} C${b.x-88} ${y} ${b.x-88} ${b.y} ${b.x} ${b.y}`
  }
  return `M${a.x} ${a.y} C${a.x+reach} ${a.y} ${b.x-reach} ${b.y} ${b.x} ${b.y}`
}
export function createStudio({root,icon,price,shop,nameOf,find,studioCard,showKit,detail,notify,match,search}){
  const $=s=>root.querySelector(s)
  const control=(cmd,key,pic,textKey='')=>`<button data-cmd="${cmd}" data-i18n-title="${key}" data-i18n-aria="${key}" title="${t(key)}" aria-label="${t(key)}">${icon(pic)}${textKey?`<span data-i18n="${textKey}">${t(textKey)}</span>`:''}</button>`
  root.innerHTML=`<aside class="shelf">
    <div class="shelfTitle"><span data-i18n="stAddGear">${t('stAddGear')}</span> ${control('hide','stCollapseGear','close')}</div>
    <div class="types"><button data-kind="body">${icon('camera')}<span data-i18n="cameraTab">${t('cameraTab')}</span></button><button data-kind="lens">${icon('lens')}<span data-i18n="lensTab">${t('lensTab')}</span></button></div>
    <div class="shelfSelect"><select aria-label="${t('brandAria')}" data-i18n-aria="stSelectBrandAria"></select><select aria-label="${t('seriesAria')}" data-i18n-aria="stSelectSeriesAria"></select></div>
    <div class="shelfMounts"></div><div class="inventory"></div>
    </aside>
    <button class="scrim" aria-label="${t('stCloseShelf')}" data-i18n-aria="stCloseShelf" data-cmd="hide"></button>
    <div class="work">
      <div class="bar">
        ${control('show','stAddGear','plus','stAddGear')}
        <h2 data-i18n="stBoard">${t('stBoard')}</h2><small class="count"></small>
        <div class="commands">${control('undo','stUndo','undo')}${control('redo','stRedo','redo')}${control('arrange','stArrange','arrange','stArrange')}</div>
      </div>
      <div class="canvas" aria-label="${t('stCanvasAria')}" data-i18n-aria="stCanvasAria">
        <div class="world"><svg class="wires" aria-hidden="true"></svg><div class="nodes"></div></div>
        <div class="hint" role="status"></div>
        <div class="zoom">${control('out','stZoomOut','minus')}<button data-cmd="reset" title="${t('stResetZoom')}" data-i18n-title="stResetZoom">100%</button>${control('in','stZoomIn','plus')}${control('fit','stFit','focus')}</div>
      </div>
      <div class="bill" aria-live="polite"></div>
    </div>`
  applyStatic(root)
  const canvas=$('.canvas'),world=$('.world'),nodes=$('.nodes'),wires=$('.wires')
  const [brand,series]=root.querySelectorAll('.shelfSelect select')
  brand.onchange=()=>{series.value='';mount='';inventory()}
  series.onchange=()=>{mount='';inventory()}
  world.style.setProperty('--w',W+'px')
  world.style.setProperty('--h',H+'px')
  const undo=[],redo=[]
  let list=[],kind='body',mount='',pending='',drag=null,graph,view={x:0,y:0,k:1}
  let vertical=false
  const node=id=>graph.nodes.find(n=>n.id===id)
  const element=id=>nodes.querySelector('[data-node="'+id+'"]')
  const open=()=>!root.hidden
  const save=()=>localStorage.setItem(key,JSON.stringify(graph))
  function restore(){
    try {
      const g=JSON.parse(localStorage.getItem(key))
      if(g && Array.isArray(g.nodes) && g.nodes.every(n=>find(n.id)&&Number.isFinite(n.x)&&Number.isFinite(n.y))){
        graph=g
        g.links=g.links.filter(([a,b])=>node(a)&&node(b)&&pairing(find(a),find(b)))
        return
      }
    } catch {}
    const old=JSON.parse(localStorage.getItem('oc:kit')||'{}')
    const body=find(old.body)&&!find(old.body).fixedLens?find(old.body):list.find(p=>p.camera&&!p.fixedLens)
    const lenses=list.filter(p=>pairing(body,p))
      .sort((a,b)=>Number(b.id===old.lens)-Number(a.id===old.lens)).slice(0,2)
    graph={nodes:[body,...lenses].map(p=>({id:p.id})),links:lenses.map(l=>[body.id,l.id]),active:Math.max(0,lenses.findIndex(l=>l.id===old.lens))}
    layout(graph.nodes,find)
    save()
  }
  function checkpoint(){
    undo.push(JSON.stringify(graph))
    if(undo.length>50)undo.shift()
    redo.length=0
  }
  function step(from,to){
    if(!from.length)return
    to.push(JSON.stringify(graph))
    graph=JSON.parse(from.pop())
    draw()
    inventory()
    fit()
  }
  function options(select,items,key,title,order){
    const values=new Set(items.map(p=>p[key]))
    const list=[...values]
    if(order) list.sort(order)
    const selected=select.value
    select.replaceChildren(new Option(title,''),...list.map(v=>new Option(v,v)))
    if(values.has(selected))select.value=selected
  }
  function inventory(){
    const pool=list.filter(p=>!p.fixedLens&&p.camera===(kind==='body')&&match(p,search.value))
    options(brand,pool,'brand',t('allBrands'),(a,b)=>brandName(a).localeCompare(brandName(b)))
    // Brand <option> display names localized while values stay canonical brand keys:
    for(const opt of [...brand.options]) if(opt.value) opt.textContent=brandName(opt.value)
    const branded=pool.filter(p=>!brand.value||brand.value===p.brand)
    series.disabled=!brand.value
    const order=kind==='body'?(a,b)=>(branded.find(p=>p.series===a).seriesOrder??1e9)-(branded.find(p=>p.series===b).seriesOrder??1e9)
      || a.localeCompare(b,'zh-CN',{numeric:true}):null
    options(series,brand.value?branded:[],'series',t('allSeries'),order)
    for(const opt of [...series.options]) if(opt.value) opt.textContent=seriesName(opt.value)
    const family=branded.filter(p=>!series.value||series.value===p.series)
    const mounts=new Set(family.map(p=>p.mount))
    if(!mounts.has(mount))mount=''
    root.querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('chosen',b.dataset.kind===kind))
    $('.shelfMounts').innerHTML=['',...mounts].map(m=>`<button data-filter="${m}" data-mount="${m}" aria-pressed="${m===mount}">${m?m:t('allMountShort')}</button>`).join('')
    $('.inventory').innerHTML=family.filter(p=>!mount||p.mount===mount).map(p=>{
      const on=node(p.id)
      const label=(on?t('stLocate'):t('stAdd'))+nameOf(p)
      return `<div class="item" draggable="true" data-item="${p.id}" data-mount="${p.mount}">
        ${studioCard(p,'stock')}
        <button class="add ${on?'added':''}" aria-label="${label}" title="${label}" data-add="${p.id}">${icon(on?'check':'plus')}</button></div>`
    }).join('')||`<p>${t('stNoMatch')}</p>`
  }
  function bill(){
    const {links,active}=graph
    $('.count').textContent=t('stCount',{nodes:graph.nodes.length,links:links.length})
    const hint=t('stKitTotal')
    if(!links.length){
      $('.bill').innerHTML=`<small>${t('stConnectHint')}</small>`
      return
    }
    const kit=kitQuote(...links[active].map(find))
    $('.bill').innerHTML=`<div class="pairName"><small>${t('stCurrentPair',{hint})}</small>
      <select aria-label="${t('stSwitchPairAria')}">${links.map(([c,l],i)=>`<option value="${i}" ${i===active?'selected':''}>${find(c).model}${t('kitNameJoin')}${brandName(find(l).brand)} ${find(l).model}</option>`).join('')}</select></div>
      <div class="totals">${kit.rows.map(row=>`<span>${shop(row.source)}<strong>${price(row.total)}</strong></span>`).join('')}</div>
      <button class="make-kit">${icon('cards')}${t('stMakeKit')}</button>
      ${control('unlink','stUnlink','unlink')}`
    $('.bill select').onchange=e=>selectLink(Number(e.target.value))
    $('.make-kit').onclick=()=>showKit(kit)
  }
  function port(n){
    const {x,y}=screenPoint(n,vertical)
    const camera=find(n.id).camera
    return vertical?{x:x+W/2,y:y+(camera?H:0)}:{x:x+(camera?W:0),y:y+H/2}
  }
  function lines(pointer){
    wires.innerHTML=graph.links.map(([a,b],i)=>{
      const d=curve(port(node(a)),port(node(b)),vertical)
      return `<g data-edge="${i}" data-mount="${find(a).mount}" class="${graph.active===i?'current':''}"><path d="${d}"/><path class="hit" d="${d}"/></g>`
    }).join('')
    if(pending&&pointer){
      const p=find(pending),start=port(node(pending))
      wires.innerHTML+=`<path class="draft" data-mount="${p.mount}" d="${p.camera?curve(start,pointer,vertical):curve(pointer,start,vertical)}"/>`
    }
  }
  function highlight(){
    for(const n of graph.nodes){
      const el=element(n.id)
      el.classList.toggle('linked',!pending&&!!graph.links[graph.active]?.includes(n.id))
      el.classList.toggle('source',pending===n.id)
      el.classList.toggle('target',!!pending&&!!pairing(find(pending),find(n.id)))
    }
    $('.hint').textContent=pending?t('stPickCompat',{kind:t(find(pending).camera?'lensTab':'cameraTab')}):graph.nodes.length?t('stDragHint'):t('stStartHint')
    $('.hint').classList.toggle('connecting',!!pending)
  }
  function selectLink(i){
    graph.active=i
    pending=''
    highlight()
    bill()
    lines()
    save()
  }
  function draw(){
    pending=''
    graph.active=clamp(graph.active,0,Math.max(graph.links.length-1,0))
    nodes.innerHTML=graph.nodes.map(n=>{
      const p=find(n.id)
      const {x,y}=screenPoint(n,vertical)
      return `<div class="node ${p.camera?'camera':'lens'}" data-node="${n.id}" data-mount="${p.mount}" style="left:${x}px;top:${y}px">
        ${studioCard(p,'piece')}
        <button class="remove" data-remove-node="${p.id}" aria-label="${t('stRemove',{name:nameOf(p)})}">${icon('close')}</button>
        <button class="port" data-port="${n.id}" title="${t('stPortTitle')}" aria-label="${t('stPortAria',{name:nameOf(p)})}"></button>
      </div>`
    }).join('')
    $('[data-cmd="undo"]').disabled=!undo.length
    $('[data-cmd="redo"]').disabled=!redo.length
    selectLink(graph.active)
    paint()
  }
  function paint(){
    const {x,y,k}=view
    world.style.transform=`translate(${x}px,${y}px) scale(${k})`
    canvas.style.backgroundSize=clamp(k*22,12,44)+'px '+clamp(k*22,12,44)+'px'
    canvas.style.backgroundPosition=x+'px '+y+'px'
    $('[data-cmd="reset"]').textContent=Math.round(k*100)+'%'
  }
  function fit(){
    const portrait=canvas.clientWidth<600&&canvas.clientHeight>380
    if(vertical!==portrait){
      vertical=portrait
      canvas.classList.toggle('vertical',vertical)
      draw()
    }
    if(!graph.nodes.length)return
    const points=graph.nodes.map(n=>screenPoint(n,vertical))
    const xs=points.map(n=>n.x),ys=points.map(n=>n.y)
    const x=Math.min(...xs),y=Math.min(...ys)
    const w=Math.max(...xs)+W-x,h=Math.max(...ys)+H-y
    const k=clamp(Math.min((canvas.clientWidth-(vertical?32:54))/w,Math.max(canvas.clientHeight-124,canvas.clientHeight*.62)/h),.055,1.15)
    view={x:(canvas.clientWidth-w*k)/2-x*k,y:(canvas.clientHeight-h*k)/2-y*k-6,k}
    paint()
  }
  function zoom(k,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
    k=clamp(k,.055,2.2)
    view={x:x-(x-view.x)*k/view.k,y:y-(y-view.y)*k/view.k,k}
    paint()
  }
  function position(e){
    const r=canvas.getBoundingClientRect()
    return {x:(e.clientX-r.left-view.x)/view.k,y:(e.clientY-r.top-view.y)/view.k}
  }
  function add(p,point){
    root.classList.remove('showShelf')
    if(!node(p.id)){
      checkpoint()
      const n={id:p.id,...(point?boardPoint({x:point.x-W/2,y:point.y-H/2},vertical):{x:p.camera?0:424,y:0})}
      if(!point){
        const mates=graph.nodes.filter(other=>pairing(find(other.id),p))
        if(mates.length)n.y=mates[0].y
        while(graph.nodes.some(o=>Math.abs(o.x-n.x)<(H+10)/VERTICAL_SCALE&&Math.abs(o.y-n.y)<Math.max(W,H)+10))n.y+=STEP
      }
      graph.nodes.push(n)
      draw()
      if(point)inventory()
      else fit()
    }else{
      const n=screenPoint(node(p.id),vertical)
      view.k=Math.max(.85,view.k)
      view.x=canvas.clientWidth/2-(n.x+W/2)*view.k
      view.y=canvas.clientHeight/2-(n.y+H/2)*view.k
      paint()
    }
    const el=element(p.id)
    el.classList.remove('located')
    void el.offsetWidth
    el.classList.add('located')
    if(!point){
      kind=p.camera?'lens':'body'
      brand.value=series.value=''
      mount=p.camera&&p.mount==='RF'&&p.format==='APS-C'?'RF-S':mountFamily(p.mount)
      search.value=''
      inventory()
    }
  }
  function connect(id){
    if(!pending||id===pending){
      pending=pending?'':id
      highlight()
      lines()
      return
    }
    const link=pairing(find(pending),find(id))
    if(!link){
      notify(t(find(pending).camera===find(id).camera?'stNeedBodyLens':'stIncompatible'))
      pending=''
      highlight()
      lines()
      return
    }
    const existing=graph.links.findIndex(([a,b])=>a===link[0]&&b===link[1])
    if(existing>=0)return selectLink(existing)
    checkpoint()
    graph.active=graph.links.push(link)-1
    draw()
  }
  const actions={
    in:()=>zoom(view.k*1.2),out:()=>zoom(view.k/1.2),reset:()=>zoom(1),fit,
    show:()=>root.classList.add('showShelf'),hide:()=>root.classList.remove('showShelf'),
    undo:()=>step(undo,redo),redo:()=>step(redo,undo),
    arrange:()=>{checkpoint();layout(graph.nodes,find);draw();fit()},
    unlink:()=>{if(graph.links.length){checkpoint();graph.links.splice(graph.active,1);draw()}}
  }
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    const d=btn.dataset
    if(d.cmd)return actions[d.cmd]()
    if(d.kind){kind=d.kind;brand.value=series.value='';inventory()}
    if('filter' in d){mount=d.filter;inventory()}
    if(d.add)return add(find(d.add))
    if(d.removeNode){
      checkpoint()
      const selected=graph.links[graph.active]
      graph.nodes=graph.nodes.filter(n=>n.id!==d.removeNode)
      graph.links=graph.links.filter(link=>!link.includes(d.removeNode))
      graph.active=Math.max(0,graph.links.indexOf(selected))
      draw()
      inventory()
    }
    // Pointer gestures are handled on pointerup. Keep native keyboard clicks usable.
    if(e.detail===0){
      if(d.port)connect(d.port)
      if(d.inspect)pending?connect(d.inspect):detail(find(d.inspect),btn)
    }
  })
  canvas.onwheel=e=>{
    e.preventDefault()
    if(drag)return
    const r=canvas.getBoundingClientRect()
    zoom(view.k*Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)
  }
  $('.inventory').ondragstart=e=>{
    const item=e.target.closest('[data-item]')
    if(!item)return
    e.dataTransfer.setData('application/x-oc-product',item.dataset.item)
    e.dataTransfer.effectAllowed='copy'
  }
  canvas.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-oc-product'))e.preventDefault()}
  canvas.ondrop=e=>{
    e.preventDefault()
    const p=find(e.dataTransfer.getData('application/x-oc-product'))
    if(p)add(p,position(e))
  }
  canvas.ondragstart=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0||e.target.closest('.zoom,.remove,[data-flip]'))return
    const el=e.target.closest('[data-node]')
    const id=el?.dataset.node
    const handle=e.target.closest('[data-port]')
    const edge=e.target.closest('[data-edge]')
    const mode=handle?'wire':el?'move':edge?'edge':'pan'
    drag={mode,id,el,pointer:e.pointerId,x:e.clientX,y:e.clientY,initial:{...(el?node(id):view)},edge:edge?.dataset.edge}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag||drag.pointer!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved){
      if(Math.hypot(dx,dy)<4)return
      drag.moved=true
      if(drag.mode==='move'){
        checkpoint()
        drag.el.classList.add('moving')
      }
      pending=drag.mode==='wire'?drag.id:''
      highlight()
    }
    const {initial,mode,id,el}=drag
    if(mode==='pan'){
      view.x=initial.x+dx
      view.y=initial.y+dy
      paint()
    }
    if(mode==='move'){
      const n=node(id)
      const delta=boardPoint({x:dx/view.k,y:dy/view.k},vertical)
      n.x=Math.round(initial.x+delta.x)
      n.y=Math.round(initial.y+delta.y)
      const {x,y}=screenPoint(n,vertical)
      el.style.left=x+'px'
      el.style.top=y+'px'
      lines()
    }
    if(mode==='wire')lines(position(e))
  }
  function finish(e){
    if(drag?.pointer!==e.pointerId)return
    const {mode,id,el,moved,edge}=drag
    drag=null
    el?.classList.remove('moving')
    if(e.type==='pointerup'){
      if(mode==='wire'&&moved){
        const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-node]')
        if(target)return connect(target.dataset.node)
      }else if(!moved){
        if(mode==='wire'||(mode==='move'&&pending))return connect(id)
        if(mode==='move')return detail(find(id),el)
        if(mode==='edge')return selectLink(Number(edge))
      }
    }
    if(mode==='move'&&moved){
      $('[data-cmd="undo"]').disabled=false
      $('[data-cmd="redo"]').disabled=true
    }
    selectLink(graph.active)
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish
  document.addEventListener('keydown',e=>{
    if(!open()||drag||document.querySelector('dialog[open]')||e.target.matches('input,select'))return
    if(e.key==='Escape'){actions.hide();selectLink(graph.active)}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
      e.preventDefault()
      if(e.shiftKey)actions.redo()
      else actions.undo()
    }
  })
  new ResizeObserver(()=>{if(open()&&graph)fit()}).observe(canvas)
  return {
    add,has:id=>!!node(id),
    enter(){actions.hide();draw();inventory();fit()},
    relabel(){applyStatic(root);if(graph){draw();bill();inventory();fit()}},
    search(){
      actions.show()
      brand.value=series.value=''
      mount=''
      const matches=list.filter(p=>match(p,search.value))
      if(matches.length&&!matches.some(p=>p.camera===(kind==='body')))kind=matches[0].camera?'body':'lens'
      inventory()
    },
    refresh(products){
      list=products
      if(!graph)restore()
      if(open()&&!drag&&!pending){
        draw()
        inventory()
      }
    }
  }
}
