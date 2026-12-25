import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { prepareShadows } from '../src/render/shadow-programs.js'
import { groundTiles } from '../src/render/ground-tiles.js'
import { watchAssets, textureJobs, finishUploads, stagePrograms } from '../src/render/loading.js'
test('a fresh renderer after failed initialization must select its own ground tier', () => {
  const requests = []
  const loader = { load(url, accept) { requests.push({ url, accept }) } }
  const library = groundTiles(loader, { 'wood_planks_diff_512.webp': 'small' })
  library.start({ mobile: true, quality: .75 }, true)
  const low = library.surface('wood_planks')
  library.start({ mobile: true, quality: 1 }, true)
  const high = library.surface('wood_planks')
  assert.notEqual(low, high)
  assert.deepEqual(requests.map(r => r.url), ['./assets/wood_planks_diff_512.webp?tile=small', './assets/wood_planks_diff_1k.jpg'])
  requests[1].accept({ width: 1024, height: 1024 })
  requests[0].accept({ width: 512, height: 512 })
  assert.equal(library.surface('wood_planks').image.width, 1024)
  assert.equal(low.image.width, 512)
})

test('mobile Low preloads small ground tiles and preserves faces, unsupported decoders and live textures', async t => {
  const original = globalThis.createImageBitmap
  t.after(() => {
    if (original) globalThis.createImageBitmap = original
    else delete globalThis.createImageBitmap
  })
  let calls = 0, options
  globalThis.createImageBitmap = async (image, params) => {
    calls++
    if (image.fail) throw new Error('unsupported')
    options = params
    return { width: 512, height: 512 }
  }
  const make = (tile, fail = false) => ({
    image: { width: 1024, height: 1024, fail }, userData: { landscapeTile: tile },
    isTexture: true, flipY: true, anisotropy: 4,
  })
  const sent = []
  const renderer = { initTexture: t => sent.push(t.image.width) }
  const jobs = textureJobs(renderer, true)
  const soil = make(true)
  for (const map of [soil, soil, make(false), make(true, true)]) jobs.initTexture(map)
  await jobs.drain()
  jobs.initTexture(make(true))
  await jobs.drain()
  const normal = textureJobs(renderer)
  normal.initTexture(make(true))
  await normal.drain()
  assert.equal(options.imageOrientation, 'flipY')
  assert.equal(soil.flipY, false)
  assert.equal(calls, 2)
  assert.deepEqual(sent, [512, 1024, 1024, 1024, 1024])
})
test('wait for the last image batch and restore existing three.js callbacks', async () => {
  const events = []
  const manager = { onStart: (v) => events.push(v), onLoad: () => events.push('end') }
  const original = { ...manager }
  const watch = watchAssets(manager)
  await watch.settled()
  manager.onStart('sky')
  manager.onLoad()
  manager.onStart('face')
  let done = false
  const latest = watch.settled().then(() => {
    done = true
  })
  await Promise.resolve()
  assert.equal(done, false)
  manager.onLoad()
  await latest
  assert.ok(done)
  watch.release()
  assert.deepEqual(manager, original)
  assert.deepEqual(events, ['sky', 'end', 'face', 'end'])
})
test('deduplicate identical maps, skip render targets, and retry images that were incomplete at first visit', async () => {
  const sent = []
  const map = { isTexture: true, image: { width: 64, height: 64, decode: () => Promise.resolve() } }
  const normalMap = { ...map, image: { ...map.image, complete: false } }
  const emissiveMap = { ...map, isRenderTargetTexture: true }
  const group = {
    traverseVisible: (cb) =>
      cb({
        material: [
          { map, normalMap },
          { map, emissiveMap },
        ],
      }),
  }
  const jobs = textureJobs({ initTexture: (t) => sent.push(t) })
  jobs.stage(group)
  assert.deepEqual(sent, [])
  await jobs.drain()
  assert.deepEqual(sent, [map])
  normalMap.image.complete = true
  jobs.stage(group)
  await jobs.drain()
  assert.deepEqual(sent, [map, normalMap])
})
test('GPU fences yield to the event loop, are released on error, and stop on context loss', async () => {
  let polls = 0,
    waits = 0,
    freed = 0
  const gl = {
    fenceSync: () => 1,
    flush() {},
    isContextLost: () => false,
    TIMEOUT_EXPIRED: 9,
    clientWaitSync(fence, flags, timeout) {
      assert.deepEqual([fence, flags, timeout], [1, 0, 0])
      return ++polls === 1 ? 9 : 1
    },
    deleteSync: () => freed++,
  }
  await finishUploads(gl, async () => waits++)
  assert.deepEqual([polls, waits, freed], [2, 1, 1])
  gl.isContextLost = () => true
  await finishUploads(gl)
  assert.deepEqual([polls, freed], [2, 2])
  gl.isContextLost = () => false
  gl.flush = () => {
    throw new Error('device lost')
  }
  await assert.rejects(finishUploads(gl), /device lost/)
  assert.equal(freed, 3)
})

