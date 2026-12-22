import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { cacheableAsset, staticSite } from '../src/server/static-site.js'

const files = {
  'index.html': '<p>Chalkhaven</p>',
  'vale-worker.js': '// live',
  'manifest.webmanifest': '{}',
  'assets/three-BHiq3Hak.js': 'export default 1',
  'assets/index-mFxRy-OW.js': 'export default 2',
  'assets/index-DCuhXWyK.css': 'body {}',
  'assets/prism-collar-DmA8jeke.glb': 'glTF',
  'assets/normal-DmA8jeke.woff2': 'font',
  'assets/dwarf-woman--lHsQ_Xt.webp': 'portrait',
  'assets/elf-graphite.webp': 'face atlas',
  'assets/soil_1k.jpg': 'dirt',
}
async function site(t) {
  const dir = await mkdtemp(join(tmpdir(), 'dark-dance-cache-'))
  await mkdir(join(dir, 'assets'))
  await Promise.all(Object.entries(files).map(([name, data]) => writeFile(join(dir, name), data)))
  const server = createServer(staticSite(dir))
  t.after(async () => {
    server.close()
    await rm(dir, { recursive: true, force: true })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    dir,
    get: (name, options) => fetch('http://127.0.0.1:' + server.address().port + '/' + name, options),
  }
}

test('Worker opt-in bounds the body size and requires an exact generated URL', () => {
  const name = '/assets/view-Ea84WU90.js'
  assert.equal(cacheableAsset(name, 1048576), true)
  for (const size of [0, -1, 1048577, NaN, Infinity]) assert.equal(cacheableAsset(name, size), false)
  for (const path of [name + '?search', '/foo' + name, '/assets/other/file-Ea84WU90.js', '/assets/elf-graphite.webp'])
    assert.equal(cacheableAsset(path, 1), false)
})

test('Only fingerprinted chunks, fonts and portraits are immutable, even with ambiguous public names', async (t) => {
  const { get } = await site(t)
  for (const [name, data] of Object.entries(files)) {
    const res = await get(name)
    assert.equal(res.status, 200)
    assert.equal(await res.text(), data)
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    if (name.endsWith('.glb')) assert.equal(res.headers.get('content-type'), 'model/gltf-binary')
    const fingerprint = name.startsWith('assets/') && !['assets/elf-graphite.webp', 'assets/soil_1k.jpg'].includes(name)
    assert.equal(res.headers.get('x-dark-dance-asset'), fingerprint ? 'immutable' : null, name)
    assert.equal(res.headers.get('cache-control'), fingerprint ? 'public, max-age=31536000, immutable' : 'no-cache', name)
  }
  for (const name of ['', 'index.html']) {
    const res = await get(name, { method: 'HEAD' })
    assert.equal(res.headers.get('cache-control'), 'no-cache')
    assert.equal(res.headers.get('content-length'), String(files['index.html'].length))
    assert.equal(await res.text(), '')
  }
})

test('Unchanged files return 304, same-size replacements get fresh validators, including an in-place rebuild', async (t) => {
  const { dir, get } = await site(t)
  const name = 'assets/soil_1k.jpg'
  const first = await get(name)
  assert.equal(await first.text(), 'dirt')
  const tag = first.headers.get('etag')
  assert.ok(tag)
  const headers = { 'If-None-Match': '"previous", ' + tag.replace(/^W\//, '') }
  const warm = await get(name, { headers })
  assert.equal(warm.status, 304)
  assert.equal(warm.headers.get('etag'), tag)
  assert.equal(await warm.text(), '')
  await writeFile(join(dir, name), 'sand')
  const updated = await get(name, { headers })
  assert.equal(updated.status, 200)
  assert.equal(await updated.text(), 'sand')
  assert.notEqual(updated.headers.get('etag'), tag)
  await writeFile(join(dir, name), 'dirt')
  assert.equal((await get(name, { headers })).status, 304)
  assert.equal((await get('', { headers: { 'If-None-Match': '*' } })).status, 304)
})

test('Invitations, missing assets and unsupported methods bypass static caches', async (t) => {
  const { get } = await site(t)
  for (const name of ['?party=ABCDE', 'assets/index-mFxRy-OW.js?invite=ABC']) {
    const res = await get(name)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.equal(res.headers.get('etag'), null)
    assert.equal(res.headers.get('x-dark-dance-asset'), null)
    await res.arrayBuffer()
  }
  for (const name of ['assets/missing.webp', '%', 'assets/', '.hidden', 'assets/%2e%2e%2f%2e%2e%2fsetup.js']) {
    const res = await get(name)
    assert.equal(res.status, 404, name)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    await res.arrayBuffer()
  }
  assert.equal((await get('', { method: 'POST' })).status, 405)
})
