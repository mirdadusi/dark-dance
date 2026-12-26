// Run both production servers in private directories. Switch only this loopback
// proxy, keeping one origin, one browser profile and the previous service worker.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer, request } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { chromium, webkit } from 'playwright'
import { readDashboard } from '../src/server/realm-dashboard.js'

const host = '127.0.0.1'
const root = resolve('.')
if (process.argv.length !== 3) throw Error('Supply the path to the trusted, built 0.36.0 checkout')
const baseline = resolve(process.argv[2])
const version = cwd => JSON.parse(readFileSync(join(cwd, 'package.json'))).version
assert.equal(version(baseline), '0.36.0')
assert.notEqual(version(root), version(baseline))
const { createWorld, join: add, saveWorld } = await import(pathToFileURL(join(baseline, 'src/core/sim.js')))
const world = createWorld()
add(world, 'me', 'Vael', { level: 20, version: 2, appearance: 'woman',
  talents: [8, 5, 6], armor: 6, armors: [6], weapons: [7], weapon: 7 })
const data = mkdtempSync(join(tmpdir(), 'velthrain-rollout-'))
const servers = []
const prefix = '/velthrain/'
let active, context
const proxy = createServer((req, res) => {
  if (!req.url.startsWith(prefix) || req.method !== 'GET') return res.writeHead(404).end()
  const upstream = request({ host, port: active.port, path: req.url.slice(prefix.length - 1),
    headers: req.headers }, response => {
    res.writeHead(response.statusCode, { ...response.headers, 'cache-control': 'no-cache' })
    response.pipe(res)
  })
  upstream.on('error', () => res.destroy())
  upstream.end()
})
async function listen(server) {
  server.listen(0, host)
  await once(server, 'listening')
  return server.address().port
}
async function start(cwd) {
  const name = version(cwd)
  const entry = readFileSync(join(cwd, 'dist/index.html'), 'utf8').match(/src="\.\/(assets\/index-[\w-]+\.js)"/)?.[1]
  assert.ok(entry)
  const socket = createServer()
  const port = await listen(socket)
  await new Promise(resolve => socket.close(resolve))
  const directory = mkdtempSync(join(data, name + '-'))
  const child = spawn(process.execPath, ['server.js'], { cwd, env: {
    HOME: directory, HOST: host, PORT: String(port), VELTHRAIN_DATA_DIR: directory,
    VELTHRAIN_REALM_SIZE: '200', VELTHRAIN_OPS: '1',
  }, stdio: ['ignore', 'pipe', 'inherit'] })
  const exited = once(child, 'close')
  servers.push(async () => { child.kill(); await exited })
  await Promise.race([once(child.stdout, 'data', { signal: AbortSignal.timeout(15000) }),
    exited.then(() => { throw Error('Early exit ' + name) })])
  return { name, port, entry, directory }
}
try {
  const old = await start(baseline), candidate = await start(root)
  assert.notEqual(old.entry, candidate.entry)
  const url = 'http://' + host + ':' + await listen(proxy) + prefix
  const options = { viewport: { width: 1280, height: 800 }, locale: 'en-US' }
  const profile = join(data, 'profile')
  context = process.env.WEBKIT_BIN
    ? await webkit.launchPersistentContext(profile, { ...options, executablePath: process.env.WEBKIT_BIN })
    : await chromium.launchPersistentContext(profile, { ...options, ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }) })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(20000)
  async function visit(target) {
    active = target
    const get = async name => (await fetch(url + name, { signal: AbortSignal.timeout(5000) })).json()
    assert.deepEqual(await get('health'), { game: 'velthrain', version: target.name, online: true })
    const status = await get('realm-status')
    assert.ok(status.available && status.online === 0 && status.capacity === 200)
    await page.goto(url)
    await page.locator('#panel [data-do="enter"]').first().waitFor()
    assert.equal(await page.locator('script[type=module]').first().getAttribute('src'), './' + target.entry)
    console.log('Serving', target.name, target.entry)
  }
  async function play() {
    await page.locator('#panel [data-do="enter"]').first().click()
    await page.locator('#heroName').filter({ hasText: 'Vael' }).waitFor()
    await page.locator('#loading').waitFor({ state: 'hidden' })
    return page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      const { name, level, appearance, armor, weapon, talents } = JSON.parse(localStorage.getItem('dd.solo')).world.players.me
      return { name, level, appearance, armor, weapon, talents }
    })
  }
  await visit(old)
  await page.evaluate(async save => {
    localStorage.setItem('dd.solo', JSON.stringify(save))
    // The production origin uses HTTPS. Explicitly activate the worker on local HTTP.
    await navigator.serviceWorker.register('./vale-worker.js', { scope: './' })
  }, saveWorld(world))
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await visit(old)
  const before = await play()
  assert.equal(before.level, 20)
  await page.waitForFunction(async entry => !!await caches.match(entry), url + old.entry)
  // Rehearse a rollback before admitting play on the new server.
  await visit(candidate)
  await visit(old)
  await visit(candidate)
  assert.deepEqual(await play(), before)
  const cached = await page.evaluate(async () => (await Promise.all((await caches.keys())
    .map(async name => (await (await caches.open(name)).keys()).map(r => r.url)))).flat())
  assert.ok(cached.includes(url + candidate.entry))
  assert.ok(cached.every(key => key.startsWith(url + 'assets/')))
  const first = readDashboard(candidate.directory)
  assert.ok(first.ready && first.capacity === 200, first.critical.join(','))
  for (let i = 0; i < 30 && readDashboard(candidate.directory).at === first.at; ++i) await sleep(200)
  const next = readDashboard(candidate.directory)
  assert.ok(next.ready && next.at > first.at)
  assert.deepEqual(errors, [])
  console.log('Verified old solo save, worker update, rollback, private monitor refresh', before, next.warnings)
} finally {
  await context?.close()
  proxy.close()
  proxy.closeAllConnections()
  await Promise.all(servers.map(stop => stop()))
  rmSync(data, { force: true, recursive: true })
}
