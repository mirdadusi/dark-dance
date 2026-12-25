// Compare two checkouts locally. Run in separate Node processes so every
// texture timing starts with cold module state. No browser, GPU or accounts.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import { climate } from '../src/world/climate.js'
import { LETHRA } from '../src/expeditions/lethra/lethra-plan.js'
import { MIRETH } from '../src/expeditions/mireth/mireth-plan.js'
import { INTERIORS } from '../src/world/places.js'

async function sample(root, replay) {
  const load = name => import(pathToFileURL(resolve(root, 'src/render', name + '.js')))
  const { patina } = await load('patina')
  const start = performance.now()
  const map = patina()
  const elapsed = performance.now() - start
  const digest = createHash('sha256').update(map.image.data).digest('hex')
  if (!replay) return { elapsed, digest }

  const { atmosphere } = await load('weather')
  const { skyCycle } = await load('sky-cycle')
  const { shadowClock } = await load('frame-budget')
  const ctx = { fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }) }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.innerHeight = 659
  globalThis.devicePixelRatio = 1.75
  const scene = new T.Scene()
  scene.background = new T.Color()
  scene.fog = new T.Fog(0x445566, 10, 35)
  const key = new T.DirectionalLight(), sky = new T.HemisphereLight(), dust = new T.Points()
  const settings = { mobile: true, quality: .75 }
  const draw = atmosphere(scene, key, sky, dust, settings)
  const layers = scene.children.filter(o => o.isSprite)
  const visible = createHash('sha256')
  for (const x of [0, LETHRA, MIRETH, ...INTERIORS.map(room => room.cx)]) {
    for (const weather of ['full', 'light', 'minimal', 'auto', 'full']) {
      settings.weather = weather
      for (let time = 0; time < 720; time += 5) {
        const z = Math.sin(time) * 12
        const air = climate({ time }, { x, z })
        draw(x, z, time, { time }, 0, settings.quality, 0, air)
        const fog = layers.map(o => o.visible && [o.position.toArray(), o.material.color.toArray(), o.material.opacity])
        visible.update(JSON.stringify([key.intensity, key.color, sky.intensity, sky.color, scene.fog.color,
          dust.visible, dust.geometry.drawRange.count, fog]))
      }
    }
  }
  const passes = []
  for (const x of [0, LETHRA]) {
    const full = shadowClock(), balanced = shadowClock()
    let ultra = 0, normal = 0
    for (let i = 0; i < 720 * 60; i++) {
      const time = i / 60
      const { direct } = skyCycle({ time }, climate({ time }, { x, z: 0 }))
      if (full(time, !i, true, direct)) ultra++
      if (balanced(time, !i, false, direct)) normal++
    }
    passes.push({ x, ultra, normal })
  }
  return { elapsed, digest, visible: visible.digest('hex'), passes }
}

if (process.argv[2] === '--sample') {
  console.log(JSON.stringify(await sample(process.argv[3], process.argv[4])))
} else {
  assert.ok(process.argv[2], 'Pass the root of a reference checkout with dependencies installed')
  const roots = [process.argv[2], '.'], times = [[], []], first = []
  for (let i = 0; i < 9; i++) {
    for (const j of i % 2 ? [1, 0] : [0, 1]) {
      const args = [process.argv[1], '--sample', roots[j]]
      if (i === 0) args.push('replay')
      const result = JSON.parse(execFileSync(process.execPath, args))
      first[j] ??= result
      assert.equal(result.digest, first[0].digest)
      times[j].push(result.elapsed)
    }
  }
  assert.equal(first[0].visible, first[1].visible)
  console.log(process.version, 'Cold texture median ms', ...times.map(t => t.sort((a, b) => a - b)[4].toFixed(2)))
  console.log('Matching texture and light replay digests', first[0].digest, first[0].visible)
  console.log('Depth passes per 720 seconds at 60 Hz', ...first.map(r => r.passes))
}
