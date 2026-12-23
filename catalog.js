import { readFileSync } from 'node:fs'
import sonyCanon from './camera-notes/sony-canon.js'
import nikonFuji from './camera-notes/nikon-fuji.js'
import others from './camera-notes/others.js'
import scenes from './camera-notes/scenes.js'
import lensNotes from './lens-notes/profiles.js'
import lensScenes from './lens-notes/scenes.js'

const notes = { ...sonyCanon, ...nikonFuji, ...others }

const brands = {
  sigma: ['适马', 'Sigma'],
  sony: ['索尼', 'Sony'], canon: ['佳能', 'Canon'], nikon: ['尼康', 'Nikon'],
  fuji: ['富士', 'Fujifilm'], panasonic: ['松下', 'Panasonic'], om: ['奥之心', 'OM SYSTEM'],
  olympus: ['奥林巴斯', 'Olympus'], leica: ['徕卡', 'Leica'], hasselblad: ['哈苏', 'Hasselblad'], ricoh: ['理光', 'RICOH'],
  viltrox: ['唯卓仕', 'VILTROX'], yongnuo: ['永诺', 'YONGNUO'],
  laowa: ['老蛙', 'LAOWA'], ttartisan: ['铭匠', 'TTArtisan'],
  '7artisans': ['七工匠', '7Artisans'], sirui: ['思锐', 'SIRUI'],
  meike: ['美科', 'MEIKE'], zhongyi: ['中一光学', 'ZHONGYI'],
  brightinstar: ['星曜', 'Brightin Star'], astrhori: ['岩石星', 'AstrHori']
}

