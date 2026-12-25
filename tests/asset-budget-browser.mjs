// From this checkout run node tests/asset-budget-browser.mjs [path/to/previous-checkout].
// Both checkouts need the same installed dependencies. Only local Vite and
// Chromium are used. No account, realm, external resources or saved reports.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const fixtures = {
  low: { width: 1097, height: 659, dpr: 1.75, buffer: [822, 494], textureMiB: 61, geometryMiB: 37, artMiB: 9.5 },
  ultra: { width: 1440, height: 900, dpr: 2, buffer: [2880, 1800], textureMiB: 153, geometryMiB: 47, artMiB: 13 },
}

// Observe only the world canvas. Estimate requested texture and geometry
// storage until explicit deletion. Driver padding, renderbuffers, default
// framebuffer/MSAA, CPU copies and GC are outside these estimates.
function install() {
  performance.setResourceTimingBufferSize(2000)
  const gl = WebGL2RenderingContext.prototype
  const textures = new Map(), buffers = new Map()
  let textureBytes = 0, geometryBytes = 0, peakTextureBytes = 0, peakGeometryBytes = 0
  let deletedTextures = 0, deletedBuffers = 0
  function observe(method, record) {
    const original = gl[method]
    gl[method] = function (...args) {
      const result = original.apply(this, args)
      if (this.canvas.id === 'realm') record.call(this, ...args)
      return result
    }
  }

  // Read the actual bindings only at allocation, including the VAO's index
  // buffer and the active texture unit. This is intentionally not a timer.
  observe('bufferData', function (target, data, usage, offset = 0, length = 0) {
    if (target !== gl.ARRAY_BUFFER && target !== gl.ELEMENT_ARRAY_BUFFER) return
    const handle = this.getParameter(target === gl.ARRAY_BUFFER ? gl.ARRAY_BUFFER_BINDING : gl.ELEMENT_ARRAY_BUFFER_BINDING)
    const stride = data.BYTES_PER_ELEMENT || 1
    const bytes = typeof data === 'number' ? data : length ? length * stride : data.byteLength - offset * stride
    geometryBytes += bytes - (buffers.get(handle) || 0)
    buffers.set(handle, bytes)
    peakGeometryBytes = Math.max(peakGeometryBytes, geometryBytes)
  })
  observe('deleteBuffer', handle => {
    if (!buffers.has(handle)) return
    geometryBytes -= buffers.get(handle)
    buffers.delete(handle)
    deletedBuffers++
  })

  // Include shadow maps, environment targets and Three's empty cube and
  // array textures. Estimate 24-bit depth as four bytes per texel.
  const formats = { R8: 1, RG16F: 4, RGBA8: 4, SRGB8_ALPHA8: 4, RGBA16F: 8, RGBA32F: 16,
    DEPTH_COMPONENT16: 2, DEPTH_COMPONENT24: 4, DEPTH_COMPONENT32F: 4 }
  const bindings = {
    [gl.TEXTURE_2D]: gl.TEXTURE_BINDING_2D,
    [gl.TEXTURE_CUBE_MAP]: gl.TEXTURE_BINDING_CUBE_MAP,
    [gl.TEXTURE_3D]: gl.TEXTURE_BINDING_3D,
    [gl.TEXTURE_2D_ARRAY]: gl.TEXTURE_BINDING_2D_ARRAY,
  }
  function boundTexture(context, target, internal) {
    const face = target >= gl.TEXTURE_CUBE_MAP_POSITIVE_X && target <= gl.TEXTURE_CUBE_MAP_NEGATIVE_Z
    const handle = context.getParameter(bindings[face ? gl.TEXTURE_CUBE_MAP : target])
    const texture = textures.get(handle)
    if (texture) {
      if (internal && gl[texture.format] !== internal) throw Error('Texture changed format')
      return texture
    }
    const format = Object.keys(formats).find(key => gl[key] === internal)
    if (!handle || !format) throw Error('Unhandled texture allocation ' + target + '/' + internal)
    const entry = { format, bytes: 0, images: new Map() }
    textures.set(handle, entry)
    return entry
  }
  // Mutable render targets can allocate individual cube faces or levels.
  // Replace the same image on reallocation. Sub-image uploads are free of
  // new storage, as is mip generation on immutable texStorage allocations.
  function image(texture, target, level, width, height, depth = 1) {
    if (!level) Object.assign(texture, { width, height, depth })
    const key = target + '/' + level
    const bytes = width * height * depth * formats[texture.format]
    const change = bytes - (texture.images.get(key) || 0)
    texture.images.set(key, bytes)
    texture.bytes += change
    textureBytes += change
    peakTextureBytes = Math.max(peakTextureBytes, textureBytes)
  }
  function mipChain(texture, target, levels) {
    const { width, height, depth } = texture
    const cube = target === gl.TEXTURE_CUBE_MAP
    for (let i = 0; i < levels; i++) {
      const layers = target === gl.TEXTURE_3D ? Math.max(1, depth >> i) : depth
      for (let j = 0; j < (cube ? 6 : 1); j++)
        image(texture, cube ? gl.TEXTURE_CUBE_MAP_POSITIVE_X + j : target, i,
          Math.max(1, width >> i), Math.max(1, height >> i), layers)
    }
  }
  for (const dimensions of [2, 3]) {
    observe('texStorage' + dimensions + 'D', function (target, levels, format, width, height, depth = 1) {
      const texture = boundTexture(this, target, format)
      Object.assign(texture, { width, height, depth, immutable: true })
      mipChain(texture, target, levels)
    })
    observe('texImage' + dimensions + 'D', function (target, level, format, w, h, ...rest) {
      const source = rest.length === 1 ? rest[0] : null
      const type = source ? h : rest[dimensions]
      if (format === gl.RGBA && type === gl.UNSIGNED_BYTE) format = gl.RGBA8
      image(boundTexture(this, target, format), target, level, source?.width ?? w, source?.height ?? h,
        dimensions === 3 ? rest[0] : 1)
    })
  }
  for (const method of ['copyTexImage2D', 'compressedTexImage2D', 'compressedTexImage3D'])
    observe(method, () => { throw Error('Extend budget observer for ' + method) })
  observe('generateMipmap', function (target) {
    const texture = boundTexture(this, target)
    if (texture.immutable) return
    const { width, height, depth } = texture
    mipChain(texture, target, 1 + Math.floor(Math.log2(Math.max(width, height, target === gl.TEXTURE_3D ? depth : 1))))
  })
  observe('deleteTexture', handle => {
    if (!textures.has(handle)) return
    textureBytes -= textures.get(handle).bytes
    textures.delete(handle)
    deletedTextures++
  })
  window.assetUsage = () => {
    const sizes = {}, formatBytes = {}
    for (const { width, height, format, bytes } of textures.values()) {
      const size = width + 'x' + height
      sizes[size] = (sizes[size] || 0) + 1
      formatBytes[format] = (formatBytes[format] || 0) + bytes
    }
    return { textureBytes, geometryBytes, peakTextureBytes, peakGeometryBytes,
      textures: textures.size, buffers: buffers.size, deletedTextures, deletedBuffers, sizes, formatBytes }
  }
}

