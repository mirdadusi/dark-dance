// Run from the game checkout. Pass another checkout as the first argument
// to compare both revisions on the same GPU. No live realm or login.
// node tests/visibility-browser.mjs /path/to/0.34.0
// Set VELTHRAIN_VISIBILITY_TIMING=1 or reverse for the separate two-lap orbit.
// Both paths need the same installed dependencies. Use current Chromium
// for CompressionStream, Response.bytes and the Uint8Array base64 methods.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const fixtures = {
  low: { width: 1097, height: 659, dpr: 1.75, buffer: [822, 494] },
  ultra: { width: 1440, height: 900, dpr: 2, buffer: [2880, 1800] },
}
// VELTHRAIN_COMBAT=1 includes two confirmed rituals, their expiry and
// a local in-engine capture of the starter mage during release.
// Use VELTHRAIN_COMBAT=falls for the shoreline at Veilfall.
const combat = process.env.VELTHRAIN_COMBAT === 'falls' ? 'falls' : process.env.VELTHRAIN_COMBAT === '1'
const reverse = process.env.VELTHRAIN_VISIBILITY_TIMING === 'reverse'
const timing = reverse || process.env.VELTHRAIN_VISIBILITY_TIMING === '1'

// The test can watch existing draw callbacks without adding an API or
// retaining a debug handle in the shipped client.
const inspect = {
  name: 'inspect-visibility',
  transform(code, id) {
    if (id.endsWith('/src/render/view.js')) {
      const field = 'async prepare(spawn, imageBatches)'
      assert.ok(code.includes(field), 'Update test accessor alongside the view')
      return code.replace(field, 'testActors: actors, ' + field)
    }
    // Finish the one pending street costume or zone in its current
    // slice. Real timers can otherwise leave a different number of
    // passers-by dressed. This is a pixel test, never a frame benchmark.
    if (/\/src\/render\/world\/(city|architecture)\.js$/.test(id))
      return code.replace('performance.now() + 1.25', 'Infinity')
    if (combat && id.endsWith('/src/render/spells/ritual-fx.js')) {
      // Draw the same irregular crown on both builds. Three UUIDs consume
      // Math.random between individual spikes on the unbatched revision.
      const radius = 'Math.random() * 0.44'
      assert.ok(code.includes(radius))
      return code.replace(radius, '((i * 13 + 5) % 24 / 24) * 0.44')
    }
    // A Three UUID also consumes random values. Lock the actor phase
    // independently so an unrelated geometry cannot change a cloak pose.
    if (/\/src\/render\/actors\/(actors|quadruped)\.js$/.test(id))
      return code.replace('const phase = Math.random() * tau', 'const phase = .45 * tau')
  },
}

