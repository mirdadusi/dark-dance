import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { prismMount, prismSource, stationOffset } from '../src/expeditions/dhoram/prism.js'
import { createActor } from '../src/render/actors/actors.js'
import { bells } from '../src/expeditions/dhoram/dhoram-plan.js'
import { dhoramAction } from '../src/expeditions/dhoram/dhoram.js'

async function readCollar() {
  const b = readFileSync('src/expeditions/dhoram/prism-collar.glb')
  const bytes = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
  return new GLTFLoader().parseAsync(bytes, '')
}
test('Blender clip follows the realm clock on the prism and on the mage without moving the cast socket', async t => {
  const file = await readCollar()
  const source = prismSource(async () => file)
  await source.prepare()
  const station = prismMount(source, 1, stationOffset())
  const root = new Group()
  assert.deepEqual(stationOffset(), [5, 2.62, 276])
  const p = station.update(root, 1)
  assert.equal(p.parent, root)
  const mage = createActor('mage')
  t.after(() => mage.dispose())
  mage.animate(4, 0.016, { darkElf: true, spell: 1, cast: 0.6 })
  const before = mage.tip.getWorldPosition(new Vector3())
  const staff = prismMount(source, 0.17)
  const miniature = staff.update(mage.tip, 1)
  assert.ok(miniature.quaternion.angleTo(p.quaternion) < 0.001)
  assert.equal(miniature.children[0].geometry, p.children[0].geometry)
  assert.deepEqual(mage.tip.getWorldPosition(new Vector3()), before)
  const q = p.quaternion.clone()
  assert.equal(station.update(root, 2), p)
  assert.ok(p.quaternion.angleTo(q) > 0.15)
  assert.ok(miniature.quaternion.angleTo(q) < 0.001)
  assert.equal(root.children.length, 1)
  staff.update(null, 3)
  assert.equal(miniature.parent, null)
  assert.equal(station.update(root, 5), p)
  assert.ok(p.quaternion.angleTo(q) < 0.001)
})
test('unavailable art permits play and later retry without binding stale work', async () => {
  let tries = 0, now = 0
  const source = prismSource(async () => {
    if (++tries === 1) throw Error('offline')
    return readCollar()
  }, () => now)
  const old = new Group(), current = new Group()
  const mount = prismMount(source)
  assert.equal(mount.update(old, 1), null)
  await source.prepare()
  assert.equal(mount.update(old, 2), null)
  assert.equal(tries, 1)
  assert.equal(dhoramAction({}, { ...bells[1], dhoramQuest: 0 }, 1), 'Insert Sada’s prism')
  now = 31000
  await Promise.all([source.prepare(), source.prepare()])
  assert.equal(tries, 2)
  assert.equal(old.children.length, 0)
  assert.equal(mount.update(current, 3).parent, current)
})
