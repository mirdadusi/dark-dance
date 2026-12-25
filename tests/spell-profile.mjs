// node tests/spell-profile.mjs [path/to/previous-checkout]
// Isolate each revision's Three modules and JIT in a fresh Node process.
// Time CPU construction, world matrices and retirement. No GL, pulse or spray.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as T from 'three'

function release(obj) {
  obj.material?.dispose()
  if (obj.isInstancedMesh) obj.dispose()
  if (obj.userData.ownGeometry) obj.geometry.dispose()
}

function ritualBurst(ritualFX) {
  const effects = []
  const ritual = ritualFX({
    effect(obj, pos, life, animate) {
      obj.position.copy(pos)
      effects.push({ obj, life, animate })
    },
    flat: (g, color) => new T.Mesh(g, new T.MeshBasicMaterial({
      color, transparent: true, toneMapped: false, depthWrite: false, blending: T.AdditiveBlending,
    })),
    at: (x, z, h) => new T.Vector3(x, Math.sin(x) + z * 0.21 + h, z),
    pulse() {},
    spray() {},
  })
  for (let i = 0; i < 16; i++) {
    ritual({ type: 'signature', school: i % 2 ? 'ice' : 'time', x: i, z: -30, radius: 5.5 }, null, 0)
  }
  let meshes = 0, triangles = 0
  for (const { obj } of effects) obj.traverse(o => {
    if (!o.isMesh) return
    meshes++
    const vertices = o.geometry.index?.count ?? o.geometry.attributes.position.count
    triangles += vertices / 3 * (o.isInstancedMesh ? o.count : 1)
  })
  for (let frame = 0; frame < 60; frame++) {
    for (const { obj, life, animate } of effects) {
      animate(obj, frame / 60 / life)
      obj.updateMatrixWorld(true)
    }
  }
  for (const { obj } of effects) obj.traverse(release)
  return { effects: effects.length, meshes, triangles }
}

function measure(run) {
  const samples = []
  for (let i = -5; i < 31; i++) {
    const start = performance.now()
    run()
    if (i >= 0) samples.push(performance.now() - start)
  }
  samples.sort((a, b) => a - b)
  return { medianMs: +samples[15].toFixed(3), p95Ms: +samples[29].toFixed(3) }
}

async function sample(path) {
  const load = name => import(pathToFileURL(resolve(path, 'src/render/spells', name)))
  const { ritualFX } = await load('ritual-fx.js')
  let seed = 0
  // Capture a seeded sequence inside sorcery, separate from Three UUIDs.
  const nativeRandom = Math.random
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  const { lightning, stream } = await load('sorcery.js').finally(() => { Math.random = nativeRandom })
  seed = 344
  const hash = createHash('sha256')
  function check(mesh) {
    const { geometry: g, material } = mesh
    hash.update(material.vertexShader).update(material.fragmentShader)
    for (const attribute of [g.index, g.attributes.position, g.attributes.axis, g.attributes.band]) {
      hash.update(attribute.array)
    }
    release(mesh)
  }
  check(stream(0x7be6ff, 'fire'))
  for (const detail of [false, true]) {
    for (let i = 0; i < 16; i++) check(lightning(3 + 0.1 * i, 0x7be6ff, detail))
  }
  const filaments = hash.digest('hex')
  const rituals = ritualBurst(ritualFX)
  const iceAndTime = measure(() => ritualBurst(ritualFX))
  const storms = measure(() => {
    for (let i = 0; i < 16; i++) release(lightning(3 + 0.1 * i, 0x7be6ff, true))
  })
  return { filaments, rituals, iceAndTime, storms }
}

function run(label, path) {
  const result = JSON.parse(execFileSync(process.execPath, [process.argv[1], '--sample', path]))
  console.log(JSON.stringify({ label, ...result }))
  return result
}
if (process.argv[2] === '--sample') {
  console.log(JSON.stringify(await sample(process.argv[3])))
} else {
  const reference = process.argv[2] && run('reference', process.argv[2])
  const current = run('current', '.')
  if (reference) {
    assert.equal(current.filaments, reference.filaments, 'Storm or stream changed')
    assert.equal(current.rituals.triangles, reference.rituals.triangles, 'Signature geometry changed')
  }
}