async function route({ mobile, save, reference, timing, combat }) {
  // The synthetic HTML bypasses Vite's normal injection. Load the real
  // revision table so both views request their release texture variants.
  await import('/@vite/env')
  if (!globalThis.__TILE_REVISIONS__?.['forest_ground_04_diff_1k.jpg']) throw Error('Missing tile revisions')
  if (!timing) window.requestIdleCallback = undefined
  let seed = 937
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const { createView, observeImages } = await import('/src/render/view.js')
  const { createWorld, join } = await import('/src/core/sim.js')
  const canvas = document.getElementById('realm'), labels = document.getElementById('labels')
  const world = createWorld()
  world.time = 35
  const hero = join(world, 'me', 'Rune')
  const allies = Array.from({ length: 6 }, (_, i) => join(world, 'ally' + i, 'Ally' + i))
  // Keep the actual Rookhaven residents and shopkeepers. Arrange a handful
  // of nearby players at the street and both ends of the sightline.
  function move(x, z) {
    Object.assign(hero, { x, z })
    const places = [[2.3, -3], [-3, 4], [2, 18], [0, -19], [-18, 0], [20, 1]]
    allies.forEach((p, i) => Object.assign(p, { x: x + places[i][0], z: z + places[i][1] }))
  }
  move(-41, 9.3)
  const quality = mobile ? .75 : 2
  const images = observeImages()
  const view = await createView(canvas, labels, {
    mobile, quality, preset: quality, resolution: 100, adaptive: false, shadow: -1,
  })
  try {
    seed = 937
    await view.prepare(hero, images)
  } finally { images.release() }
  const gl = canvas.getContext('webgl2')
  const drawn = new Set(), animated = new Set()
  let glyphs, head, matrixWalks
  const digest = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
    n => n.toString(16).padStart(2, '0')).join('')
  const watched = new WeakSet()
  function watch() {
    for (const [id, actor] of view.testActors) {
      if (watched.has(actor)) continue
      watched.add(actor)
      const walk = actor.root.updateMatrixWorld
      actor.root.updateMatrixWorld = function (force) {
        matrixWalks++
        return walk.call(this, force)
      }
      const animate = actor.animate
      actor.animate = function (...args) {
        animated.add(id)
        return animate.apply(this, args)
      }
      actor.root.traverse(node => {
        if (!node.isMesh) return
        const before = node.onBeforeRender
        node.onBeforeRender = function (...args) {
          drawn.add(id)
          if (id === 'me' && node.name === 'mageHead') head = node.geometry.index.count / 3
          return before.apply(this, args)
        }
      })
      const before = actor.warning.onBeforeRender
      actor.warning.onBeforeRender = function (...args) {
        glyphs++
        return before.apply(this, args)
      }
    }
  }
  const frame = () => view.render(world, 'me', 1 / 30, [])
  async function arrive() {
    view.center()
    view.vista(true, true)
    seed = 937
    await view.arrive(world, 'me', false)
    if (!timing) watch()
    for (let i = 0; i < 14; i++) frame()
  }
  // Reference buffers stay in memory. Only the opt-in synthetic scene can be saved.
  const records = {}, frames = {}
  let release
  async function compare(name, pixels) {
    if (save) {
      const stream = new Blob([pixels]).stream().pipeThrough(new CompressionStream('deflate'))
      frames[name] = (await new Response(stream).bytes()).toBase64()
    }
    if (!reference) return
    const raw = Uint8Array.fromBase64(reference[name])
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))
    const before = await new Response(stream).bytes()
    if (before.length !== pixels.length) throw Error('Drawing buffer changed')
    let changed = 0, peak = 0, absolute = 0
    for (let i = 0; i < pixels.length; i += 4) {
      let delta = 0
      for (let j = i; j < i + 4; j++) delta = Math.max(delta, Math.abs(pixels[j] - before[j]))
      if (delta) changed++
      peak = Math.max(peak, delta)
      absolute += delta
    }
    return { changed, peak, absolute }
  }
  async function capture(name, turn = 0) {
    view.orbit(turn, 0)
    head = glyphs = matrixWalks = 0
    drawn.clear()
    animated.clear()
    frame()
    if (name === 'ice' && !save) release = {
      png: canvas.toDataURL(), weapon: hero.weapon, armor: hero.armor,
    }
    const { calls, triangles } = view.renderInfo
    const pixels = new Uint8Array(canvas.width * canvas.height * 4)
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    let white
    if (name === 'ice') {
      white = 0
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] >= 245 && pixels[i + 1] >= 245 && pixels[i + 2] >= 245) white++
    }
    const overlay = labels.getContext('2d').getImageData(0, 0, labels.width, labels.height)
    records[name] = {
      calls, triangles, white, matrixWalks, rigs: view.testActors.size, animated: animated.size, drawn: [...drawn].sort(), head, glyphs,
      difference: await compare(name, pixels),
      glError: gl.getError(), scene: await digest(pixels), labels: await digest(overlay.data),
    }
  }
  try {
    view.resize()
    await arrive()
    if (timing) {
      // Separate timing pass with the real staging budget, no pixel readback
      // or module overrides. Count program links without querying the driver.
      const sorted = seq => {
        seq.sort((a, b) => a - b)
        const n = seq.length
        return [seq[Math.ceil(.50 * n) - 1], seq[Math.ceil(.95 * n) - 1], seq[n - 1]]
          .map(v => +v.toFixed(2))
      }
      const laps = []
      const link = gl.linkProgram
      let links = 0
      gl.linkProgram = function (program) {
        links++
        return link.call(this, program)
      }
      for (let lap = 0; lap < 3; lap++) {
        links = 0
        let last, calls = 0, triangles = 0
        const intervals = [], work = []
        for (let i = 0; i < 180; i++) {
          const now = await new Promise(resolve => requestAnimationFrame(resolve))
          if (last !== undefined) intervals.push(now - last)
          last = now
          const start = performance.now()
          view.orbit(Math.PI / 90, 0)
          world.time += 1 / 60
          view.render(world, 'me', 1 / 60, [])
          work.push(performance.now() - start)
          calls += view.renderInfo.calls
          triangles += view.renderInfo.triangles
        }
        if (lap) laps.push({ calls, triangles, links, intervalMs: sorted(intervals), workMs: sorted(work) })
      }
      return { buffer: [canvas.width, canvas.height], msaa: gl.getContextAttributes().antialias, laps }
    }
    if (!combat) {
      await capture('street')
      await capture('reverse', Math.PI)
      await capture('market', -Math.PI / 2)
      await capture('gate', Math.PI)
      move(0, 0)
      // The enemy south of the camera aims at the player's feet. Its bearing
      // and ground rune must survive when its entire body leaves the frame.
      const threat = world.enemies[0]
      Object.assign(threat, { x: 0, z: 17, yaw: Math.PI, windup: .9, aggro: true, radius: 2.6, tx: 0, tz: 0 })
      await arrive()
      await capture('behind')
      await capture('windup', Math.PI)
      await capture('return', Math.PI)
    } else {
      const [x, z] = combat === 'falls' ? [24, -146] : [0, 0]
      move(x, z)
      await arrive()
      for (const [school, steps, expiry] of [['ice', 6, 54], ['time', 15, 91]]) {
        // Reset the random stream before each spray. The two revisions
        // allocate different numbers of Three objects (including UUIDs).
        seed = 937
        view.render(world, 'me', 1 / 30, [{ type: 'signature', school, id: 'me', x, z, radius: 3.2 }])
        for (let i = 1; i < steps; i++) frame()
        await capture(school)
        for (let i = steps + 1; i < expiry; i++) frame()
        await capture(school + 'Expired')
      }
    }
    return { frames, release, buffer: [canvas.width, canvas.height], msaa: gl.getContextAttributes().antialias, records }
  } finally { view.clearActors() }
}