// Match visibility-browser's Rookhaven, Sanctuary and attack cue views.
// Finish a pending costume or zone in its slice so slow instrumentation
// cannot change how many bystanders were dressed before the camera cut.
const staging = {
  name: 'asset-budget-staging',
  transform(code, id) {
    if (/\/src\/render\/world\/(city|architecture)\.js$/.test(id))
      return code.replace('performance.now() + 1.25', 'Infinity')
    if (/\/src\/render\/actors\/(actors|quadruped)\.js$/.test(id))
      return code.replace('const phase = Math.random() * tau', 'const phase = .45 * tau')
  },
}
async function route(mobile) {
  // The harness HTML bypasses Vite's normal bootstrap. Initialize the
  // checkout's own tile revisions before any material picks an asset URL.
  await import('/@vite/env')
  window.requestIdleCallback = undefined
  let seed = 937
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const { createView, observeImages } = await import('/src/render/view.js')
  const { createWorld, join } = await import('/src/core/sim.js')
  const world = createWorld()
  world.time = 35
  const hero = join(world, 'me', 'Rune')
  const allies = Array.from({ length: 6 }, (_, i) => join(world, 'ally' + i, 'Ally' + i))
  function move(x, z) {
    Object.assign(hero, { x, z })
    const places = [[2.3, -3], [-3, 4], [2, 18], [0, -19], [-18, 0], [20, 1]]
    allies.forEach((p, i) => Object.assign(p, { x: x + places[i][0], z: z + places[i][1] }))
  }
  move(-41, 9.3)
  const canvas = document.getElementById('realm'), labels = document.getElementById('labels')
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
  const frame = () => view.render(world, 'me', 1 / 30, [])
  async function visit(turns) {
    view.center()
    view.vista(true, true)
    seed = 937
    await view.arrive(world, 'me', false)
    for (let i = 0; i < 14; i++) frame()
    let calls = 0, triangles = 0
    for (const turn of turns) {
      view.orbit(turn, 0)
      frame()
      calls += view.renderInfo.calls
      triangles += view.renderInfo.triangles
    }
    if (gl.isContextLost() || gl.getError()) throw Error('WebGL error during budget route')
    const { textureBytes, geometryBytes } = window.assetUsage()
    return { calls, triangles, textureBytes, geometryBytes }
  }
  try {
    view.resize()
    const street = await visit([0, Math.PI, -Math.PI / 2, Math.PI])
    move(0, 0)
    Object.assign(world.enemies[0], { x: 0, z: 17, yaw: Math.PI, windup: .9, aggro: true, radius: 2.6, tx: 0, tz: 0 })
    const sanctuary = await visit([0, Math.PI, Math.PI])
    // Count observed asset response bodies separately from WebGL storage.
    // Vite's development modules and harness HTML are deliberately excluded.
    const network = { assets: 0, compactTiles: 0, fullTiles: 0, encodedBytes: 0, transferBytes: 0 }
    for (const entry of performance.getEntriesByType('resource')) {
      const { pathname } = new URL(entry.name)
      if (!pathname.startsWith('/assets/')) continue
      if (pathname.endsWith('_512.webp')) network.compactTiles++
      if (pathname.endsWith('_1k.jpg')) network.fullTiles++
      if (!entry.encodedBodySize) throw Error('No body received for ' + entry.name)
      network.assets++
      network.encodedBytes += entry.encodedBodySize
      network.transferBytes += entry.transferSize
    }
    return { buffer: [canvas.width, canvas.height], msaa: gl.getContextAttributes().antialias,
      street, sanctuary, network, ...window.assetUsage() }
  } finally { view.clearActors() }
}

