import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import english from '../src/i18n/en/index.js'
import czech from '../src/i18n/cs/index.js'
import { preferredLanguage } from '../src/i18n/index.js'

const ids = new Set()
const fields = (s) => (s.match(/\{\w+\}/g) || []).sort()
test('language catalogs register every domain with the same keys and named slots', () => {
  for (const [code, groups] of [
    ['en', english],
    ['cs', czech],
  ]) {
    const files = readdirSync('src/i18n/' + code)
      .filter((name) => name.endsWith('.json'))
      .sort()
    assert.deepEqual(
      Object.keys(groups)
        .map((k) => k + '.json')
        .sort(),
      files,
    )
  }
  for (const [group, source] of Object.entries(english)) {
    const target = czech[group]
    assert.deepEqual(Object.keys(target).sort(), Object.keys(source).sort(), group)
    for (const [id, value] of Object.entries(source)) {
      assert.ok(!ids.has(id), 'Duplicate id ' + id)
      ids.add(id)
      assert.ok(value.trim() && target[id].trim(), id)
      assert.deepEqual(fields(target[id]), fields(value), id)
      for (const text of [value, target[id]]) {
        assert.doesNotMatch(text, /<\s*\/?\s*[a-z]+[\s/>]/i, 'Keep markup out of ' + id)
      }
    }
  }
  assert.ok(ids.size > 2000)
})
test('all literal translation references and DOM attributes resolve', () => {
  const keys = Object.assign({}, ...Object.values(english))
  for (const file of [
    'index.html',
    ...readdirSync('src', { recursive: true })
      .filter((x) => x.endsWith('.js'))
      .map((f) => resolve('src', f)),
  ]) {
    const source = readFileSync(file, 'utf8')
    for (const [, id] of source.matchAll(
      /(?:\b(?:tr|t)\(\s*|data-i18n(?:-title|-aria)?=)["']([\w.-]+)["'](?=\s*[,)>/ \n])/g,
    )) {
      if (!id.includes('.') || id.endsWith('.')) continue
      assert.ok(Object.hasOwn(keys, id), file + ' missing ' + id)
    }
  }
})
test('language preference and interpolation preserve player names, literal replacement tokens and legacy notices', async () => {
  assert.equal(preferredLanguage('en', 'cs-CZ'), 'en')
  assert.equal(preferredLanguage(null, 'cs'), 'cs')
  assert.equal(preferredLanguage('../untrusted', 'pl-PL'), 'en')
  const prop = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (key) => (key === 'dd.language' ? '"cs"' : null) },
    })
    const { t, message, label, plural } = await import('../src/i18n/index.js?cs-test')
    assert.equal(t('ring.wait', { name: '$& {name}' }), 'Čekám na přijetí výzvy od hráče $& {name}.')
    assert.equal(message('Victory over Friends.'), 'Vítězství nad postavou Friends.')
    assert.equal(message('Turn west capstan'), 'Otoč · Západní vratidlo')
    assert.equal(message('Unrecognized server text'), 'Unrecognized server text')
    assert.equal(message(null), null)
    assert.equal(label('The Ashen Vale'), 'The Ashen Vale')
    assert.equal(t('unknown.optional'), 'unknown.optional')
    assert.deepEqual(
      [1, 3, 7].map((n) => plural('game.points', n)),
      ['1 volný bod', '3 volné body', '7 volných bodů'],
    )
    const params = { name: 'World', item: 'Arc Bolt', price: 17, count: 3 }
    const fill = (value) => value.replace(/\{(\w+)\}/g, (_, k) => params[k])
    for (const [id, source] of Object.entries(english.notices)) {
      assert.equal(message(fill(source)), fill(czech.notices[id]), id)
    }
  } finally {
    if (prop) Object.defineProperty(globalThis, 'localStorage', prop)
    else delete globalThis.localStorage
  }
})