test('one rejected upload reports its batch, releases the failed texture and keeps the queue moving', async () => {
  const calls = []
  const texture = (name) => ({ name, isTexture: true, image: { width: 4, height: 4 } })
  const a = texture('A'), b = texture('B'), c = texture('C')
  const jobs = textureJobs({
    initTexture(t) {
      calls.push(t.name)
      if (calls.length === 1) throw Error('A failed')
    },
  })
  jobs.initTexture(a)
  jobs.initTexture(a)
  jobs.initTexture(b)
  const first = jobs.drain()
  jobs.initTexture(c)
  const next = jobs.drain()
  await assert.rejects(first, /A failed/)
  await next
  assert.deepEqual(calls, ['A', 'B', 'C'])
  for (const t of [a, b, c]) jobs.initTexture(t)
  await jobs.drain()
  assert.deepEqual(calls, ['A', 'B', 'C', 'A'])
})

test('warm PBR channels, retry a transient failure once, and surface persistent failure', async () => {
  const tex = () => ({ isTexture: true, image: { width: 4, height: 4 } })
  const packed = tex(), ao = tex(), broken = tex()
  const calls = []
  const jobs = textureJobs({
    async initTexture(t) {
      calls.push(t)
      if (calls.length === 1 || t === broken) throw Error('driver error')
    },
  })
  jobs.stage({ traverseVisible: visit => visit({
    material: { roughnessMap: packed, metalnessMap: packed, aoMap: ao },
  }) })
  await jobs.drain({ retry: true })
  assert.deepEqual(calls, [packed, ao, packed])
  jobs.initTexture(broken)
  await assert.rejects(jobs.drain({ retry: true }), /driver error/)
  await jobs.drain()
  assert.deepEqual(calls, [packed, ao, packed, broken, broken])
})

test('a replaced arrival closes its nested preparation without mounting a stale actor', async () => {
  const { runSlices } = await import('../src/render/slices.js')
  const events = []
  let current = true
  function* wardrobe() {
    try {
      events.push('stage')
      queueMicrotask(() => { current = false })
      yield
      events.push('bind')
    } finally {
      events.push('release')
    }
  }
  function* scene() {
    yield* wardrobe()
    events.push('mount')
  }
  await runSlices(scene(), 0, () => current)
  assert.deepEqual(events, ['stage', 'release'])
})

test('warm ready program bindings in slices and skip pending or released programs', () => {
  const warmed = []
  const program = id => ({ program: {}, isReady: () => true, getUniforms: () => warmed.push(id) })
  const pending = { ...program(1), isReady: () => false }
  const removed = program(2)
  const work = stagePrograms({ info: { programs: [program(0), pending, removed, {}, program(3)] } })
  work.next()
  assert.deepEqual(warmed, [0])
  removed.program = undefined
  Array.from(work)
  assert.deepEqual(warmed, [0, 3])
  assert.deepEqual(Array.from(stagePrograms({})), [])
})