async function sample(browser, root, profile, build) {
  const { width, height, dpr, buffer } = fixtures[profile]
  const mobile = profile === 'low'
  const server = await createServer({
    root, plugins: [staging], server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error',
  })
  let page
  try {
    await server.listen()
    page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
    await page.addInitScript(install)
    await page.route('**/budget.html', r => r.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;overflow:hidden}canvas{width:100vw;height:100vh}</style><link rel="icon" href="data:,"><canvas id="realm"></canvas><canvas id="labels" hidden></canvas>',
    }))
    await page.goto(server.resolvedUrls.local[0] + 'budget.html')
    const row = await page.evaluate(route, mobile)
    console.log(JSON.stringify({ profile, build, ...row }))
    assert.equal(errors.length, 0, errors[0])
    assert.deepEqual(row.buffer, buffer)
    assert.equal(row.msaa, !mobile)
    for (const stop of [row.street, row.sanctuary])
      assert.ok(stop.calls && stop.triangles && stop.textureBytes && stop.geometryBytes)
    assert.ok(row.network.assets && row.network.encodedBytes)
    assert.equal(Object.values(row.formatBytes).reduce((a, b) => a + b), row.textureBytes)
    return row
  } finally {
    await page?.close()
    await server.close()
  }
}

function checkBudget(profile, current, before) {
  const { textureMiB, geometryMiB, artMiB } = fixtures[profile]
  const MiB = 1024 ** 2
  assert.ok(current.peakTextureBytes <= textureMiB * MiB, profile + ' exceeds ' + textureMiB + ' MiB in textures')
  assert.ok(current.peakGeometryBytes <= geometryMiB * MiB, profile + ' exceeds ' + geometryMiB + ' MiB in buffers')
  assert.ok(current.network.encodedBytes <= artMiB * MiB, profile + ' exceeds ' + artMiB + ' MiB in art')
  const compact = profile === 'low' ? 8 : 0
  assert.equal(current.network.compactTiles, compact, profile + ' compact tiles')
  assert.equal(current.network.fullTiles, 15 - compact, profile + ' full tiles')
  assert.equal(current.network.assets, 18, profile + ' missing or duplicate assets')
  if (before) {
    assert.ok(current.textureBytes <= before.textureBytes, profile + ' increased texture storage')
    assert.ok(current.geometryBytes <= before.geometryBytes, profile + ' increased geometry storage')
    assert.ok(current.network.encodedBytes <= before.network.encodedBytes, profile + ' increased asset traffic')
  }
}

const browser = await chromium.launch({
  ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
  args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
})
try {
  const samples = []
  for (const profile of Object.keys(fixtures)) {
    const before = process.argv[2] && await sample(browser, resolve(process.argv[2]), profile, 'reference')
    const current = await sample(browser, resolve('.'), profile, 'current')
    if (before) console.log(JSON.stringify({ profile, savedTextureBytes: before.textureBytes - current.textureBytes,
      savedGeometryBytes: before.geometryBytes - current.geometryBytes,
      savedNetworkBytes: before.network.encodedBytes - current.network.encodedBytes }))
    samples.push({ profile, current, before })
  }
  for (const { profile, current, before } of samples) checkBudget(profile, current, before)
} finally { await browser.close() }
