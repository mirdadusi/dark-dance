import test from 'node:test'
import assert from 'node:assert/strict'
import { PlaneGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createActor } from '../src/render/actors/actors.js'
import { bakeShelter } from '../src/render/actors/contact-shadow.js'
import { shores } from '../src/client/atlas/far-shores.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { bossPose } from '../src/client/atlas/shores-ui.js'

test('A trapped sheet receives more occlusion than an exposed face, independent of winding', () => {
  const sheet = new PlaneGeometry(1, 1, 96, 96)
  const below = sheet.clone().translate(0, 0, -0.021)
  const above = sheet.clone().translate(0, 0, 0.021)
  const stack = mergeGeometries([sheet, below, above])
  bakeShelter(sheet)
  bakeShelter(stack)
  const count = sheet.attributes.position.count
  const middle = Math.floor(count / 2)
  const shade = stack.attributes.shelter
  assert.equal(sheet.attributes.shelter.getX(middle), 0)
  assert.ok(shade.getX(middle) > 0.31)
  assert.ok(shade.getX(middle) > shade.getX(middle + count))
  assert.equal(shade.normalized, true)
  assert.equal(shade.array.byteLength, 3 * count)
  // Reuse the scratch grid for a different geometry, then reverse normals.
  bakeShelter(above)
  stack.attributes.normal.array.forEach((v, i, array) => {
    array[i] = -v
  })
  bakeShelter(stack)
  assert.deepEqual(stack.attributes.shelter.array, shade.array)
})

test('Outfit, face and their shelter data are shared between instances and survive a spell', (t) => {
  const actor = createActor('mage'),
    peer = createActor('mage')
  t.after(() => {
    actor.dispose()
    peer.dispose()
  })
  const gear = { portrait: true, dwarf: true, armor: 7, weapon: 7 }
  const body = actor.root.children[0]
  for (const a of [actor, peer]) a.animate(0.2, 0.03, gear)
  const shared = body.geometry
  const face = actor.root.getObjectByName('mageHead')
  const shade = face.geometry.attributes.shelter
  assert.equal(face.geometry, peer.root.getObjectByName('mageHead').geometry)
  assert.equal(shade.count, face.geometry.attributes.position.count)
  assert.ok(shade.array.some((v) => v > 180) && shade.array.some((v) => v === 0))
  const baseline = shade.array.slice()
  for (let i = 0; i < 32; i++) actor.animate(i / 60, 1 / 60, { ...gear, cast: 1 - i / 32, spell: 1 })
  assert.equal(shade, face.geometry.attributes.shelter)
  assert.deepEqual(shade.array, baseline)
  assert.equal(body.geometry, shared)
  assert.equal(body.geometry, peer.root.children[0].geometry)
  assert.notEqual(body.skeleton, peer.root.children[0].skeleton)
})

function boss(t, choir) {
  const actor = createActor(
    'warden',
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    choir ? undefined : 4,
    0,
    choir ? 'cantor' : undefined,
  )
  t.after(() => actor.dispose())
  const mesh = actor.root.children[0]
  const joint = (name) => mesh.skeleton.getBoneByName(name)
  function pose(phase, remaining, fps = 60, frames = fps) {
    const foundry = Object.freeze({ phase, remaining })
    for (let i = 0; i < frames; i++) actor.animate((i + 1) / fps, 1 / fps, { foundry })
    actor.root.updateMatrixWorld()
    assert.ok(mesh.skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
    return {
      gaze: joint('head').rotation.z,
      jaw: joint('jaw').rotation.x,
      shoulder: joint('arm1').rotation.x,
      height: joint('hips').position.y,
      chest: joint('spine').rotation.x,
    }
  }
  return pose
}

for (const choir of [true, false]) {
  const name = choir ? 'Hollow Cantor' : 'Inara'
  const phases = choir ? ['low', 'high', 'echo', 'strike'] : ['vent', 'quench', 'steam', 'strike']
  test(name + ' conducts the same four cues in rehearsal and the live rig', (t) => {
    const stage = shores.find((s) => s.name === 'Dhoram').stops[choir ? 1 : 3]
    const run = rehearsal(stage)
    assert.equal(bossPose(stage, run, 0).foundry, undefined)
    run.start()
    const pose = boss(t, choir)
    const sequence = []
    for (const phase of phases) {
      run.advance(0.16)
      const snapshot = bossPose(stage, run, 1.2)
      assert.deepEqual(snapshot.foundry, { phase, remaining: run.remaining })
      assert.equal(snapshot.cast, 0)
      sequence.push(pose(phase, run.remaining))
      run.press(run.cue.slot)
    }
    assert.equal(run.phase, 'complete')
    assert.equal(bossPose(stage, run, 0).foundry, undefined)
    const [low, high, echo, open] = sequence
    assert.ok(high.gaze - low.gaze > 0.23 && high.gaze - echo.gaze > 0.23)
    assert.ok(echo.jaw > low.jaw + 0.05)
    assert.ok(open.height < low.height - 0.043 && open.chest > low.chest + 0.2)
  })

  test(name + ' releases on the wave and recovers at slow and fast render rates', (t) => {
    for (const fps of [30, 120]) {
      const pose = boss(t, choir)
      const start = pose('warning', 0.33, fps)
      const impact = pose('warning', 0.001, fps, 1)
      const follow = pose('rest', 2.999, fps, 1)
      const recovered = pose('rest', 1, fps)
      assert.ok(impact.shoulder > start.shoulder + 1.23)
      assert.ok(Math.abs(impact.shoulder - follow.shoulder) < 0.044)
      assert.ok(recovered.height > impact.height + 0.09)
      assert.ok(recovered.chest < impact.chest - 0.33)
      const join = boss(t, choir)('rest', 2.999, fps, 1)
      assert.ok(join.shoulder > 0.38 && join.chest > 0.34)
    }
  })
}
