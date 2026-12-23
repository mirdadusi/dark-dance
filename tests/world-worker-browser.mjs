// Device-only source probe. It serves no account API and opens no world.
// Compare input-thread cost with response time before judging the worker.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const server = createServer(async (req, res) => {
  if (req.url === '/')
    return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Device worker</title>')
  if (/^\/src\/[A-Za-z0-9_\-/]+\.js$/.test(req.url)) {
    try {
      const file = await readFile(new URL('..' + req.url, import.meta.url))
      return res.writeHead(200, { 'Content-Type': 'application/javascript' }).end(file)
    } catch {}
  }
  res.writeHead(404).end()
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let browser
try {
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage()
  const workers = [], errors = []
  page.on('worker', w => workers.push(w.url()))
  page.on('pageerror', err => errors.push(err.message))
  await page.goto('http://127.0.0.1:' + server.address().port)
  const result = await page.evaluate(async () => {
    const { prepareOnDevice } = await import('../src/client/world-jobs.js')
    const { routeJob } = await import('../src/client/walk-planner.js')
    const { prepareWorldJob } = await import('../src/client/world-preparation.js')
    const { CASTLES, entrance } = await import('../src/world/places.js')
    const { terrainCache } = await import('../src/render/terrain-cache.js')
    const route = routeJob({ x: CASTLES[0].cx + 27, z: -70 }, entrance(0), 0.6)
    const tile = await prepareOnDevice({ kind: 'tile', i: 0, j: 0 }, () => true)
    const prepared = await prepareOnDevice(route, () => true)
    const match = JSON.stringify(prepared) === JSON.stringify(prepareWorldJob(route))
    const stats = { tiles: 0, prepared: 0 }
    const cache = terrainCache(
      function* (i, j, buffers) {
        stats.tiles++
        if (buffers) stats.prepared++
        return {}
      },
      () => {},
      [],
      prepareOnDevice,
    )
    const wait = () => new Promise(resolve => requestAnimationFrame(resolve))
    cache.prefetch(0, 0)
    await wait()
    await wait()
    for (let i = 0; i < 60; i++) {
      await wait()
      cache(i * 0.1, 0)
    }
    async function measure(fn) {
      const values = []
      for (let i = 0; i < 20; i++) {
        const now = performance.now()
        const task = fn(route, () => true)
        const cost = performance.now() - now
        const steps = await task
        if (!steps?.length) throw Error('Missing steps')
        const total = performance.now() - now
        values.push([cost, total])
      }
      const p95 = k => +values.map(v => v[k]).sort((a, b) => a - b)[18].toFixed(2)
      return { mainThreadMs: p95(0), responseMs: p95(1) }
    }
    return {
      count: tile.position.length,
      match, stats,
      workerP95: await measure(prepareOnDevice),
      localP95: await measure(prepareWorldJob),
    }
  })
  assert.equal(workers.length, 1)
  assert.deepEqual(errors, [])
  assert.equal(result.count, 43 * 43 * 3)
  assert.ok(result.match)
  assert.ok(result.stats.prepared > 4)
  console.log(JSON.stringify({ version: browser.version(), ...result }))
} finally {
  await browser?.close()
  server.close()
}
