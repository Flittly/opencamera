import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './catalog.js'
import {
  MAX_COMPARE, visibleSlotCount, addCompareItem, removeCompareItem, replaceCompareItem,
  normalizeCompareState, compareRows, parseAperture, parseFocal, parsePixels
} from './public/compare.js'

const find = id => catalog.find(p => p.id === id)

test('compare state supports up to 4 cameras and 4 lenses independently', () => {
  assert.equal(MAX_COMPARE, 4)
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(visibleSlotCount), [2, 2, 2, 3, 4, 4])
  let state = normalizeCompareState({})
  for (const id of ['a74', 'r62', 'z63', 's52']) {
    const res = addCompareItem(state, find(id))
    assert.equal(res.added, true)
    state = res.state
  }
  assert.deepEqual(state.camera, ['a74', 'r62', 'z63', 's52'])

  // 5th camera is rejected cleanly
  const overflow = addCompareItem(state, find('xt5'))
  assert.equal(overflow.added, false)
  assert.equal(overflow.reason, 'full')
  assert.equal(overflow.state.camera.length, 4)

  // Duplicate camera is not added again
  const dup = addCompareItem(state, find('r62'))
  assert.equal(dup.added, false)
  assert.equal(dup.reason, 'duplicate')

  // Lenses have their own separate 4-slot queue
  for (const id of ['fe24', 'rf24', 'z2470s', 'l2470']) {
    const res = addCompareItem(state, find(id))
    assert.equal(res.added, true)
    state = res.state
  }
  assert.equal(state.mode, 'lens')
  assert.equal(state.lens.length, 4)
  assert.equal(state.camera.length, 4)

  // Replace slot and swap existing slot
  state = replaceCompareItem(state, 1, find('rf50l'))
  assert.equal(state.lens[1], 'rf50l')
  state = replaceCompareItem(state, 0, find('l2470'))
  assert.deepEqual(state.lens, ['l2470', 'rf50l', 'z2470s', 'fe24'])

  // Remove item and normalize invalid/overflow input
  state = removeCompareItem(state, 'rf50l', false)
  assert.deepEqual(state.lens, ['l2470', 'z2470s', 'fe24'])

  const normalized = normalizeCompareState(
    { mode: 'camera', camera: ['a74', 'a74', 'bad', 'r62', 'z63', 's52', 'xt5'] },
    id => Boolean(find(id))
  )
  assert.deepEqual(normalized.camera, ['a74', 'r62', 'z63', 's52'])
})

test('camera comparison rows highlight lowest price, highest pixels, lightest weight and differences', () => {
  const items = [
    { ...find('a74'), displayPrice: 1299900, offers: { tb: { cents: 1299900, at: Date.now() } }, tier: 'S' },
    { ...find('r5'), displayPrice: 2389900, offers: { tb: { cents: 2389900, at: Date.now() } }, tier: 'SS' },
    { ...find('r7'), displayPrice: 950000, offers: { tb: { cents: 950000, at: Date.now() } }, tier: 'A' },
    { ...find('xt5'), displayPrice: 1099000, offers: { tb: { cents: 1099000, at: Date.now() } }, tier: 'S' }
  ]
  const rows = compareRows(items, true)
  const byKey = Object.fromEntries(rows.map(r => [r.key, r]))

  assert.deepEqual([...byKey.price.best], [2]) // r7 is cheapest
  assert.deepEqual([...byKey.mp.best], [1]) // r5 has 4500万像素
  assert.deepEqual([...byKey.weight.best], [3]) // xt5 is 476g (lightest)
  assert.equal(byKey.kind.diff, false) // all 4 are 无反
  assert.equal(byKey.format.diff, true) // 全画幅 vs APS-C
  assert.deepEqual([...byKey.format.best], [0, 1]) // full-frame beats APS-C
  assert.equal(parsePixels(items[1]), 4500)
})

test('lens comparison rows identify widest aperture, mount separation and zoom ratios', () => {
  const items = [
    { ...find('rf50l'), displayPrice: 1499900, offers: {} },
    { ...find('rf50'), displayPrice: 129900, offers: {} },
    { ...find('rfs1815'), displayPrice: 399900, offers: {} },
    { ...find('sr7512'), displayPrice: 203900, offers: {} }
  ]
  assert.equal(parseAperture('F1.2'), 1.2)
  assert.equal(parseAperture('F3.5-6.3'), 3.5)
  assert.equal(parseAperture('T1.2'), 1.2)
  assert.deepEqual(parseFocal('18–150 mm'), [18, 150])

  const rows = compareRows(items, false)
  const byKey = Object.fromEntries(rows.map(r => [r.key, r]))

  assert.deepEqual([...byKey.price.best], [1]) // rf50 cheapest
  assert.deepEqual([...byKey.aperture.best], [0, 3]) // F1.2 and T1.2 tie for widest
  assert.equal(byKey.mount.diff, true) // RF vs RF-S vs E
  assert.match(byKey.focal.values[2], /18–150 mm.*8\.3×/)
})

test('fixed-lens compact cameras expose built-in lens row and sensor ranking in compare', () => {
  const items = [
    { ...find('rx100m7'), displayPrice: 899900, offers: {} },
    { ...find('zv1m2'), displayPrice: 529900, offers: {} },
    { ...find('a67'), displayPrice: 829900, offers: {} }
  ]
  const rows = compareRows(items, true)
  const byKey = Object.fromEntries(rows.map(r => [r.key, r]))
  assert.equal(byKey.lens.values[0], '24–200 mm F2.8-4.5')
  assert.equal(byKey.lens.values[2], '可换镜头')
  assert.deepEqual([...byKey.format.best], [2]) // APS-C > 1英寸
})
