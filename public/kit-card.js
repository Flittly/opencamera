import { kitTiers } from './tiers.js'
import { t, kitTierName, formatName, kindName, specName, brandName, seriesName, mountLabel, getLang } from './i18n.js'
import { highlightText } from './highlights.js'

// Render the preview and the downloadable PNG from exactly the same pixels.
const palettes = {
  iron:   ['#242932','#65717c','#c6cfd4','#eef1f4'],
  bronze: ['#75391f','#c37848','#ffddae','#fff2e6'],
  silver: ['#415471','#b3c5dd','#f8fcff','#edf4ff'],
  gold:   ['#744207','#e7a62d','#fff8ac','#fff6dc'],
  plain:  ['#555e6a','#d5d9df','#ffffff','#f1f3f5']
}
const ink='#141b26', muted='#5b6675'
const W=432, H=540

async function image(src) {
  const img=new Image()
  img.src=src
  await img.decode()
  return img
}

export async function kitImages(kit,{price,nameOf,shops}) {
  const {body,lens,best,tier,rows}=kit
  const [camera,glass,left,right,logo]=await Promise.all([
    image(body.noPhoto?'/assets/logo.svg':'/assets/'+body.id+'.jpg'),image('/assets/'+lens.id+'.jpg'),
    image('/assets/series/'+body.scene+'.webp'),image('/assets/series/'+lens.scene+'.webp'),
    image('/assets/logo.svg')
  ])
  const [dark,metal,light,tint]=palettes[tier?.metal??'plain']
  const date=new Date(Date.now()+8*3600000).toISOString().slice(0,10).replaceAll('-','.')
  const canvas=document.createElement('canvas')
  canvas.width=1080
  canvas.height=1350
  const ctx=canvas.getContext('2d')
  ctx.scale(canvas.width/W,canvas.height/H)
  ctx.imageSmoothingQuality='high'

  function gradient(x,y,w,h,colors) {
    const g=ctx.createLinearGradient(x,y,x+w,y+h)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function box(x,y,w,h,r,color) {
    ctx.beginPath()
    ctx.roundRect(x,y,w,h,r)
    ctx.fillStyle=color
    ctx.fill()
  }
  const extraFont=getLang()==='ja'?'"Hiragino Sans","Yu Gothic",':getLang()==='ko'?'"Malgun Gothic",':''
  function text(value,x,y,size,weight=400,color=ink,align='left',width=W) {
    ctx.fillStyle=color
    ctx.font=weight+' '+size+'px Arial,'+extraFont+'"PingFang SC","Microsoft YaHei",sans-serif'
    ctx.textAlign=align
    ctx.textBaseline='middle'
    ctx.fillText(value,x,y,width)
  }
  // Split long model names at a space near the middle, keeping focal ranges intact.
  function model(p,x,y,size,width) {
    const name=nameOf(p)
    ctx.font='700 '+size+'px Arial,sans-serif'
    const length=ctx.measureText(name).width
    if(length<=width*1.17){
      text(name,x,y,Math.min(size,size*width/length),700,ink,'left',width)
      return
    }
    const spaces=[...name.matchAll(/ /g)].map(m=>m.index)
    const mid=spaces.sort((a,b)=>Math.abs(a-name.length/2)-Math.abs(b-name.length/2))[0]
    text(name.slice(0,mid),x,y-8,15,700,ink,'left',width)
    text(name.slice(mid+1),x,y+9,15,700,ink,'left',width)
  }
  function diamond(x,y,r,color) {
    ctx.beginPath()
    ctx.moveTo(x,y-r)
    ctx.lineTo(x+r*.75,y)
    ctx.lineTo(x,y+r)
    ctx.lineTo(x-r*.75,y)
    ctx.fillStyle=color
    ctx.fill()
  }
  function scene(height) {
    // Blend the two series photographs down the middle.
    ctx.save()
    ctx.beginPath()
    ctx.rect(0,0,W,height)
    ctx.clip()
    for(const img of [left,right]){
      ctx.save()
      if(img===right){
        ctx.globalCompositeOperation='destination-out'
        box(0,0,W,height,0,gradient(W*.36,0,W*.28,0,['#fff0','#fff']))
        ctx.globalCompositeOperation='destination-over'
      }
      const scale=Math.max(W/img.width,height/img.height)
      ctx.drawImage(img,(W-img.width*scale)/2,(height-img.height*scale)/2,img.width*scale,img.height*scale)
      ctx.restore()
    }
    box(0,0,W,height,0,gradient(0,0,0,height,['#081224be','#08122444','#ffffff26','#ffffffe6','#fff']))
    ctx.restore()
  }
  function product(img,x,y,w,h) {
    const scale=Math.min(w/img.width,h/img.height)
    ctx.save()
    ctx.globalCompositeOperation='multiply'
    ctx.drawImage(img,x-img.width*scale/2,y-img.height*scale/2,img.width*scale,img.height*scale)
    ctx.restore()
  }
  function shadow(x) {
    ctx.save()
    ctx.translate(x,242)
    ctx.scale(1,.12)
    const g=ctx.createRadialGradient(0,0,0,0,0,83)
    g.addColorStop(0,'#1e293b4d')
    g.addColorStop(1,'#1e293b00')
    box(-84,-84,168,168,0,g)
    ctx.restore()
  }
  function frame(back) {
    ctx.clearRect(0,0,W,H)
    const foil=gradient(0,0,W,H,[dark,metal,light,metal,dark,metal,light,metal,dark])
    box(0,0,W,H,28,dark)
    box(1,1,W-2,H-2,27,foil)
    box(6,6,W-12,H-12,22,light)
    box(7,7,W-14,H-14,21,dark)
    box(9,9,W-18,H-18,19,'white')
    ctx.save()
    ctx.clip()
    scene(back?112:268)
    box(25,26,30,30,9,'#fffffff5')
    ctx.drawImage(logo,28,29,24,24)
    ctx.shadowColor='#080e2099'
    ctx.shadowBlur=8
    text('OpenCamera',63,41,18,700,'white')
    text(back?t('kcBackHeader'):t('kcFrontHeader'),194,42,13,600,'white')
    ctx.shadowBlur=0

    // Inlaid pennant, with one to four facets according to the price band.
    const flag=new Path2D('M327 8H399V66L363 80L327 66Z')
    ctx.fillStyle=gradient(327,8,72,55,[metal,light,metal])
    ctx.fill(flag)
    ctx.fillStyle=dark
    ctx.fill(new Path2D('M330 8H396V64L363 76L330 64Z'))
    text(kitTierName(tier?.name),363,36,19,700,light,'center',57)
    const count=kitTiers.indexOf(tier)+1
    for(let i=0;i<count;i++)diamond(363+(i-(count-1)/2)*11,57,4,light)
    if(!tier)box(350,56,26,1,0,light)
    ctx.restore()
  }
  function footer() {
    box(10,424,W-20,105,19,gradient(0,424,0,105,['#fff',tint+'b0']))
    box(28,424,376,1,0,gradient(28,0,376,0,[light,metal,light]))
    diamond(216,424,6,metal)
    text(best?t('kcTotal')+' · '+shops[best.source]:t('kcTotal'),30,451,14,600,dark)
    text(price(best?.total),28,489,best?36:26,700,ink,'left',238)
    text(t('kcSnapshot'),402,470,13,600,muted,'right')
    text(date,402,491,13,400,muted,'right')
    box(166,521,100,1,0,gradient(166,0,100,0,[light,metal,light]))
    diamond(216,521,6,dark)
    diamond(216,521,3,light)
  }
  function front() {
    frame(false)
    // A light floor under the product shots keeps their white backgrounds invisible.
    box(9,92,414,174,0,gradient(0,92,0,174,['#ffffff00','#ffffffa8','#fffffff0','#fff']))
    shadow(115)
    shadow(315)
    product(camera,115,184,178,132)
    product(glass,317,184,174,132)
    box(203,171,26,26,13,'#ffffffef')
    text('+',216,185,20,500,dark,'center')
    for(const [p,y] of [[body,289],[lens,364]]){
      box(28,y-13,48,26,7,tint)
      text(p.camera?t('kcBody'):t('kcLens'),52,y,13,700,dark,'center')
      model(p,88,y,21,315)
      const lensMeta=p.series===p.mount?brandName(p.brand):brandName(p.brand)+' · '+seriesName(p.series)
      const facts=p.camera?[mountLabel(p.mount,p.fixedLens),formatName(p.format),specName(p.spec,true)]:[lensMeta,p.focalLength,p.aperture]
      text(facts.join('   ·   '),88,y+28,14,400,muted,'left',315)
    }
    footer()
  }
  function back() {
    frame(true)
    for(const [p,y,img] of [[body,113,camera],[lens,218,glass]]){
      box(27,y-20,66,58,10,tint)
      product(img,60,y+9,60,46)
      model(p,104,y,17,299)
      const lensMeta=p.series===p.mount?brandName(p.brand):brandName(p.brand)+' · '+seriesName(p.series)
      const facts=p.camera?[seriesName(p.series),formatName(p.format),specName(p.spec,true)]:[lensMeta,p.focalLength,p.aperture]
      text([mountLabel(p.mount,false),...facts].join(' · '),104,y+25,13,500,dark,'left',298)
      text(highlightText(p),29,y+58,14,400,ink,'left',374)
    }
    const cols=[42,198,294,390]
    const headings=[t('kcPlatform'),t('kcBody'),t('kcLens'),t('kcTotalCol')]
    headings.forEach((v,i)=>text(v,cols[i],311,13,500,muted,i?'right':'left'))
    rows.forEach((row,i)=>{
      const y=346+i*40
      if(row===best)box(28,y-19,376,38,8,tint)
      text(shops[row.source],42,y,14,600,ink)
      for(const [j,value] of [row.body,row.lens,row.total].entries()){
        text(value?price(value):'—',cols[j+1],y,15,j===2?700:500,row===best?dark:ink,'right',90)
      }
    })
    footer()
  }
  const png=()=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG encoding failed')),'image/png'))
  front()
  // toBlob snapshots synchronously, so both encodes can run together.
  const cover=png()
  back()
  return Promise.all([cover,png()])
}
