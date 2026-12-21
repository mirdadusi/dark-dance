import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { expression } from '../src/render/motion/expression.js'

function subject(t, kind, abyss, variant) {
  const actor = createActor(
    kind,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    abyss,
    0,
    variant,
  )
  t.after(() => actor.dispose())
  return actor
}

test('Alertness raises resting lids without changing the clock or interrupting a blink', () => {
  const relaxed = expression(0.17),
    alert = expression(0.17)
  let closed = 0,
    raised = 0
  for (let i = 0; i < 600; i++) {
    const a = relaxed(i / 60, 1 / 60, false, 0, false)
    const b = alert(i / 60, 1 / 60, false, 0, true)
    assert.equal(a.blink, b.blink)
    assert.ok(Math.abs(a.drop) < 0.001)
    if (b.blink > 0.97) closed++
    if (a.rest - b.rest > 0.06) raised++
  }
  assert.ok(closed > 0)
  assert.ok(raised > 500)
})

test('An idle staff shows a set amber, with the burst attached only during a live cast', (t) => {
  const mage = subject(t, 'mage')
  const style = {
    portrait: true,
    appearance: 'woman',
    darkElf: true,
    weapon: 7,
    armor: 7,
    forged: { weapon: { 7: 5 }, armor: { 7: 5 } },
  }
  mage.animate(1, 1 / 60, style)
  const light = mage.tip.children.find((c) => c.isSprite)
  const body = mage.root.children[0]
  const { position, finish, skinIndex } = body.geometry.attributes
  const amber = []
  for (let i = 0; i < position.count; i++) {
    const joint = body.skeleton.bones[skinIndex.getX(i)]
    if (joint.name === 'hand1' && position.getY(i) > 1.9 && Math.abs(finish.getY(i) - 0.61) < 0.001)
      amber.push(position.getZ(i))
  }
  assert.ok(Math.min(...amber) < 0.02 && Math.max(...amber) > 0.18)
  assert.ok(position.count < 33000)
  assert.ok(body.geometry.index.array instanceof Uint16Array)
  const forge = mage.root.getObjectByName('forgeInlay')
  assert.ok(forge.geometry.attributes.position.count < 33000)
  assert.equal(forge.skeleton, body.skeleton)
  assert.equal(light.visible, false)
  mage.animate(1.05, 1 / 60, { ...style, cast: 0.91, spell: 4 })
  const gathering = light.scale.x
  assert.ok(light.visible)
  mage.animate(1.21, 1 / 60, { ...style, cast: 0.61, spell: 4 })
  assert.ok(light.scale.x > gathering)
  mage.animate(1.37, 1 / 60, style)
  assert.equal(light.visible, false)
  mage.animate(1.47, 1 / 60, { ...style, dead: true, cast: 0.74 })
  assert.equal(light.visible, false)
  const warden = subject(t, 'warden', 1)
  assert.equal(warden.tip.children.find((c) => c.isSprite).visible, true)
})

// Sample live bones at three render rates, in model space so the larger
// silhouette of a boss does not alter the tolerances for foot contacts.
function stride(t, subjectId, hz) {
  const beast = typeof subjectId === 'string'
  const actor = beast
    ? subject(t, subjectId === 'hound' ? 'wraith' : 'warden', undefined, subjectId)
    : subject(t, 'warden', subjectId)
  const body = actor.root.children[0]
  const { position, skinWeight } = body.geometry.attributes
  const limit = beast ? (subjectId === 'hound' ? 8000 : 35000) : 33000
  assert.ok(position.count < limit)
  assert.ok(body.geometry.index.array instanceof Uint16Array)
  assert.ok(skinWeight.array.every((v) => Number.isFinite(v) && v >= 0 && v <= 1))
  const joint = (n) => body.skeleton.getBoneByName(n)
  const point = (n) => joint(n).getWorldPosition(new Vector3()).divide(body.scale)
  const lead = beast ? 'forePaw-1' : 'foot-1',
    support = beast ? 'hindPaw1' : 'foot1'
  const at = []
  let frame = -hz
  for (const time of [0, 2 / 3, 0.96, 1, 1.055, 1.63]) {
    const tick = Math.round(time * hz)
    for (; frame <= tick; frame++) {
      actor.animate(1 + frame / hz, 1 / hz, { phase: 1, cast: frame < 0 ? 0 : Math.max(0, 1 - frame / hz) })
    }
    actor.root.updateMatrixWorld(true)
    assert.ok(body.skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
    at.push({ lead: point(lead), support: point(support) })
  }
  const [ready, lift, plant, contact, follow, recovered] = at
  assert.ok(lift.lead.y > ready.lead.y + 0.07)
  assert.ok(contact.lead.z > ready.lead.z + 0.2)
  assert.ok(plant.lead.distanceTo(contact.lead) < 0.001)
  assert.ok(follow.lead.distanceTo(contact.lead) < 0.001)
  assert.ok(recovered.lead.distanceTo(ready.lead) < 0.001)
  assert.ok(at.every((x) => x.support.distanceTo(ready.support) < 0.001))
  return contact.lead
}

for (const variant of [0, 1, 2, 3, 4, 5, 'hound', 'hadrun']) {
  test(
    'A planted attack keeps its support foot grounded on ' +
      (typeof variant === 'number' ? 'Abyss floor ' + variant : variant),
    (t) => {
      const reference = stride(t, variant, 60)
      for (const rate of [30, 120]) assert.ok(reference.distanceTo(stride(t, variant, rate)) < 0.001)
    },
  )
}
