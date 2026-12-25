import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { actorVisibility } from '../src/render/actor-visibility.js'
import { masonryKit } from '../src/render/world/masonry.js'

function setup() {
  const opacity = new Float32Array([0, 1])
  const v = actorVisibility(opacity)
  const camera = new PerspectiveCamera(80, 1.5, 0.25, 100)
  camera.position.y = 3
  const scene = new Group(), group = new Group()
  scene.add(group)
  v.block(group, 1, 0, 3, -9, 6, 8, 4)
  const update = (outdoors = true, shadow) => {
    camera.updateMatrixWorld()
    v.update(camera, outdoors, shadow)
  }
  return { v, opacity, camera, group, scene, update }
}

test('the whole rig must fit inside the projected wall, with clearance at its face and sides', () => {
  const { v, update } = setup()
  update()
  const here = new Vector3(0, 2, -17)
  assert.equal(v.draw(here, 3.2), false)
  assert.equal(v.draw(here.set(5, 2, -17), 3.2), true, 'a visible shoulder')
  assert.equal(v.draw(here.set(0, 10, -17), 3.2), true, 'above the roof')
  assert.equal(v.draw(here.set(0, 2, -9), 3.2), true, 'touches the face')
  assert.equal(v.draw(here.set(0, 2, -5), 1), true, 'in front of the wall')
})

test('blended, missing, indoor and near-clipped walls never conceal actors', () => {
  const { v, opacity, camera, group, update } = setup()
  const actor = new Vector3(0, 2, -17)
  update(false)
  assert.equal(v.draw(actor, 3.2), true)
  for (const alpha of [0, 0.001, 0.999]) {
    opacity[1] = alpha
    update()
    assert.equal(v.draw(actor, 3.2), true)
  }
  opacity[1] = 1
  camera.position.z = -6.9
  update()
  assert.equal(v.draw(actor, 3.2), true)
  camera.position.z = 0
  update()
  assert.equal(v.draw(actor, 3.2), false)
  group.removeFromParent()
  update()
  assert.equal(v.draw(actor, 3.2), true)
})

test('a shadow caster survives a reversed camera and returns on the exact frame of the cut', () => {
  const { v, camera, update } = setup()
  const actor = new Vector3(0, 1, 19)
  update()
  assert.equal(v.draw(actor, 3.2), false)
  update(true, { intersectsSphere(s) { return s.center.z === 19 } })
  assert.equal(v.draw(actor, 3.2), true)
  assert.equal(v.draw(actor, 3.2, false), false)
  camera.rotation.y = Math.PI
  update()
  assert.equal(v.draw(actor, 3.2), true)
  assert.deepEqual(actor.toArray(), [0, 1, 19])
})

test('side walls work with both signs and never bridge a gap between buildings', () => {
  for (const sign of [-1, 1]) {
    const { v, camera, group, update } = setup()
    camera.rotation.y = -sign * Math.PI / 2
    v.block(group, 1, 9 * sign, 3, 0, 4, 8, 6)
    v.block(group, 1, 9 * sign, 3, 7, 4, 8, 6)
    update()
    assert.equal(v.draw(new Vector3(17 * sign, 2, 0), 3.2), false)
    assert.equal(v.draw(new Vector3(17 * sign, 2, 8.5), 1), true)
  }
})

test('only an actual solid, axis-aligned exterior box with an opaque plot hides a rig', () => {
  const { camera } = setup()
  camera.updateMatrixWorld()
  const actor = new Vector3(0, 2, -17)
  for (const [type, yaw, interior, plot, visible] of [
    ['plaster', 0, false, true, false],
    ['stone', Math.PI / 2, false, true, false],
    ['plaster', .25, false, true, true],
    ['plaster', 0, false, false, true],
    ['plaster', 0, true, true, true],
    ['cloth', 0, false, true, true],
  ]) {
    const kit = masonryKit(() => null, () => null)
    const b = kit.region(10, -5, interior)
    if (plot) b.footprint(-10, -4, 6, 6)
    b.box(type, 0xffffff, -10, 3, -4, 6, 8, 6, yaw)
    const { group } = b.finish()
    new Group().add(group)
    kit.focus.value.set(0, 1, -3)
    kit.sightline(camera.position)
    kit.cover.update(camera, true)
    assert.equal(kit.cover.draw(actor, 3.2), visible)
    kit.focus.value.set(0, 1, -15)
    kit.sightline(camera.position)
    kit.cover.update(camera, true)
    assert.equal(kit.cover.draw(actor, 3.2), true, 'the current cutaway must reveal the actor')
  }
})
