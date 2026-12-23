import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './catalog.js'
import {
  alphaAlias, evaluate, fallbackSearchTerms, keys, mergeListings, priorityOrder, rankCandidates,
  readJdSearch, readTbSearch, renderCandidatesMd, resolveChoice, searchTerms
} from './candidates.js'

const byId = Object.fromEntries(catalog.map(p => [p.id, p]))
const row = (title, price = 9999, external = 'ext-1') => ({ external, title, price, shop: '店铺', url: '' })
const scored = (id, title, price) => evaluate(byId[id], row(title, price))
const tbJson = rows => ({ tbk_dg_material_optional_upgrade_response: { result_list: rows } })
const jdJson = rows => ({
  jd_union_open_goods_query_responce: {
    queryResult: JSON.stringify({ code: 200, data: rows })
  }
})

test('candidate search terms cover Sony aliases, Chinese and English names', () => {
  assert.deepEqual(searchTerms(byId.a7r6), ['索尼 A7R6', '索尼 α7R VI', 'Sony α7R VI'])
  assert.deepEqual(searchTerms(byId.a74), ['索尼 A7M4', '索尼 α7 IV', 'Sony α7 IV'])
  assert.deepEqual(searchTerms(byId.a1m2), ['索尼 A1M2', '索尼 α1 II', 'Sony α1 II'])
  assert.deepEqual(searchTerms(byId.xt5), ['富士 X-T5', 'Fujifilm X-T5'])
  assert.deepEqual(searchTerms(byId.fe24), ['索尼 FE 24-70mm F2.8 GM II', 'Sony FE 24-70mm F2.8 GM II'])
  assert.equal(alphaAlias('Z5 II'), null)
  assert.equal(alphaAlias('α7R VI'), 'A7R6')
  assert.equal(alphaAlias('α7S III'), 'A7S3')
  assert.equal(alphaAlias('RX100 VII'), 'RX100M7')
  assert.equal(alphaAlias('RX100 VA'), 'RX100M5A')
  assert.equal(alphaAlias('ZV-1 II'), 'ZV-1M2')
  assert.equal(searchTerms(byId.a7cr)[0], '索尼 A7CR')
  assert.equal(searchTerms(byId.k1)[0], '宾得 K-1')
  assert.ok(searchTerms(byId.s5).includes('松下 S5'))
  assert.ok(fallbackSearchTerms(byId.m1211).includes('奥林巴斯 12-100mm F4'))
  assert.ok(fallbackSearchTerms(byId.yn5018s).includes('永诺 50mm F1.8'))
  assert.ok(fallbackSearchTerms(byId.zy50095).includes('中一 50mm F0.95 III'))
  assert.ok(fallbackSearchTerms(byId.s1m2).includes('松下 S1M2'))
})

test('model keys tolerate spacing, slash aperture and Roman numerals', () => {
  assert.ok(keys('FE 24-70/2.8 GM II').has('fe24702.8gm2'))
  assert.ok(keys('FE 24-70mm F2.8 GM II').has('fe2470f2.8gm2'))
  assert.ok(keys('FE 24-70/2.8 GM 2').has('fe24702.8gm2'))
  assert.ok(keys('Z6III').has('z63'))
  assert.ok(keys('Z6 III').has('z63'))
  assert.ok(keys('EOS R5 MarkII').has('eosr5mark2'))
  assert.ok(keys('XCD 38mm F2.5V').has('xcd38f2.55'))
})