// Each group shares a mount and sensor/coverage format.
// Lenses: [id, model, series, zoom/prime, legacy reference price in yuan; not used for live quotes]
const groups = [
  { mount: 'E', brand: 'sony', format: '全画幅', lenses: [
    ['fe24', 'FE 24-70mm F2.8 GM II', 'FE GM', '变焦', 12899],
    ['fe50', 'FE 50mm F1.8', 'FE', '定焦', 1399],
    ['fe70gm2', 'FE 70-200mm F2.8 GM OSS II', 'FE GM', '变焦', 18999],
    ['fe24105g', 'FE 24-105mm F4 G OSS', 'FE G', '变焦', 8299],
    ['fe1635g2', 'FE 16-35mm F2.8 GM II', 'FE GM', '变焦', 15999],
    ['fe85gm2', 'FE 85mm F1.4 GM II', 'FE GM', '定焦', 13999],
    ['fe35gm', 'FE 35mm F1.4 GM', 'FE GM', '定焦', 8999],
    ['fe2006g', 'FE 200-600mm F5.6-6.3 G OSS', 'FE G', '变焦', 12999],
    ['fe90', 'FE 90mm F2.8 Macro G OSS', 'FE G', '定焦', 6999]
  ] },
  { mount: 'E', brand: 'sony', format: 'APS-C', lenses: [
    ['e1655g', 'E 16-55mm F2.8 G', 'E G', '变焦', 6999],
    ['e15g', 'E 15mm F1.4 G', 'E G', '定焦', 4699],
    ['e70350g', 'E 70-350mm F4.5-6.3 G OSS', 'E G', '变焦', 6499]
  ] },
  { mount: 'RF', brand: 'canon', format: '全画幅', lenses: [
    ['rf24', 'RF 24-70mm F2.8 L IS USM', 'RF L', '变焦', 13699],
    ['rf50', 'RF 50mm F1.8 STM', 'RF', '定焦', 1299],
    ['rf24105', 'RF 24-105mm F4 L IS USM', 'RF L', '变焦', 8999],
    ['rf1535', 'RF 15-35mm F2.8 L IS USM', 'RF L', '变焦', 15999],
    ['rf70200', 'RF 70-200mm F2.8 L IS USM', 'RF L', '变焦', 18999],
    ['rf85', 'RF 85mm F2 MACRO IS STM', 'RF', '定焦', 4299],
    ['rf35', 'RF 35mm F1.8 MACRO IS STM', 'RF', '定焦', 3499],
    ['rf50l', 'RF 50mm F1.2 L USM', 'RF L', '定焦', 14999],
    ['rf16', 'RF 16mm F2.8 STM', 'RF', '定焦', 1699]
  ] },
  { mount: 'RF-S', brand: 'canon', format: 'APS-C', lenses: [
    ['rfs1815', 'RF-S 18-150mm F3.5-6.3 IS STM', 'RF-S', '变焦', 3999],
    ['rfs1018', 'RF-S 10-18mm F4.5-6.3 IS STM', 'RF-S', '变焦', 2399],
    ['rfs5521', 'RF-S 55-210mm F5-7.1 IS STM', 'RF-S', '变焦', 2199]
  ] },
  { mount: 'Z', brand: 'nikon', format: '全画幅', lenses: [
    ['z24', 'Z 24-70mm F4 S', 'Z S', '变焦', 3999],
    ['z50', 'Z 50mm F1.8 S', 'Z S', '定焦', 3299],
    ['z2470s', 'Z 24-70mm F2.8 S', 'Z S', '变焦', 13999],
    ['z70200', 'Z 70-200mm F2.8 VR S', 'Z S', '变焦', 15999],
    ['z24120', 'Z 24-120mm F4 S', 'Z S', '变焦', 7499],
    ['z1424', 'Z 14-24mm F2.8 S', 'Z S', '变焦', 14999],
    ['z85', 'Z 85mm F1.8 S', 'Z S', '定焦', 4999],
    ['z35', 'Z 35mm F1.8 S', 'Z S', '定焦', 4499],
    ['z40', 'Z 40mm F2', 'Z', '定焦', 1699]
  ] },
  { mount: 'Z', brand: 'nikon', format: 'APS-C', lenses: [
    ['zdx1650', 'Z DX 16-50mm F3.5-6.3 VR', 'Z DX', '变焦', 1799],
    ['zdx5025', 'Z DX 50-250mm F4.5-6.3 VR', 'Z DX', '变焦', 2399],
    ['zdx24', 'Z DX 24mm F1.7', 'Z DX', '定焦', 2199]
  ] },
  { mount: 'X', brand: 'fuji', format: 'APS-C', lenses: [
    ['xf16', 'XF 16-50mm F2.8-4.8 R LM WR', 'XF', '变焦', 4290],
    ['xf35', 'XF 35mm F1.4 R', 'XF', '定焦', 3390],
    ['xf1655', 'XF 16-55mm F2.8 R LM WR II', 'XF', '变焦', 8990],
    ['xf5014', 'XF 50-140mm F2.8 R LM OIS WR', 'XF', '变焦', 10990],
    ['xf7030', 'XF 70-300mm F4-5.6 R LM OIS WR', 'XF', '变焦', 5390],
    ['xf23', 'XF 23mm F1.4 R LM WR', 'XF', '定焦', 5690],
    ['xf56', 'XF 56mm F1.2 R WR', 'XF', '定焦', 7690],
    ['xf33', 'XF 33mm F1.4 R LM WR', 'XF', '定焦', 5690],
    ['xf1024', 'XF 10-24mm F4 R OIS WR', 'XF', '变焦', 6990],
    ['xf90', 'XF 90mm F2 R LM WR', 'XF', '定焦', 6490]
  ] },
  { mount: 'G', brand: 'fuji', format: '中画幅', lenses: [
    ['gf3570', 'GF 35-70mm F4.5-5.6 WR', 'GF', '变焦', 4499],
    ['gf3264', 'GF 32-64mm F4 R LM WR', 'GF', '变焦', 15990],
    ['gf45100', 'GF 45-100mm F4 R LM OIS WR', 'GF', '变焦', 15990],
    ['gf110', 'GF 110mm F2 R LM WR', 'GF', '定焦', 19990],
    ['gf23', 'GF 23mm F4 R LM WR', 'GF', '定焦', 18990]
  ] },
  { mount: 'L', brand: 'panasonic', format: '全画幅', lenses: [
    ['l20', 'S 20-60mm F3.5-5.6', 'LUMIX S', '变焦', 2099],
    ['l50', 'S 50mm F1.8', 'LUMIX S', '定焦', 1799],
    ['l2470', 'S PRO 24-70mm F2.8', 'LUMIX S', '变焦', 11999],
    ['l70200', 'S PRO 70-200mm F2.8 O.I.S.', 'LUMIX S', '变焦', 18999],
    ['l24105', 'S 24-105mm F4 MACRO O.I.S.', 'LUMIX S', '变焦', 7999],
    ['l85', 'S 85mm F1.8', 'LUMIX S', '定焦', 3699],
    ['l35', 'S 35mm F1.8', 'LUMIX S', '定焦', 3699],
    ['l100', 'S 100mm F2.8 MACRO', 'LUMIX S', '定焦', 7499],
    ['l2820', 'S 28-200mm F4-7.1 MACRO O.I.S.', 'LUMIX S', '变焦', 6999]
  ] },
  { mount: 'M43', brand: 'panasonic', format: 'M4/3', lenses: [
    ['g1235', 'G X VARIO 12-35mm F2.8 II ASPH. POWER O.I.S.', 'LUMIX G', '变焦', 4599],
    ['g25', 'G 25mm F1.7 ASPH.', 'LUMIX G', '定焦', 1499],
    ['g1414', 'G VARIO 14-140mm F3.5-5.6 II ASPH. POWER O.I.S.', 'LUMIX G', '变焦', 3999]
  ] },
  { mount: 'M43', brand: 'om', format: 'M4/3', lenses: [
    ['m12', '12-40mm F2.8 PRO II', 'M.ZUIKO', '变焦', 5199],
    ['m17', '17mm F1.8 II', 'M.ZUIKO', '定焦', 2699],
    ['m1245', '12-45mm F4 PRO', 'M.ZUIKO', '变焦', 4699],
    ['m40150', '40-150mm F2.8 PRO', 'M.ZUIKO', '变焦', 10999],
    ['m300', '300mm F4 IS PRO', 'M.ZUIKO', '定焦', 15999],
    ['m45', '45mm F1.8', 'M.ZUIKO', '定焦', 2199],
    ['m25', '25mm F1.8 II', 'M.ZUIKO', '定焦', 2699],
    ['m714', '7-14mm F2.8 PRO', 'M.ZUIKO', '变焦', 8499],
    ['m1211', '12-100mm F4 IS PRO', 'M.ZUIKO', '变焦', 8499]
  ] },
  { mount: 'M', brand: 'leica', format: '全画幅', lenses: [
    ['lcms35', 'Summilux-M 35mm F1.4 ASPH', 'Summilux-M', '定焦', 41100],
    ['lcn50', 'Noctilux-M 50mm F1.2 ASPH', 'Noctilux-M', '定焦', 55800],
    ['lca50', 'APO-Summicron-M 50mm F2 ASPH', 'APO-Summicron-M', '定焦', 62000],
    ['lcs90', 'Summarit-M 90mm F2.4 ASPH', 'Summarit-M', '定焦', 14860],
    ['lcse21', 'Super-Elmar-M 21mm F3.4 ASPH', 'Super-Elmar-M', '定焦', 23000]
  ] },
  { mount: 'L', brand: 'leica', format: '全画幅', lenses: [
    ['lcl2490', 'Vario-Elmarit-SL 24-90mm F2.8-4 ASPH', 'Vario-Elmarit-SL', '变焦', 36848],
    ['lcl1635', 'Super-Vario-Elmar-SL 16-35mm F3.5-4.5 ASPH', 'Super-Vario-Elmar-SL', '变焦', 40278],
    ['lca35', 'APO-Summicron-SL 35mm F2 ASPH', 'APO-Summicron-SL', '定焦', 39630],
    ['lca75', 'APO-Summicron-SL 75mm F2 ASPH', 'APO-Summicron-SL', '定焦', 36900],
    ['lca90', 'APO-Summicron-SL 90mm F2 ASPH', 'APO-Summicron-SL', '定焦', 40200]
  ] },
  { mount: 'XCD', brand: 'hasselblad', format: '中画幅', lenses: [
    ['hxcd21', 'XCD 21mm F4', 'XCD', '定焦', 26900],
    ['hxcd28', 'XCD 28mm F4 P', 'XCD P', '定焦', 11999],
    ['hxcd38', 'XCD 38mm F2.5 V', 'XCD V', '定焦', 24900],
    ['hxcd55', 'XCD 55mm F2.5 V', 'XCD V', '定焦', 24900],
    ['hxcd90', 'XCD 90mm F3.2', 'XCD', '定焦', 25900],
    ['hxz100', 'XCD 35-100mm F2.8-4 E', 'XCD E', '变焦', 36900]
  ] },
  { mount: 'K', brand: 'ricoh', format: '全画幅', lenses: [
    ['rk2470', 'HD PENTAX-D FA 24-70mm F2.8 ED SDM WR', 'PENTAX-D FA', '变焦', 6639],
    ['rk28105', 'HD PENTAX-D FA 28-105mm F3.5-5.6 ED DC WR', 'PENTAX-D FA', '变焦', 3329],
    ['rk70200', 'HD PENTAX-D FA 70-200mm F2.8 ED DC AW', 'PENTAX-D FA', '变焦', 10699],
    ['rkfa43', 'smc PENTAX-FA 43mm F1.9 Limited', 'PENTAX-FA', '定焦', 3559],
    ['rk100m', 'HD PENTAX-D FA MACRO 100mm F2.8 ED AW', 'PENTAX-D FA', '定焦', 2449]
  ] },
  { mount: 'K', brand: 'ricoh', format: 'APS-C', lenses: [
    ['rkda21', 'HD PENTAX-DA 21mm F3.2 AL Limited', 'PENTAX-DA', '定焦', 2789],
    ['rkda35', 'HD PENTAX-DA 35mm F2.8 Macro Limited', 'PENTAX-DA', '定焦', 2750],
    ['rkda50', 'smc PENTAX-DA 50mm F1.8', 'PENTAX-DA', '定焦', 799],
    ['rkda70', 'HD PENTAX-DA 70mm F2.4 Limited', 'PENTAX-DA', '定焦', 2758],
    ['rk6250', 'smc PENTAX-DA* 60-250mm F4 ED [IF] SDM', 'PENTAX-DA*', '变焦', 7300]
  ] },
  // 国产第三方镜头：沿用机身的卡口与画幅，镜头挂在对应卡口/画幅下即可与机身搭配。
  { mount: 'X', brand: 'viltrox', format: 'APS-C', lenses: [
    ['vt5617', 'AF 56mm F1.7 XF', 'AF Air', '定焦', 899],
    ['vt3314', 'AF 33mm F1.4', 'AF', '定焦', 1699]
  ] },
  { mount: 'E', brand: 'viltrox', format: 'APS-C', lenses: [
    ['vt2517', 'AF 25mm F1.7', 'AF Air', '定焦', 899]
  ] },
  { mount: 'Z', brand: 'viltrox', format: 'APS-C', lenses: [
    ['vt1314', 'AF 13mm F1.4', 'AF', '定焦', 2699]
  ] },
  { mount: 'E', brand: 'viltrox', format: '全画幅', lenses: [
    ['vt5018', 'AF 50mm F1.8', 'AF', '定焦', 1899],
    ['vt8518', 'AF 85mm F1.8', 'AF', '定焦', 1780],
    ['vt1618', 'AF 16mm F1.8 FE', 'AF', '定焦', 3499]
  ] },
  { mount: 'E', brand: 'yongnuo', format: '全画幅', lenses: [
    ['yn5018s', 'YN 50mm F1.8S DF DSM', 'YN S', '定焦', 1999],
    ['yn8518s', 'YN 85mm F1.8S DF DSM', 'YN S', '定焦', 1799],
    ['yn3518', 'YN 35mm F2S DF DSM', 'YN S', '定焦', 1499],
    ['yn1628', 'FE 18mm F2.8S DF VCM', 'YN S VCM', '定焦', 1699]
  ] },
  { mount: 'X', brand: 'yongnuo', format: 'APS-C', lenses: [
    ['yn5018x', 'YN 50mm F1.8X DA DSM', 'YN DA', '定焦', 799]
  ] },
  { mount: 'E', brand: 'yongnuo', format: 'APS-C', lenses: [
    ['yn1118', 'YN 11mm F1.8S DA DSM WL', 'YN DA', '定焦', 1888]
  ] },
  { mount: 'M43', brand: 'yongnuo', format: 'M4/3', lenses: [
    ['yn1235', 'YN 12-35mm F2.8-4M', 'YN M', '变焦', 2899]
  ] },
  { mount: 'E', brand: 'laowa', format: '全画幅', lenses: [
    ['lw100', 'FF 100mm F2.8 CA-Dreamer Macro 2X', 'CA-Dreamer', '定焦', 3280],
    ['lw55', 'FF II TS 55mm F2.8 Macro 1X', 'FF II TS', '定焦', 8499]
  ] },
  { mount: 'RF', brand: 'laowa', format: 'APS-C', lenses: [
    ['lw65', 'CF 65mm F2.8 CA-Dreamer Macro 2X', 'CA-Dreamer', '定焦', 2498],
    ['lw10', 'CF 10mm F4.0 Cookie', 'Cookie', '定焦', 1880]
  ] },
  { mount: 'L', brand: 'laowa', format: '全画幅', lenses: [
    ['lw12', 'FF 12mm F2.8 Zero-D', 'Zero-D', '定焦', 5188]
  ] },
  { mount: 'RF', brand: 'laowa', format: '全画幅', lenses: [
    ['lw15', 'FF II 15mm F5.0', 'FF II', '定焦', 2250]
  ] },
  { mount: 'X', brand: 'laowa', format: 'APS-C', lenses: [
    ['lw9', '9mm F2.8 Zero-D', 'Zero-D', '定焦', 2980]
  ] },
  { mount: 'E', brand: 'ttartisan', format: 'APS-C', lenses: [
    ['tt3514', '35mm F1.4', 'MF', '定焦', 365]
  ] },
  { mount: 'X', brand: 'ttartisan', format: 'APS-C', lenses: [
    ['tt2314', '23mm F1.4', 'MF', '定焦', 595],
    ['tt1714', '17mm F1.4', 'MF', '定焦', 630],
    ['tt752', '7.5mm F2 Fisheye', 'MF', '定焦', 690]
  ] },
  { mount: 'L', brand: 'ttartisan', format: '全画幅', lenses: [
    ['tt5014', '50mm F1.4', 'MF', '定焦', 990]
  ] },
  { mount: 'E', brand: 'ttartisan', format: '全画幅', lenses: [
    ['tt1128', '11mm F2.8', 'MF', '定焦', 1390]
  ] },
  { mount: 'RF', brand: 'ttartisan', format: '全画幅', lenses: [
    ['tt90125', '90mm F1.25', 'MF', '定焦', 3100]
  ] },
  { mount: 'E', brand: '7artisans', format: '全画幅', lenses: [
    ['qaf10', '10mm F2.8 Fisheye', 'MF', '定焦', 1590],
    ['qa50105', '50mm F1.05', 'MF', '定焦', 2300]
  ] },
  { mount: 'E', brand: '7artisans', format: 'APS-C', lenses: [
    ['qa1228', '12mm F2.8 II', 'MF', '定焦', 680]
  ] },
  { mount: 'RF', brand: '7artisans', format: 'APS-C', lenses: [
    ['qa6028', '60mm F2.8 Macro II', 'Macro', '定焦', 950]
  ] },
  { mount: 'X', brand: '7artisans', format: 'APS-C', lenses: [
    ['qa3512', '35mm F1.2', 'MF', '定焦', 559]
  ] },
  { mount: 'Z', brand: '7artisans', format: 'APS-C', lenses: [
    ['qa50095', '50mm F0.95', 'MF', '定焦', 969]
  ] },
  { mount: 'M43', brand: '7artisans', format: 'M4/3', lenses: [
    ['qa25095', '25mm F0.95', 'MF', '定焦', 1969]
  ] },
  { mount: 'Z', brand: 'sirui', format: 'APS-C', lenses: [
    ['sr3312', '33mm F1.2', 'Sniper', '定焦', 1999]
  ] },
  { mount: 'E', brand: 'sirui', format: 'APS-C', lenses: [
    ['sr7512', '75mm T1.2', 'Night Walker', '定焦', 2039],
    ['sr5612', '56mm F1.2', 'Sniper', '定焦', 1999]
  ] },
  { mount: 'E', brand: 'sirui', format: '全画幅', lenses: [
    ['sr8514', 'AF 85mm F1.4 FF', 'AURORA', '定焦', 3399]
  ] },
  { mount: 'E', brand: 'meike', format: '全画幅', lenses: [
    ['mk8518', '85mm F1.8 AF', 'AF', '定焦', 1199],
    ['mk85t21', 'MK 85mm T2.1', 'MK Cine', '定焦', 5880]
  ] },
  { mount: 'E', brand: 'meike', format: 'APS-C', lenses: [
    ['mk35095', '35mm F0.95', 'MF', '定焦', 1249]
  ] },
  { mount: 'Z', brand: 'meike', format: '全画幅', lenses: [
    ['mk5021', '50mm F1.2', 'MF', '定焦', 2199]
  ] },
  { mount: 'E', brand: 'zhongyi', format: '全画幅', lenses: [
    ['zy8512', 'Speedmaster 85mm F1.2', 'Speedmaster', '定焦', 3980],
    ['zy50095', 'Speedmaster 50mm F0.95 III', 'Speedmaster', '定焦', 4480]
  ] },
  { mount: 'X', brand: 'zhongyi', format: 'APS-C', lenses: [
    ['zy35095', 'Speedmaster 35mm F0.95 II', 'Speedmaster', '定焦', 2680]
  ] },
  { mount: 'M43', brand: 'zhongyi', format: 'M4/3', lenses: [
    ['zy17095', 'Speedmaster 17mm F0.95', 'Speedmaster', '定焦', 2630]
  ] },
  { mount: 'E', brand: 'brightinstar', format: 'APS-C', lenses: [
    ['by1056', '10mm F5.6 Fisheye', 'MF', '定焦', 299]
  ] },
  { mount: 'X', brand: 'brightinstar', format: 'APS-C', lenses: [
    ['by2518', '25mm F1.8', 'MF', '定焦', 398],
    ['by3512', '35mm F1.2', 'MF', '定焦', 698]
  ] },
  { mount: 'L', brand: 'brightinstar', format: '全画幅', lenses: [
    ['by50095', '50mm F0.95', 'MF', '定焦', 1779],
    ['by1628', '16mm F2.8', 'MF', '定焦', 1449]
  ] },
  { mount: 'RF', brand: 'brightinstar', format: '全画幅', lenses: [
    ['by5518', '55mm F1.8', 'MF', '定焦', 498]
  ] },
  { mount: 'Z', brand: 'astrhori', format: '全画幅', lenses: [
    ['ah502', '50mm F2', 'MF', '定焦', 388]
  ] },
  { mount: 'L', brand: 'astrhori', format: '全画幅', lenses: [
    ['ah85m', '85mm F2.8 Tilt Macro', 'Tilt', '定焦', 1580]
  ] },
  { mount: 'X', brand: 'astrhori', format: 'APS-C', lenses: [
    ['ah25m', '25mm F2.8 Macro 2.0-5.0x', 'Macro', '定焦', 1290]
  ] },
  { mount: 'Z', brand: 'astrhori', format: 'APS-C', lenses: [
    ['ah27', '27mm F2.8 II', 'MF', '定焦', 299]
  ] },
  { mount: 'E', brand: 'astrhori', format: 'APS-C', lenses: [
    ['ah18', '18mm F8 Shift', 'Shift', '定焦', 599]
  ] },
  { mount: 'EF', brand: 'canon', format: '全画幅', lenses: [
    ['ef50', 'EF 50mm F1.8 STM', 'EF', '定焦', 799],
    ['ef2470', 'EF 24-70mm F2.8 L II USM', 'EF L', '变焦', 10999]
  ] },
  { mount: 'EF-M', brand: 'canon', format: 'APS-C', lenses: [
    ['efm22', 'EF-M 22mm F2 STM', 'EF-M', '定焦', 1299],
    ['efm11', 'EF-M 11-22mm F4-5.6 IS STM', 'EF-M', '变焦', 2199]
  ] },
  { mount: 'F', brand: 'nikon', format: '全画幅', lenses: [
    ['f50', 'AF-S NIKKOR 50mm F1.8G', 'AF-S', '定焦', 1299],
    ['f2470g', 'AF-S NIKKOR 24-70mm F2.8G ED', 'AF-S', '变焦', 7999]
  ] }
]

