import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { readFileSync } from 'node:fs'

const scope = 'https://relax.example.test/velthrain/'
const code = readFileSync(new URL('../public/vale-worker.js', import.meta.url), 'utf8')
const approved = { 'X-Velthrain-Asset': 'immutable', 'Cache-Control': 'no-cache' }
const first = 'assets/view-BA32ks4N.js'
const second = 'assets/view-aF94okZs.js'

function worker({ headers = approved, disabled, full, offline, status = 200 } = {}) {
  const handlers = {}, entries = new Map(), hits = []
  const cache = {
    async match(url) {
      return entries.get(url)?.clone()
    },
    async put(url, response) {
      if (full) throw Error('Quota exhausted')
      assert.equal(typeof url, 'string', 'no request headers in stored keys')
      entries.set(url, response)
    },
    async keys() {
      return Array.from(entries.keys(), (url) => new Request(url))
    },
    async delete(req) {
      return entries.delete(req.url)
    },
  }
  const caches = {
    async open(name) {
      if (disabled) throw Error('Cache unavailable')
      assert.ok(name.includes(scope))
      return cache
    },
  }
  const self = {
    caches, registration: { scope }, location: new URL('vale-worker.js', scope),
    addEventListener(type, cb) { handlers[type] = cb },
  }
  runInNewContext(code, {
    self, URL, caches, Response,
    async fetch(req) {
      hits.push(req.url)
      if (offline) throw Error('Disconnected')
      return new Response(req.url, { status, headers })
    },
  })
  async function visit(name, options = {}) {
    const pending = []
    let response
    handlers.fetch({
      request: {
        url: new URL(name, scope).href, mode: 'cors', method: 'GET', cache: 'default',
        headers: new Headers(), ...options,
      },
      respondWith(r) { response = r },
      waitUntil(p) { pending.push(p) },
    })
    await Promise.all(pending)
    return response
  }
  return { entries, hits, visit }
}

test('A proxied release reuses fingerprinted bytes and fetches the next version at a new URL', async () => {
  const { entries, hits, visit } = worker()
  for (const name of [first, first, second, first]) assert.equal(await (await visit(name)).text(), scope + name)
  assert.deepEqual(hits, [scope + first, scope + second])
  assert.equal(entries.size, 2)
  for (let i = 0; i < 36; i++) await visit('assets/view-' + String(i).padStart(8, '0') + '.js')
  assert.equal(entries.size, 32)
  assert.equal(entries.has(scope + first), false)
})

test('Only fingerprinted GLBs reuse the proxied model under the app prefix', async () => {
  const { visit, hits } = worker()
  const name = 'assets/prism-collar-DmA8jeke.glb'
  assert.equal(await visit('assets/prism-collar.glb'), undefined)
  for (let i = 0; i < 2; i++) assert.equal(await (await visit(name)).text(), scope + name)
  assert.deepEqual(hits, [scope + name])
})

test('Unversioned resources, credentials, other apps and forced reloads bypass the bundle cache', async () => {
  const { visit, hits, entries } = worker()
  for (const name of [
    '', 'realm-status', 'health', 'party?stream=2', 'vale-worker.js', 'assets/visages.webp',
    first + '?party=ABCDE', '../' + first, 'https://another.example.test/velthrain/' + first,
  ]) assert.equal(await visit(name), undefined, name)
  for (const options of [
    { method: 'POST' }, { cache: 'reload' }, { cache: 'no-store' },
    { headers: new Headers({ Authorization: 'test' }) }, { headers: new Headers({ Range: 'bytes=0-100' }) },
  ]) assert.equal(await visit(first, options), undefined)
  assert.equal(hits.length, 0)
  assert.equal(entries.size, 0)
})

test('Unavailable storage, errors and unapproved responses pass through without caching', async () => {
  for (const options of [
    { disabled: true }, { full: true }, { status: 404 }, { headers: {} },
    { headers: { ...approved, 'Cache-Control': 'no-store' } },
    { headers: { ...approved, 'Cache-Control': 'public, max-age=31536000, immutable' } },
  ]) {
    const { visit, entries } = worker(options)
    assert.equal(await (await visit(first)).text(), scope + first)
    assert.equal(entries.size, 0)
  }
})

test('Disconnected navigation returns a retry page without persisting an invitation', async () => {
  const { entries, visit } = worker({ offline: true })
  const retry = await visit('?party=ABCDE', { mode: 'navigate' })
  assert.equal(retry.headers.get('cache-control'), 'no-store')
  assert.match(await retry.text(), /Velthrain.*Try again/)
  assert.equal(entries.size, 0)
})