test('token boundaries allow specs right after the model but not longer model names', () => {
  assert.ok(scored('a74', '索尼 A7M4 28-70 套机', 15999).candidate)
  assert.ok(scored('xt5', '富士 X-T5 16-50 套机', 12990).candidate)
  assert.deepEqual(scored('xt5', '富士 X-T50 单机身', 7999), { rejected: '型号不符' })
  assert.ok(scored('z52', '尼康 Z5 II 24-70 套机', 15999).candidate)
  assert.deepEqual(scored('z5', '尼康 Z5II 单机身', 9999), { rejected: '型号不符' })
  assert.deepEqual(scored('z5', '尼康 Z5 II 全画幅微单 单机身', 10999), { rejected: '型号不符' })
  assert.deepEqual(scored('z5', '尼康 Z5IIC 微单相机', 10999), { rejected: '型号不符' })
  assert.deepEqual(scored('r8', '佳能 EOS R8 Mark II 全画幅微单相机', 9999), { rejected: '型号不符' })
  assert.deepEqual(scored('r8', '佳能 EOS R8 二代 全画幅微单相机', 9999), { rejected: '型号不符' })
  assert.ok(scored('r8', 'Canon/佳能相机 EOS R8全幅微单相机 5轴防抖', 8699).candidate)
  assert.deepEqual(scored('r5orig', '佳能 EOS R5 C 8K专业摄像机', 25500), { rejected: '型号不符' })
  assert.deepEqual(scored('r5orig', '佳能 EOS R5 Mark II 全画幅微单', 23000), { rejected: '型号不符' })
  assert.deepEqual(scored('eosr', '佳能 EOS R8 全画幅微单', 8699), { rejected: '型号不符' })
  assert.deepEqual(scored('a7c1', '索尼 A7C II 全画幅微单', 13999), { rejected: '型号不符' })
  assert.deepEqual(scored('a7c1', '索尼 A7CR 全画幅微单', 18999), { rejected: '型号不符' })
  assert.ok(scored('s5', '松下 LUMIX S5 L卡口 全画幅微单相机', 7999).candidate)
  assert.deepEqual(scored('zv1', '索尼 ZV-1F 便携Vlog卡片机', 3299), { rejected: '型号不符' })
  assert.deepEqual(scored('zv1', '索尼 ZV-1 II 便携Vlog相机', 5299), { rejected: '型号不符' })
  assert.ok(scored('rx100m7', '索尼 DSC-RX100M7 黑卡7 便携数码相机', 8999).candidate)
})

test('current generation matches while neighbours and other brands do not', () => {
  assert.equal(scored('a7r6', '索尼（SONY）Alpha 7R VI 全画幅微单相机 单机身 国行', 24999).candidate.score, 78)
  assert.deepEqual(scored('a7r6', '索尼 A7R V 全画幅微单相机 单机身', 18999), { rejected: '型号不符' })
  assert.equal(scored('a74', '索尼 A7M4 全画幅微单相机 单机身', 12999).candidate.score, 70)
  assert.ok(scored('a74', '索尼 A7 IV 全画幅微单相机 单机身', 12999).candidate)
  assert.deepEqual(scored('a74', '索尼 A7M3 单机身', 8999), { rejected: '型号不符' })
  assert.deepEqual(scored('r5', '佳能 EOS R5 Mark III 单机身', 25999), { rejected: '型号不符' })
  assert.ok(scored('r5', '佳能 EOS R5 MarkII 单机身', 25999).candidate)
  assert.ok(scored('z63', '尼康 Z6III 全画幅微单 单机身', 13999).candidate)
  assert.ok(scored('z63', '尼康 Z6 III 全画幅微单 单机身', 13999).candidate)
  assert.deepEqual(scored('z63', '尼康 Z6 II 单机身', 8999), { rejected: '型号不符' })
  assert.deepEqual(scored('xt5', '富士 X-T50 微单相机 单机身', 7999), { rejected: '型号不符' })
  assert.deepEqual(scored('fe24', '索尼 FE 24-105mm F4 G OSS 镜头', 8299), { rejected: '型号不符' })
  assert.ok(scored('fe24', '索尼 FE 24-70/2.8 GM II 镜头', 12899).candidate)
  assert.ok(scored('hxcd38', '哈苏 XCD 38mm F2.5V 镜头', 24900).candidate)
  assert.deepEqual(scored('tt5014', '七工匠 50mm F1.4 镜头', 990), { rejected: '品牌不符' })
  assert.ok(scored('tt5014', '铭匠 50mm F1.4 镜头', 990).candidate)
})