async function sample(browser, root, profile, save = false, reference) {
  const { width, height, dpr, buffer } = fixtures[profile]
  const mobile = profile === 'low'
  const server = await createServer({
    root, plugins: timing ? [] : [inspect], server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error',
  })
  let page
  try {
    await server.listen()
    page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
    await page.route('**/visibility.html', r => r.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;overflow:hidden}canvas{width:100vw;height:100vh}</style><link rel="icon" href="data:,"><canvas id="realm"></canvas><canvas id="labels" hidden></canvas>',
    }))
    await page.goto(server.resolvedUrls.local[0] + 'visibility.html')
    const { frames, release, ...result } = await page.evaluate(route, { mobile, save, reference, timing, combat })
    if (release) {
      const { png, ...equipment } = release
      mkdirSync('test-results', { recursive: true })
      const prefix = combat === 'falls' ? 'falls-' : 'combat-'
      writeFileSync('test-results/' + prefix + profile + '.png', Buffer.from(png.split(',')[1], 'base64'))
      result.equipment = equipment
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(result.buffer, buffer)
    assert.equal(result.msaa, !mobile)
    const records = result.records
    console.log(JSON.stringify({ profile, build: save ? 'reference' : 'current', ...result }))
    if (timing) {
      assert.equal(result.laps.length, 2)
      assert.ok(result.laps.every(lap => lap.triangles > 0 && lap.calls > 0))
      if (!save) assert.ok(result.laps.every(lap => lap.links === 0), 'late shader link during a warmed city turn')
      return {}
    }
    for (const [name, row] of Object.entries(records)) {
      assert.equal(row.glError, 0, name)
      assert.equal(row.animated, row.rigs, name + ' lost an animation step')
      assert.ok(row.drawn.includes('me') && row.head > 0, name + ' lost local head')
      assert.equal(row.glyphs, ['behind', 'windup', 'return'].includes(name) ? 1 : 0, name + ' attack cue')
    }
    if (combat) return { frames, records }
    for (const name of ['street', 'reverse', 'market', 'gate'])
      assert.ok(records[name].drawn.some(id => id.startsWith('ally')), name + ' lost every companion')
    assert.ok(!records.behind.drawn.includes('enemy1') && records.windup.drawn.includes('enemy1') &&
      !records.return.drawn.includes('enemy1'), 'Threat body should enter and leave view on the camera cuts')
    return { frames, records }
  } finally {
    await page?.close()
    await server.close()
  }
}

