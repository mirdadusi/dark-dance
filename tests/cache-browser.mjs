// Run the real worker in a disposable browser profile. Model the Relax proxy's
// no-cache override under its usual subdirectory without touching the live realm.
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { staticSite } from '../src/server/static-site.js'

const temp = await mkdtemp(join(tmpdir(), 'velthrain-cache-browser-'))
const dir = join(temp, 'site')
const profile = join(temp, 'profile')
const prefix = '/velthrain'
const serve = staticSite(dir)
const log = []
const server = createServer((req, res) => {
  if (!req.url.startsWith(prefix + '/')) return res.writeHead(404).end()
  req.url = req.url.slice(prefix.length)
  const set = res.setHeader.bind(res)
  res.setHeader = (key, value) => set(key, key === 'Cache-Control' ? 'no-cache' : value)
  res.on('finish', () => log.push([req.url, res.statusCode]))
  serve(req, res)
})

let browser
try {
  const view = '/assets/view-Ea84WU90.js',
    update = '/assets/view-HLH6K0Pz.js'
  const atlas = '/assets/elf-graphite.webp'
  await mkdir(join(dir, 'assets'), { recursive: true })
  await copyFile(new URL('../public/vale-worker.js', import.meta.url), join(dir, 'vale-worker.js'))
  await writeFile(join(dir, 'index.html'), '<!doctype html><title>Velthrain</title>')
  await writeFile(join(dir, view), 'export default 1')
  await writeFile(join(dir, update), 'export default 2')
  await writeFile(join(dir, atlas), 'before')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const root = 'http://127.0.0.1:' + server.address().port + prefix + '/'
  browser = process.env.WEBKIT_BIN
    ? await webkit.launchPersistentContext(profile, { executablePath: process.env.WEBKIT_BIN })
    : await chromium.launchPersistentContext(profile, {
        ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
        args: ['--disable-gpu'],
      })
  const page = await browser.newPage()
  page.setDefaultTimeout(7500)
  const load = (name) => page.evaluate(async (file) => (await import(file)).default, '.' + name)
  const read = (name) => page.evaluate(async (file) => (await fetch(file)).text(), '.' + name)
  const hits = (name) => log.filter(([url]) => url === name).map(([, status]) => status)

  await page.goto(root)
  await page.evaluate(() =>
    navigator.serviceWorker.register('./vale-worker.js', { scope: './' }).then(() => true),
  )
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  assert.equal(await load(view), 1)
  await page.waitForFunction(async (file) => !!(await caches.match(file)), '.' + view)
  assert.equal(await read(atlas), 'before')
  await page.goto(root + '?party=ABCDE')
  assert.equal(await load(view), 1)
  assert.deepEqual(hits(view), [200])
  assert.equal(await load(update), 2)
  assert.deepEqual(hits(update), [200])
  assert.equal(await read(atlas), 'before')
  assert.deepEqual(hits(atlas), [200, 304])
  await writeFile(join(dir, atlas), 'edited')
  assert.equal(await read(atlas), 'edited')
  assert.deepEqual(hits(atlas), [200, 304, 200])
  const keys = await page.evaluate(async () => {
    const cache = await caches.open((await caches.keys())[0])
    return (await cache.keys()).map((request) => request.url)
  })
  assert.ok(keys.every((url) => url === root + view.slice(1) || url === root + update.slice(1)))
  for (const tile of ['/assets/basalt_diff_1k.jpg', '/assets/basalt_diff_512.webp']) {
    const url = (bytes) => tile + '?tile=' + createHash('sha256').update(bytes).digest('base64url')
    await writeFile(join(dir, tile), 'matte')
    assert.equal(await read(url('matte')), 'matte')
    await page.waitForFunction(async (file) => !!(await caches.match(file)), '.' + url('matte'))
    assert.equal(await read(url('matte')), 'matte')
    assert.deepEqual(hits(url('matte')), [200])
    assert.equal(await read(url('wrong')), 'matte')
    assert.equal(await page.evaluate(async (file) => !!(await caches.match(file)), '.' + url('wrong')), false)
    await writeFile(join(dir, tile), 'polished')
    assert.equal(await read(url('polished')), 'polished')
  }
  console.log('Reused a module across visits, loaded a new release, revalidated and replaced an atlas.')
} finally {
  await browser?.close()
  server.close()
  await rm(temp, { recursive: true, force: true })
}