test('lens suffix omission falls back to numeric core without cross-mount or range errors', () => {
  const gf = scored('gf45100', '富士 GF 45-100mm F4 镜头', 15990).candidate
  assert.equal(gf.score, 55)
  assert.deepEqual(gf.flags, ['后缀省略'])
  assert.ok(scored('fe24105g', '索尼 FE 24-105mm F4 镜头', 8299).candidate)
  assert.deepEqual(scored('fe24105g', '佳能 RF 24-105mm F4-7.1 IS STM 镜头', 2999), { rejected: '品牌不符' })
  const rf = byId.rf24105
  assert.deepEqual(evaluate(rf, row('佳能 RF 24-105mm F4-7.1 IS STM 镜头', 2999)), { rejected: '型号不符' })
  assert.ok(evaluate(rf, row('佳能 RF 24-105mm F4 L IS USM 镜头', 8999)).candidate)
  assert.deepEqual(scored('fe50', '索尼 E 50mm F1.8 OSS 镜头', 1699), { rejected: '型号不符' })
  assert.ok(scored('fe50', '索尼 FE 50mm F1.8 镜头', 1399).candidate)
  assert.ok(scored('lw100', '老蛙 FF 100mm F2.8 CA-Dreamer Macro 2X 镜头', 3280).candidate)
  assert.ok(scored('mk85t21', '美科 MK 85mm T2.1 电影镜头', 5880).candidate)
  assert.deepEqual(scored('mk85t21', '美科 MK 85mm T1.5 电影镜头', 3880), { rejected: '型号不符' })
  assert.ok(scored('lw10', '老蛙 10mm F4 饼干广角微单镜头', 1999).candidate)
  assert.ok(scored('zy50095', '中一 50mm F0.95 三代 全画幅镜头', 2800).candidate)
  assert.ok(scored('m1211', '奥林巴斯 12-100mm F4 PRO 镜头', 7999).candidate)
})