export const cameraFile = new URL('./cameras.json',import.meta.url)

const seriesOrders = Object.fromEntries(
  Object.entries(scenes).map(([b, m]) => [b, Object.keys(m)])
)

function seriesOrder(brand, series) {
  const list = seriesOrders[brand] || []
  const idx = list.indexOf(series)
  if (idx >= 0) return idx
  const m = series.match(/^(.*?)(\d+)$/)
  if (m) {
    const [, prefix, num] = m
    const n = Number(num)
    let lastSmaller = -1, firstLarger = -1
    for (let i = 0; i < list.length; i++) {
      const km = list[i].match(/^(.*?)(\d+)$/)
      if (!km || km[1] !== prefix) continue
      const kn = Number(km[2])
      if (kn < n) lastSmaller = i
      else if (kn > n && firstLarger < 0) firstLarger = i
    }
    if (lastSmaller >= 0) return lastSmaller + 0.5
    if (firstLarger >= 0) return firstLarger - 0.5
  }
  return list.length + 100
}

function bodies() {
  const cameras = JSON.parse(readFileSync(cameraFile,'utf8'))
  return cameras.map(({brand, mp, ...body}) => {
    const [announced, highlight] = notes[body.id] ?? [body.announced, body.highlight]
    const scene = scenes[brand]?.[body.series]
    const fixedLens = body.mount === '固定'
    return {
      ...body, ...toBrand(brand), mp: mp || null, camera: true, fixedLens,
      spec: mp ? mp + '万像素' : (fixedLens ? '固定镜头' : body.mount + ' 卡口'),
      kind: fixedLens ? '卡片机' : ['F', 'EF', 'K'].includes(body.mount) ? '单反' : body.mount === 'M' ? '旁轴' : '无反',
      year: Number((body.date || announced)?.slice(0, 4)) || null,
      seriesOrder: seriesOrder(brand, body.series),
      announced, highlight, scene: scene || 'alps', sceneFallback: !scene
    }
  })
}

const lenses = groups.flatMap(g => g.lenses.map(([id, model, series, spec, base]) => {
    const brand = toBrand(g.brand)
    const [announced, highlight, announcedBy = false] = lensNotes[id]
    // Read only the optical pair, leaving mount suffixes and macro ratios out.
    const [, focal, aperture] = model.match(/(\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)mm ([FT]\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)/)
    return {
      id, ...brand, mount: g.mount, model, series, camera: false,
      format: g.format, spec, base, announced, announcedBy, highlight,
      focalLength: focal.replace('-', '–') + ' mm', aperture,
      scene: lensScenes[brand.en + '|' + series]
    }
  }))
export const catalog = [...bodies(), ...lenses]

export function reloadCameras() {
  catalog.splice(0,catalog.length,...bodies(),...lenses)
}

function toBrand (key) {
  const [brand, en] = brands[key]
  return { brand, en }
}