const previousVersion = process.argv[2] && JSON.parse(readFileSync(resolve(process.argv[2], 'package.json'))).version
const browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
try {
  for (const profile of Object.keys(fixtures)) {
    if (reverse) {
      await sample(browser, resolve('.'), profile)
      if (process.argv[2]) await sample(browser, resolve(process.argv[2]), profile, true)
      continue
    }
    const reference = process.argv[2] && await sample(browser, resolve(process.argv[2]), profile, true)
    const { records: current } = await sample(browser, resolve('.'), profile, false, reference?.frames)
    if (!reference || timing) continue
    let saved = 0
    for (const [name, row] of Object.entries(current)) {
      const old = reference.records[name]
      assert.ok(row.matrixWalks <= old.matrixWalks, profile + ' ' + name + ' additional matrix walks')
      saved += old.matrixWalks - row.matrixWalks
      for (const key of ['head', 'glyphs', 'labels', 'rigs', 'animated'])
        assert.equal(row[key], old[key], profile + ' ' + name + ' ' + key)
      // Same-build reruns can differ at isolated shaded edges. Require
      // 99.98% identical pixels and bound total and individual variation.
      const [width, height] = fixtures[profile].buffer
      const { changed, peak, absolute } = row.difference
      const unbatched = previousVersion === '0.34.3'
      if ((unbatched || previousVersion === '0.34.4') && (name === 'ice' || name === 'time')) {
        assert.equal(row.triangles, old.triangles)
        assert.equal(row.calls, old.calls - (unbatched ? 23 : 0))
        // Winter Crown's change from additive to tinted translucent faces
        // is intentional. Check highlight clipping on the release frame,
        // then require normal pixel parity again immediately after expiry.
        if (name === 'ice') {
          assert.ok(old.white > 0 && row.white < old.white * .8, 'near-white area should fall by at least 20%')
          continue
        }
      }
      assert.ok(changed <= width * height * .0002 && absolute <= width * height * .002 && peak <= 64,
        profile + ' ' + name + ' pixel drift ' + JSON.stringify(row.difference))
      assert.ok(row.triangles <= old.triangles && row.calls <= old.calls, profile + ' ' + name)
    }
    // The visibility optimization shipped in 0.34.1. Later references
    // already skip hidden rigs and must retain that gain on every view.
    if (profile === 'low' && previousVersion === '0.34.0')
      assert.ok(saved > 0, 'Low should skip at least one hidden actor matrix walk')
  }
} finally { await browser.close() }