test('suspicious titles get rejected or flagged below clean single-body offers', () => {
  assert.deepEqual(scored('a74', '索尼 A7M4 单机身 二手 99新', 6000), { rejected: '排除词：二手' })
  assert.deepEqual(scored('z5iic', 'JJC 适用尼康MC-DC2快门线单反相机Z5IIC', 43), { rejected: '排除词：快门线' })
  assert.deepEqual(scored('r3', 'BR-E1蓝牙遥控器适用佳能EOS R3微单相机', 99), { rejected: '排除词：遥控器' })
  assert.deepEqual(scored('a1', '日本直邮索尼目镜罩 FDA-EP21（兼容 α1 IIα1）', 302), { rejected: '排除词：目镜罩' })
  assert.deepEqual(scored('r3', '佳能EL-5原装闪光灯EOS R3微单相机外接原厂', 284), { rejected: '排除词：闪光灯' })
  assert.deepEqual(scored('r6v', 'TILTA铁头兔笼适用佳能R6 V相机拓展框', 61.3), { rejected: '排除词：兔笼' })
  assert.deepEqual(scored('zve1', '适用索尼ZV-E1相机防水壳海蛙潜水壳', 5467), { rejected: '排除词：防水壳' })
  assert.deepEqual(scored('r3', '适用佳能EOS R3原厂相机背带', 1200), { rejected: '疑似配件：适用型号' })
  assert.deepEqual(scored('sfp', '七工匠af50mmF1.8自动对焦镜头适用L卡口适马fp/徕卡SL2', 1090), { rejected: '疑似配件：适用型号' })
  assert.deepEqual(scored('a9m2', 'Sony/索尼 HT-A9M2 无线家庭影院电视回音壁音响', 5999), { rejected: '排除词：回音壁' })
  assert.deepEqual(scored('xe5', '富士X-E5微单相机国行98新', 6800), { rejected: '排除词：二手/非全新' })
  assert.deepEqual(evaluate(byId.sbf, { external: 'u1', title: '适马BF单机身 国行', price: 9999, shop: '某二手店', url: '' }), { rejected: '排除词：二手/非全新' })
  assert.deepEqual(scored('r3', '佳能 EOS R3 单机身', 500), { rejected: '价格异常偏低' })
  assert.match(scored('a74', 'SONY/索尼A7M5/A7M4/A7C2全画幅微单相机', 16999).candidate.flags.join(), /多型号汇总/)
  assert.deepEqual(scored('fe24', '适用于索尼FE 24-70mm F2.8 GM II遮光罩', 99), { rejected: '疑似配件：遮光罩' })
  assert.deepEqual(scored('fe24', '索尼 FE 24-70mm F2.8 GM II 镜头', 300), { rejected: '价格异常偏低' })
  assert.match(scored('fe24', '索尼 FE 24-70mm F2.8 GM II 镜头', 7000).candidate.flags.join(), /价格明显偏低/)
  assert.match(scored('fe24', '索尼 FE 24-70mm F2.8 GM II 镜头 送UV镜', 12899).candidate.flags.join(), /含配件词/)
  assert.match(scored('a74', '索尼 A7M4 港版 单机身', 12999).candidate.flags.join(), /非国行/)
  assert.ok(!scored('a74', '索尼 A7M4 港版 单机身', 12999).candidate.flags.includes('国行'))

  const rows = [
    row('索尼 A7M4 全画幅微单相机 套机 含28-70镜头', 15999, 'kit'),
    row('索尼 A7M4 全画幅微单相机 单机身 国行', 12999, 'body'),
    row('索尼 A7M4 单机身 二手', 7000, 'used'),
    row('索尼 A7M4 单机身 港版', 10999, 'hk'),
    row('索尼 A7M4 单机身 港版 重复', 10999, 'hk')
  ]
  const { candidates, rejected } = rankCandidates(byId.a74, rows, 5)
  assert.equal(candidates[0].external, 'body')
  assert.deepEqual(candidates.map(c => c.external), ['body', 'hk', 'kit'])
  assert.equal(rejected, 1)
  assert.equal(candidates.find(c => c.external === 'kit').flags.includes('套机'), true)
})

test('search response parsers read both gateways and surface API errors', () => {
  const tb = readTbSearch(tbJson([
    { item_id: 'q0xW-abc', zk_final_price: '24999.00', item_basic_info: { title: ' 索尼 A7R6 单机身 ', shop_title: '索尼旗舰店' } },
    { item_basic_info: { title: '缺少 item_id 的行' } }
  ]))
  assert.equal(tb.length, 1)
  assert.deepEqual(tb[0], {
    external: 'q0xW-abc', title: '索尼 A7R6 单机身', shop: '索尼旗舰店',
    price: 24999, url: 'https://uland.taobao.com/item/edetail?id=q0xW-abc'
  })
  assert.throws(() => readTbSearch({ error_response: { sub_code: 'isv.permission-api-package-limit', sub_msg: 'scope ids is 381' } }),
    /淘宝接口报错.*scope ids is 381/)
  assert.deepEqual(readTbSearch({ error_response: { code: 15, sub_code: '50001', sub_msg: '无结果' } }), [])

  const tbNested = readTbSearch({
    tbk_dg_material_optional_upgrade_response: {
      result_list: {
        map_data: [{
          item_id: 'YvxA-36o5',
          price_promotion_info: { zk_final_price: '15899' },
          item_basic_info: { title: '索尼 A7M4 单机身', shop_title: '自营店' }
        }]
      }
    }
  })
  assert.equal(tbNested.length, 1)
  assert.equal(tbNested[0].price, 15899)
  assert.deepEqual(readTbSearch({ tbk_dg_material_optional_upgrade_response: { result_list: {} } }), [])

  const jd = readJdSearch(jdJson([
    { skuId: 100012043978, skuName: '索尼 A7M4 单机身', priceInfo: { price: 12999 }, shopInfo: { shopName: '京东自营' } }
  ]))
  assert.deepEqual(jd[0], {
    external: '100012043978', title: '索尼 A7M4 单机身', shop: '京东自营',
    price: 12999, url: 'https://item.jd.com/100012043978.html'
  })
  assert.throws(() => readJdSearch({ jd_union_open_goods_query_responce: { queryResult: '{"code":402,"message":"无权限"}' } }),
    /京东接口报错.*无权限/)
  assert.throws(() => readJdSearch({ error_response: { code: '19', zh_desc: '缺少 access_token' } }), /access_token/)
})

