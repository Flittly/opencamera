const brands = {
  E: ['索尼', 'Sony'], RF: ['佳能', 'Canon'], Z: ['尼康', 'Nikon'],
  X: ['富士', 'Fujifilm'], L: ['松下', 'Panasonic'], M43: ['奥之心', 'OM SYSTEM']
}

// All full-frame lenses here can also cover an APS-C sensor of the same mount.
const cameras = [
  ['a74','E','α7 IV','α7',3300,12999],
  ['r62','RF','EOS R6 Mark II','EOS R',2420,13499],
  ['xt5','X','X-T5','X-T',4020,10990],
  ['z63','Z','Z6 III','Z',2450,14999],
  ['a7c','E','α7C II','α7C',3300,11799],
  ['zf','Z','Z f','Z f',2450,11999],
  ['r5','RF','EOS R5 Mark II','EOS R',4500,23899],
  ['s52','L','LUMIX S5 II','LUMIX S',2420,8699],
  ['xs20','X','X-S20','X-S',2610,8399],
  ['a67','E','α6700','α6000',2600,8299],
  ['z8','Z','Z8','Z',4570,21899],
  ['r8','RF','EOS R8','EOS R',2420,7999],
  ['xm5','X','X-M5','X-M',2610,5890],
  ['s9','L','LUMIX S9','LUMIX S',2420,7699],
  ['em','M43','OM-1 Mark II','OM',2040,12899],
  ['om5','M43','OM-5','OM',2040,5999]
]
const lenses = [
  ['fe24','E','FE 24-70mm F2.8 GM II','FE GM','变焦',12899],
  ['rf50','RF','RF 50mm F1.8 STM','RF','定焦',1299],
  ['xf35','X','XF 35mm F1.4 R','XF','定焦',3390],
  ['z24','Z','Z 24-70mm F4 S','Z S','变焦',3999],
  ['fe50','E','FE 50mm F1.8','FE','定焦',1399],
  ['rf24','RF','RF 24-70mm F2.8 L IS USM','RF L','变焦',13699],
  ['xf16','X','XF 16-50mm F2.8-4.8 R LM WR','XF','变焦',4290],
  ['z50','Z','Z 50mm F1.8 S','Z S','定焦',3299],
  ['l20','L','S 20-60mm F3.5-5.6','LUMIX S','变焦',2099],
  ['l50','L','S 50mm F1.8','LUMIX S','定焦',1799],
  ['m12','M43','12-40mm F2.8 PRO II','M.ZUIKO','变焦',5199],
  ['m17','M43','17mm F1.8 II','M.ZUIKO','定焦',2699]
]

export const catalog = [...cameras,...lenses].map(([id,mount,model,series,value,base])=>{
  const [brand,en] = brands[mount]
  const camera = typeof value === 'number'
  const format = mount === 'M43' ? 'M4/3' : mount === 'X' || id === 'a67' ? 'APS-C' : '全画幅'
  const spec = camera ? value + '万像素' : value
  return { id, brand, en, mount, model, series, camera, format, spec, base }
})
