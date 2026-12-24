import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from './catalog.js'
import { LANGS, getLang, setLang, t, brandName, seriesName, formatName, kindName, specName, mountLabel, kitTierName } from './public/i18n.js'
import { HIGHLIGHTS, highlightText } from './public/highlights.js'

test('default language is Chinese and setLang switches across zh/en/ja/ko', () => {
  setLang('zh')
  assert.equal(getLang(), 'zh')
  assert.equal(t('navKit'), '搭配室')
  assert.equal(brandName('索尼'), '索尼')
  setLang('en')
  assert.equal(getLang(), 'en')
  assert.equal(t('navKit'), 'Kit Builder')
  assert.equal(brandName('索尼'), 'Sony')
  setLang('ja')
  assert.equal(getLang(), 'ja')
  assert.equal(t('navKit'), '組み合わせ室')
  setLang('ko')
  assert.equal(getLang(), 'ko')
  assert.equal(t('navKit'), '조합실')
  setLang('zh')
  assert.equal(getLang(), 'zh')
  setLang('fr')
  assert.equal(getLang(), 'zh', 'unsupported language codes are ignored')
})

test('persisted language is restored from localStorage while fresh visitors default to zh', async () => {
  const store = new Map()
  globalThis.localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  }
  try {
    store.set('oc:lang', 'ko')
    const restored = await import('./public/i18n.js?persisted=1')
    assert.equal(restored.getLang(), 'ko')
    store.clear()
    const fresh = await import('./public/i18n.js?fresh=1')
    assert.equal(fresh.getLang(), 'zh')
  } finally {
    delete globalThis.localStorage
    setLang('zh')
  }
})

test('every literal t() key used by the UI resolves in all 4 languages without Chinese leaking into en/ko', () => {
  const files = ['app.js', 'studio.js', 'compare.js', 'kit-card.js', 'guide.js']
  const keys = new Set()
  for (const file of files) {
    const src = readFileSync(new URL('./public/' + file, import.meta.url), 'utf8')
    for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9]+)'/g)) keys.add(m[1])
    // Literal arrays of keys passed to t(key) inside loops/helpers.
    for (const m of src.matchAll(/t\(\w+\?'([^']+)':'([^']+)'\)/g)) { keys.add(m[1]); keys.add(m[2]) }
  }
  assert.ok(keys.size > 150, 'expected to discover a substantial number of i18n keys')
  for (const lang of LANGS) {
    setLang(lang)
    for (const key of keys) {
      const value = t(key)
      assert.notEqual(value, key, `${lang} is missing key ${key}`)
      assert.ok(value.length > 0 || ['dateD', 'kitBelow'].includes(key), `${lang} key ${key} is empty`)
      if (lang === 'en' || lang === 'ko') {
        assert.doesNotMatch(value, /[一-鿿]/, `${lang} key ${key} contains Han characters: ${value}`)
      }
      if (lang === 'ko') assert.doesNotMatch(value, /[぀-ヿ]/, `${lang} key ${key} contains kana`)
    }
  }
  setLang('zh')
})

test('display helpers localize labels while canonical values stay unchanged for filtering', () => {
  setLang('en')
  assert.equal(formatName('全画幅'), 'Full frame')
  assert.equal(kindName('无反'), 'Mirrorless')
  assert.equal(seriesName('X-T 单位数'), 'X-T Single-digit')
  assert.equal(specName('3300万像素', true), '33 MP')
  assert.equal(specName('变焦', false), 'Zoom')
  assert.equal(mountLabel('E', false), 'E mount')
  assert.equal(mountLabel('固定', true), 'Fixed lens')
  assert.equal(kitTierName('金包'), 'Gold')
  setLang('zh')
  assert.equal(formatName('全画幅'), '全画幅')
  assert.equal(specName('3300万像素', true), '3300万像素')
  assert.equal(kitTierName('金包'), '金包')
})

test('all 534 catalog highlights have English, Japanese and Korean translations in clean scripts', () => {
  const ids = catalog.map(p => p.id)
  assert.equal(ids.length, 534)
  assert.deepEqual(Object.keys(HIGHLIGHTS).sort(), [...ids].sort())
  for (const p of catalog) {
    const trio = HIGHLIGHTS[p.id]
    assert.ok(Array.isArray(trio) && trio.length === 3, p.id)
    const [en, ja, ko] = trio
    assert.ok(en.length > 20 && ja.length > 10 && ko.length > 10, p.id)
    assert.doesNotMatch(en, /[一-鿿가-힯぀-ヿ]/, `en highlight for ${p.id} has non-Latin scripts`)
    assert.doesNotMatch(ja, /[가-힯]/, `ja highlight for ${p.id} has Hangul`)
    assert.match(ja, /[぀-ゟ]/, `ja highlight for ${p.id} should contain natural Japanese kana`)
    assert.doesNotMatch(ko, /[一-鿿぀-ヿ]/, `ko highlight for ${p.id} has Han characters or kana`)
    assert.match(ko, /[가-힯]/, `ko highlight for ${p.id} should contain Hangul`)
    assert.doesNotMatch(en + ja + ko, /not English|\.\.\.\w|칼메라/, `suspicious artifact in ${p.id}`)
  }
  const sample = catalog[0]
  setLang('zh')
  assert.equal(highlightText(sample), sample.highlight)
  setLang('ko')
  assert.equal(highlightText(sample), HIGHLIGHTS[sample.id][2])
  setLang('zh')
})
