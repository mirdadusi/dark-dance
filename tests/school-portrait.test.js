import { test } from 'node:test'
import assert from 'node:assert/strict'
import { conversation } from '../src/render/conversation.js'

test('rapid school selections share a pending portrait, while geometry and surface changes replace it', t => {
  const priorWindow = globalThis.window, priorFrame = globalThis.requestAnimationFrame
  t.after(() => {
    if (priorWindow) globalThis.window = priorWindow
    else delete globalThis.window
    if (priorFrame) globalThis.requestAnimationFrame = priorFrame
    else delete globalThis.requestAnimationFrame
  })
  let starts = 0
  globalThis.window = { devicePixelRatio: 2 }
  globalThis.requestAnimationFrame = () => ++starts
  const settings = { mobile: true, quality: .75 }
  const studio = conversation(settings)
  const canvas = { isConnected: true }
  const gear = { school: 'fire', armor: 0, weapon: 0 }
  for (const school of ['fire', 'ice', 'blood', 'storm']) studio.show(canvas, 'mage', { ...gear, school })
  assert.equal(starts, 1)
  gear.armor = 1
  studio.show(canvas, 'mage', gear)
  assert.equal(starts, 2)
  settings.characters = 'full'
  studio.show(canvas, 'mage', gear)
  assert.equal(starts, 3)
  studio.show(canvas, 'mage', { ...gear, dwarf: true })
  assert.equal(starts, 4)
  studio.show({ isConnected: true }, 'mage', gear)
  assert.equal(starts, 5)
})

function fixture() {
  const events = []
  const gl = {
    lost: false,
    isContextLost: () => gl.lost,
    fenceSync: () => ({}),
    flush: () => events.push('flush'),
    clientWaitSync: () => 1,
    deleteSync: () => events.push('released'),
  }
  const renderer = {
    domElement: { isConnected: true }, getContext: () => gl,
    initTexture: t => events.push(t),
  }
  const maps = [1, 2, 3].map(() => ({ isTexture: true, image: { width: 1774, height: 887 } }))
  const register = batch => maps.forEach(t => batch.initTexture(t))
  return { events, gl, renderer, maps, register }
}

test('full portrait textures have separate paint opportunities, then one bounded fence', async () => {
  const { uploadPortrait } = await import('../src/render/portrait-uploads.js')
  const { renderer, register, events, maps } = fixture()
  assert.equal(await uploadPortrait(renderer, register, () => events.push('paint')), true)
  assert.deepEqual(events, ['paint', maps[0], 'paint', maps[1], 'paint', maps[2], 'flush', 'released'])
  assert.ok(maps.every(t => t.image.width === 1774 && t.image.height === 887))
})

test('a detached portrait or lost context cancels the remaining uploads before submission', async () => {
  const { uploadPortrait } = await import('../src/render/portrait-uploads.js')
  for (const reason of ['detached', 'lost']) {
    const { renderer, register, events, maps, gl } = fixture()
    let paint = 0
    const complete = await uploadPortrait(renderer, register, () => {
      if (++paint === 2) {
        if (reason === 'lost') gl.lost = true
        else renderer.domElement.isConnected = false
      }
    })
    assert.equal(complete, false)
    assert.deepEqual(events, [maps[0]])
  }
})