test('a late caster reuses its warmed depth shader without retaining a model or a texture', async () => {
  const scene = new T.Scene(), light = new T.DirectionalLight()
  light.castShadow = true
  const geometry = new T.BoxGeometry()
  for (const material of [
    new T.MeshStandardMaterial(), new T.MeshStandardMaterial({ side: T.DoubleSide }),
    new T.MeshStandardMaterial({ map: new T.Texture(), alphaTest: .5 }),
  ]) {
    const caster = new T.SkinnedMesh(geometry, material)
    caster.castShadow = true
    scene.add(caster)
  }
  const released = []
  const renderer = {
    shadowMap: { enabled: true },
    getRenderTarget() { return null },
    setRenderTarget() {},
    async compileAsync(group) {
      for (const { material } of group.children)
        material.addEventListener('dispose', () => released.push(material))
    },
  }
  const held = new Map()
  async function load(keep) {
    const batch = prepareShadows(renderer, scene, light)
    await batch.ready
    batch.release(keep)
  }
  await load(held)
  assert.equal(held.size, 2)
  assert.equal(released.length, 1)
  for (const material of held.values()) {
    assert.ok(material.isMeshDepthMaterial)
    assert.equal(material.map, null)
    assert.equal(material.alphaMap, null)
  }
  const initial = [...held.values()]
  await load(held)
  assert.equal(held.size, 2)
  assert.equal(released.length, 4)
  assert.ok(initial.every(material => released.includes(material)))
  await load() // cancelled before drawing
  assert.equal(released.length, 7)
  assert.ok([...held.values()].every(material => !released.includes(material)))
})

test('warm each visible depth variant once, restore state before awaiting and release only samples', async () => {
  const scene = new T.Scene()
  const fog = scene.fog = new T.Fog(0)
  const light = new T.DirectionalLight()
  light.castShadow = true
  const caster = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  caster.castShadow = true
  const skin = new T.SkinnedMesh(caster.geometry, caster.material)
  skin.castShadow = true
  const hidden = caster.clone()
  hidden.visible = false
  hidden.material = new T.MeshStandardMaterial({ side: T.DoubleSide })
  scene.add(caster, caster.clone(), skin, hidden, light)
  const original = {}
  let target = original
  let disposed = 0
  caster.material.addEventListener('dispose', () => assert.fail('disposed live material'))
  caster.geometry.addEventListener('dispose', () => assert.fail('disposed shared geometry'))
  const renderer = {
    shadowMap: { enabled: true },
    getRenderTarget: () => target,
    setRenderTarget(value) { target = value },
    compileAsync(samples, camera, environment) {
      assert.equal(camera, light.shadow.camera)
      assert.equal(environment, scene)
      assert.equal(scene.fog, null)
      assert.equal(target.width, 1)
      assert.equal(samples.children.length, 2)
      assert.ok(samples.children[1].isSkinnedMesh)
      for (const mesh of samples.children) {
        assert.equal(mesh.geometry, caster.geometry)
        assert.equal(mesh.material.side, T.BackSide)
        mesh.material.addEventListener('dispose', () => disposed++)
      }
      return Promise.resolve()
    },
  }
  const work = prepareShadows(renderer, scene, light)
  assert.equal(scene.fog, fog)
  assert.equal(target, original)
  await work.ready
  assert.equal(disposed, 0)
  work.release()
  assert.equal(disposed, 2)
  renderer.compileAsync = () => { throw Error('compile failed') }
  assert.throws(() => prepareShadows(renderer, scene, light), /compile failed/)
  assert.equal(scene.fog, fog)
  assert.equal(target, original)
  light.shadow.map = {}
  assert.equal(prepareShadows(renderer, scene, light), undefined)
})
