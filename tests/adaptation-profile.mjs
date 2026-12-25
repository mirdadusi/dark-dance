// Run from the game checkout with an optional reference checkout path.
// Synthetic frame intervals compare decisions. No device or GPU is timed.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

async function replay(root) {
  const load = path => import(pathToFileURL(resolve(root, path)))
  const { adaptiveGraphics } = await load('src/client/mobile-runtime.js')
  const { adaptiveBuffer } = await load('src/render/frame-budget.js')

  function run(preset, mobile, cadence) {
    const scene = adaptiveGraphics(), pixels = adaptiveBuffer()
    const gfx = { quality: scene.reset(preset), mobile, preset, adaptive: true, priority: 'auto' }
    let elapsed = 0, sceneChanges = 0, pixelChanges = 0
    let scale = pixels.quality(gfx), lastChange = 0
    while (elapsed < 180) {
      const delta = cadence(elapsed, gfx.quality, scale)
      elapsed += delta
      const next = scene.sample(delta, !mobile || scale >= .75)
      if (next !== undefined) {
        gfx.quality = next
        sceneChanges++
        pixels.reset()
      } else pixels.sample(delta, gfx)
      if (pixels.quality(gfx) !== scale) {
        pixelChanges++
        scale = pixels.quality(gfx)
      }
      if (!lastChange && gfx.quality === preset && scale === preset && elapsed >= 30)
        lastChange = +elapsed.toFixed(2)
    }
    return { sceneChanges, pixelChanges, scene: gfx.quality, scale, firstRestoredAfter30s: lastChange || null }
  }
  return {
    // Thirty seconds at 15 fps followed by a steady 30 Hz display.
    capped: run(.75, true, t => 1 / (t < 30 ? 15 : 30)),
    // The next tier is too expensive throughout the 180 seconds.
    desktop: run(1.25, false, (_, scene) => 1 / (scene === 1.25 ? 35 : 60)),
    tablet: run(.75, true, (_, scene, scale) => 1 / (scene === .75 ? 15 : scale === .75 ? 23 : 40)),
    // Long smooth tail ensures the retry wait is bounded.
    recovery: run(2, false, t => 1 / (t < 30 ? 15 : 60)),
  }
}

if (process.argv[2]) console.log('reference', await replay(process.argv[2]))
const current = await replay('.')
console.log('current', current)
assert.equal(current.capped.scene, .75)
assert.equal(current.capped.scale, .75)
assert.equal(current.recovery.scene, 2)
assert.ok(current.desktop.sceneChanges <= 13)
assert.ok(current.tablet.pixelChanges <= 25)