test('choices resolve by index or ID and merge into listings.json with validation', () => {
  const entry = {
    query: '索尼 A7M4',
    candidates: [
      { external: 'tb-item-0', title: 'A', shop: '店', price: 12999, url: '', score: 80, flags: [] },
      { external: 'tb-item-1', title: 'B', shop: '店', price: 12000, url: '', score: 70, flags: [] }
    ]
  }
  assert.equal(resolveChoice(entry, 0).external, 'tb-item-0')
  assert.equal(resolveChoice(entry, 'tb-item-1').external, 'tb-item-1')
  assert.equal(resolveChoice(entry, false), null)
  assert.equal(resolveChoice(entry, null), null)
  assert.throws(() => resolveChoice(entry, 5), /候选 #5 不存在/)
  assert.throws(() => resolveChoice(entry, 'nope'), /找不到商品 nope/)

  const existing = { xt5: { tb: 'existing-tb' } }
  const merged = mergeListings(existing, { a74: { tb: 'tb-item-0', jd: '100012043978' } })
  assert.deepEqual(merged, { xt5: { tb: 'existing-tb' }, a74: { tb: 'tb-item-0', jd: '100012043978' } })
  assert.equal(existing.a74, undefined)
  assert.throws(() => mergeListings(existing, { a74: { jd: 'not-a-sku' } }), /商品标识无效或重复/)
  assert.throws(() => mergeListings({}, { unknown: { tb: 'x' } }), /未知器材/)
})

test('priority order puts mainstream full-frame first and niche gear last', () => {
  const ordered = priorityOrder(catalog)
  assert.equal(ordered.length, catalog.length)
  assert.equal(new Set(ordered.map(x => x.p.id)).size, catalog.length)
  const pos = id => ordered.findIndex(x => x.p.id === id)
  assert.equal(ordered[pos('a7r6')].tier, 'T1')
  assert.equal(ordered[pos('fe24')].tier, 'T1')
  assert.equal(ordered[pos('xt5')].tier, 'T2')
  assert.equal(ordered[pos('by1628')].tier, 'T3')
  assert.equal(ordered[pos('hxcd38')].tier, 'T4')
  assert.ok(pos('a7r6') < pos('xt5'))
  assert.ok(pos('xt5') < pos('by1628'))
  assert.ok(pos('by1628') < pos('hxcd38'))
})

test('markdown report lists candidates with choice indexes and links', () => {
  const md = renderCandidatesMd({
    updatedAt: '2026-12-21 16:00:00',
    items: {
      a74: {
        name: '索尼 α7 IV', kind: '机身', tier: 'T1',
        tb: { query: '索尼 A7M4', choice: null, rejected: 3, candidates: [
          { external: 'e1', title: '索尼 A7M4 单机身', shop: '旗舰店', price: 12999, score: 80, flags: ['单机身'], url: 'https://example.test/e1' }
        ] },
        jd: { query: '索尼 A7M4', choice: null, rejected: 0, candidates: [] }
      }
    }
  })
  assert.match(md, /#0/)
  assert.match(md, /索尼 α7 IV/)
  assert.match(md, /https:\/\/example\.test\/e1/)
  assert.match(md, /过滤 3 个/)
  assert.match(md, /暂无合格候选/)
})
