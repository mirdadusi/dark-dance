import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { shores } from '../src/client/atlas/far-shores.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { bossPose } from '../src/client/atlas/shores-ui.js'
import { createActor } from '../src/render/actors/actors.js'
import { lunarMotion } from '../src/render/motion/lunar-motion.js'

function encounter(t, variant) {
  const actor = createActor(
    'warden',
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    0,
    variant,
  )
  t.after(() => actor.dispose())
  const mesh = actor.root.children[0]
  const joint = (name) => mesh.skeleton.getBoneByName(name)
  function sample(phase, remaining, fps = 60) {
    const lunar = Object.freeze({ phase, remaining })
    for (let i = 0; i < fps; i++) actor.animate(i / fps, 1 / fps, { lunar })
    actor.root.updateMatrixWorld()
    assert.ok(mesh.skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
    return {
      east: joint('arm1').rotation.z,
      west: -joint('arm-1').rotation.z,
      chest: joint('spine').rotation.x,
      height: joint('hips').position.y,
      finger: joint('hand-1').rotation.x,
      boot: joint('foot-1').getWorldPosition(new Vector3()),
    }
  }
  return { mesh, sample }
}

for (const variant of ['kiln', 'azra']) {
  const azra = variant === 'azra'
  const phaseNames = azra
    ? ['east', 'west', 'shutterEast', 'shutterWest', 'strike']
    : ['moon', 'sun', 'strike']
  test(variant + ' follows the Lethra rehearsal without casting extra attacks', (t) => {
    const stop = shores.find((s) => s.name === 'Lethra').stops.find((s) => s.rig?.variant === variant)
    const run = rehearsal(stop)
    const { mesh, sample } = encounter(t, variant)
    const other = encounter(t, variant)
    assert.equal(mesh.geometry, other.mesh.geometry)
    assert.notEqual(mesh.skeleton, other.mesh.skeleton)
    assert.ok(mesh.geometry.attributes.position.count < 65535)
    assert.ok(mesh.geometry.index.array instanceof Uint16Array)
    assert.equal(bossPose(stop, run, 0).lunar, undefined)
    run.start()
    const poses = []
    for (const phase of phaseNames) {
      run.advance(0.16)
      const pose = bossPose(stop, run, 1.1)
      assert.deepEqual(pose.lunar, { phase, remaining: run.remaining })
      assert.equal(pose.cast, 0)
      assert.equal(pose.sun, undefined)
      poses.push(sample(phase, run.remaining))
      run.press(run.cue.slot)
    }
    assert.equal(run.phase, 'complete')
    assert.equal(bossPose(stop, run, 0).lunar, undefined)
    assert.ok(poses[0].east > poses[1].east + 0.29)
    assert.ok(poses[1].west > poses[0].west + 0.29)
    assert.ok(poses.at(-1).height < poses[1].height - 0.1)
    if (azra) assert.ok(poses[2].east > poses[3].east + 0.46)
  })

  test(variant + ' plants the lead heel before contact and follows through into recovery', (t) => {
    const { sample } = encounter(t, variant)
    const wind = sample('warning', 0.43)
    const plant = sample('warning', 0.1)
    const hit = sample('rest', 3)
    const trail = sample('rest', 2.77)
    const ready = sample('rest', 1)
    assert.ok(wind.boot.y > hit.boot.y + 0.12)
    assert.ok(plant.boot.distanceTo(hit.boot) < 0.001)
    assert.ok(trail.boot.distanceTo(hit.boot) < 0.001)
    assert.ok(hit.boot.z > ready.boot.z + 0.31)
    assert.ok(hit.chest > wind.chest + 0.59)
    assert.ok(plant.finger > hit.finger + 0.23)
    assert.ok(trail.finger < hit.finger - 0.051)
    assert.ok(ready.height > hit.height + 0.084)
    const slow = sample('rest', 3, 30)
    const fast = sample('rest', 3, 120)
    assert.ok(slow.boot.distanceTo(fast.boot) < 0.001)
    assert.ok(Math.abs(slow.chest - fast.chest) < 0.012)
  })

  test(variant + ' keeps ordinary and fallen rigs out of the eclipse step', (t) => {
    const { mesh } = encounter(t, variant)
    const bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
    const motion = lunarMotion(bones, azra)
    const slam = { phase: 'warning', remaining: 0.41 }
    const still = { advance: 0, lift: 0, pitch: 0 }
    assert.equal(motion(0.016, undefined, 0, 0), null)
    assert.equal(motion(0.016, { phase: 'idle' }, 0, 0), null)
    for (const [fall, speed] of [
      [1, 0],
      [0, 1],
    ]) {
      const stance = motion(0.016, slam, fall, speed)
      for (const key in still) assert.ok(Math.abs(stance[key]) < 1e-8)
    }
    assert.ok(motion(0.016, slam, 0, 0).advance > 0.08)
  })
}

test('Full forged cuffs, both mantles and salt blessing remain on a single shared ornament draw', (t) => {
  const mage = createActor('mage')
  t.after(() => mage.dispose())
  const outfit = {
    portrait: true,
    armor: 7,
    weapon: 7,
    eirnQuest: 6,
    sunMantle: true,
    starMantle: true,
    forged: { armor: { 7: 5 }, weapon: { 7: 5 } },
  }
  mage.animate(0.1, 0.03, outfit)
  const layer = mage.root.getObjectByName('forgeInlay')
  const body = mage.root.children[0]
  assert.equal(layer.material, body.material)
  assert.equal(layer.skeleton, body.skeleton)
  const mesh = layer.geometry
  assert.ok(mesh.attributes.position.count < 33000)
  assert.ok(mesh.index.array instanceof Uint16Array)
  const joints = new Set(mesh.attributes.skinIndex.array.filter((_, i) => !(i % 4)).map((x) => x))
  for (const bone of ['spine', 'elbow1', 'elbow-1', 'hand1'])
    assert.ok(joints.has(body.skeleton.bones.indexOf(body.skeleton.getBoneByName(bone))))
  mage.animate(0.23, 0.025, { ...outfit, dwarf: true, cast: 0.61, spell: 1 })
  assert.equal(layer.geometry, mesh)
})
