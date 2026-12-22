// Exercise the real renderer through several sign-ins. No saved game,
// credentials, multiplayer host, production build or persistent captures.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  await page.route('**/returns.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<link rel="icon" href="/crest.svg"><canvas id="realm"></canvas><canvas id="labels" hidden></canvas>',
  }))
  await page.goto(server.resolvedUrls.local[0] + 'returns.html')
  const { rows, info } = await page.evaluate(async () => {
    const { createView, observeImages } = await import('/src/render/view.js')
    const { createWorld, join } = await import('/src/core/sim.js')
    const { createActor } = await import('/src/render/actors/actors.js')
    const { DUNGEONS } = await import('/src/world/places.js')
    const { BUILDINGS } = await import('/src/world/houses.js')
    const canvas = document.getElementById('realm')
    const started = performance.now()
    const images = observeImages()
    const view = await createView(canvas, document.getElementById('labels'), { quality: 2 })
    try {
      await view.prepare(undefined, images)
    } finally {
      images.release()
    }
    const gl = canvas.getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const info = {
      prepareMs: Math.round(performance.now() - started),
      renderer: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    }
    const reference = createActor('mage')
    const head = actor => actor.root.getObjectByName('mageHead')
    const proto = Object.getPrototypeOf(head(reference))
    const before = proto.onBeforeRender
    const drawn = new Set()
    proto.onBeforeRender = function (...args) {
      if (this.name === 'mageHead') drawn.add(this)
      return before.apply(this, args)
    }

    const slot = (x, z, gear) => {
      const w = createWorld()
      Object.assign(join(w, 'me', 'Rune'), { x, z }, gear)
      return w
    }
    const outdoor = slot(0, 0)
    const elf = slot(DUNGEONS[0].cx, 14, {
      darkElf: true, appearance: 'woman', armor: 7, weapon: 7, forged: { armor: { 7: 3 } },
    })
    const dwarf = slot(BUILDINGS[0].cx, 5, { dwarf: true, armor: 6, weapon: 6 })
    const results = []
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    async function enter(place, world, interrupt) {
      view.clearActors()
      drawn.clear()
      view.vista(true, true)
      const times = [await frame()]
      const start = performance.now()
      let raf
      const record = time => {
        times.push(time)
        raf = requestAnimationFrame(record)
      }
      raf = requestAnimationFrame(record)
      const stale = interrupt && view.arrive(interrupt, 'me', true)
      if (stale) view.clearActors()
      await Promise.all([stale, view.arrive(world, 'me', true)])
      const ready = performance.now() - start
      await frame()
      cancelAnimationFrame(raf)
      const durations = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b)
      const [mage] = drawn
      reference.animate(0, 0, world.players.me)
      const actor = head(reference)
      results.push({
        place, readyMs: Math.round(ready), frames: durations.length,
        p95Ms: Math.round(durations[Math.ceil(durations.length * .95) - 1]),
        worstMs: Math.round(durations.at(-1)), mages: drawn.size,
        correct: mage?.geometry === actor.geometry && mage.parent.geometry === actor.parent.geometry &&
          !!mage.parent.getObjectByName('forgeInlay')?.visible === !!actor.parent.getObjectByName('forgeInlay')?.visible,
        error: gl.getError(),
      })
    }
    try {
      await enter('Vale', outdoor)
      await enter('Cold crypt', elf)
      await enter('Cathedral', dwarf, outdoor)
      await enter('Warm crypt', elf)
      return { rows: results, info }
    } finally {
      view.clearActors()
      proto.onBeforeRender = before
      reference.dispose()
    }
  })
  console.log(browser.version(), info)
  console.table(rows)
  assert.deepEqual(errors, [])
  for (const row of rows) {
    assert.equal(row.mages, 1, row.place)
    assert.equal(row.correct, true, row.place)
    assert.equal(row.error, 0, row.place)
  }
} finally {
  await browser?.close()
  await server.close()
}
