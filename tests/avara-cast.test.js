import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { horizons } from '../src/client/atlas/new-horizons.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { bossPose } from '../src/client/atlas/shores-ui.js'
import { createActor } from '../src/render/actors/actors.js'
import { expeditionCast } from '../src/render/actors/expedition-cast.js'

function encounter(t, avaraBoss) {
  const descriptor = expeditionCast({ avaraBoss })
  const actor = createActor(
    'warden',
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    descriptor.abyss,
  )
  t.after(() => actor.dispose())
  const body = actor.root.children[0]
  const joint = (name) => body.skeleton.getBoneByName(name)
  const point = (bone) => bone.getWorldPosition(new Vector3()).divide(body.scale)
  function sample(time, dt, params) {
    actor.animate(time, dt, params)
    actor.root.updateMatrixWorld(true)
    return {
      lead: point(joint('foot-1')),
      support: point(joint('foot1')),
      tip: point(actor.tip),
      reach: joint('arm1').rotation.z,
      counter: -joint('arm-1').rotation.z,
      waist: joint('hips').position.y,
      ornament: joint('pendant1').quaternion.clone(),
    }
  }
  return { body, descriptor, sample }
}

for (const avaraBoss of [1, 2]) {
  const gaol = avaraBoss === 1
  const name = gaol ? 'Varro' : 'Vesper'
  test(name + ' reuses the same Abyss equipment and responds to every rehearsal station', (t) => {
    const { body, descriptor, sample } = encounter(t, avaraBoss)
    const partner = encounter(t, avaraBoss)
    assert.equal(body.geometry, partner.body.geometry)
    assert.notEqual(body.skeleton, partner.body.skeleton)
    assert.equal(descriptor.ward, gaol ? 'gaol' : 'basilica')
    assert.equal(descriptor.abyss, gaol ? 3 : 0)
    const { geometry: g } = body
    assert.ok(g.attributes.position.count < 33000)
    assert.ok(g.index.array instanceof Uint16Array)
    const mount = body.skeleton.bones.findIndex((b) => b.name === 'pendant1')
    assert.ok(mount >= 0 && g.attributes.skinIndex.array.includes(mount))
    const fight = horizons
      .find((h) => h.name === 'Avara')
      .stops.find((s) => s.rig?.abyss === descriptor.abyss)
    const run = rehearsal(fight)
    assert.equal(bossPose(fight, run, 0).avara, undefined)
    run.start()
    const phases = gaol
      ? ['lower', 'brake', 'strike']
      : ['starboard', 'port', 'starboardAgain', 'portAgain', 'strike']
    const cues = []
    let frame = 0
    for (const phase of phases) {
      run.advance(0.16)
      const pose = bossPose(fight, run, 0)
      assert.deepEqual(pose.avara, { phase, remaining: run.remaining })
      let snapshot
      for (let j = 0; j < 52; j++) snapshot = sample(++frame / 60, 1 / 60, pose)
      cues.push(snapshot)
      run.press(run.cue.slot)
    }
    assert.equal(run.phase, 'complete')
    assert.equal(bossPose(fight, run, 0).avara, undefined)
    const [lower, brake] = gaol ? cues : [cues[1], cues[0]]
    assert.ok(lower.counter > brake.counter + 0.29)
    assert.ok(brake.reach > lower.reach + 0.29)
    if (!gaol) {
      assert.ok(cues[2].reach > brake.reach + 0.09)
      assert.ok(cues[3].counter > lower.counter + 0.09)
    }
    assert.ok(cues.at(-1).waist < lower.waist - 0.085)
    assert.ok(cues.at(-1).ornament.angleTo(brake.ornament) > 0.1)
  })
  test(
    name + ' plants the lead heel, passes through the target on the warning boundary, and recovers',
    (t) => {
      for (const rate of [30, 60, 120]) {
        const { sample } = encounter(t, avaraBoss)
        const at = []
        let frame = -2 * rate
        for (const when of [-1.95, -0.5, -0.1, 0, 0.2, 1.8]) {
          let pose
          for (; frame <= Math.round(when * rate); frame++) {
            const s = frame / rate
            const avara = s < 0 ? { phase: 'warning', remaining: -s } : { phase: 'rest', remaining: 3 - s }
            pose = sample(2 + s, 1 / rate, { avara, phase: 2 })
          }
          at.push(pose)
        }
        const [ready, lift, plant, contact, follow, recovered] = at
        assert.ok(lift.lead.y > ready.lead.y + 0.072)
        assert.ok(lift.tip.y > ready.tip.y + 0.5)
        assert.ok(plant.lead.z > ready.lead.z + 0.21)
        assert.ok(plant.lead.distanceTo(contact.lead) < 0.001)
        assert.ok(contact.tip.z > 1.72 && Math.abs(contact.tip.x) < 0.19)
        assert.ok(follow.tip.x < contact.tip.x - 0.2)
        assert.ok(follow.lead.distanceTo(contact.lead) < 0.001)
        assert.ok(recovered.lead.distanceTo(ready.lead) < 0.001)
        assert.ok(at.every((x) => x.support.distanceTo(ready.support) < 0.001))
      }
    },
  )
}

test('A crown compresses only the outer locks and stows the small diadem on its own wearer', (t) => {
  const model = () => {
    const a = createActor('mage')
    t.after(() => a.dispose())
    return a
  }
  const a = model(),
    peer = model()
  const head = a.root.getObjectByName('mageHead')
  const other = peer.root.getObjectByName('mageHead')
  const bone = (mesh, name) => mesh.skeleton.getBoneByName(name)
  for (const lineage of ['human', 'darkElf', 'dwarf'])
    for (const portrait of [true, false]) {
      const p = { appearance: 'woman', [lineage]: true, portrait, armor: 2 }
      peer.animate(0, 1 / 60, p)
      a.animate(0, 1 / 60, { ...p, armor: 7 })
      assert.equal(head.geometry, other.geometry)
      const { position, skinWeight, skinIndex, finish } = head.geometry.attributes
      assert.ok(head.geometry.index.array instanceof Uint16Array)
      assert.ok(position.count < 65535)
      assert.equal(bone(other, 'diadem').scale.x, 1)
      assert.ok(bone(head, 'diadem').scale.x < 0.05)
      const comb = head.skeleton.bones.indexOf(bone(head, 'comb'))
      let strands = 0
      for (let i = 0; i < position.count; i++) {
        if (skinIndex.getY(i) !== comb) continue
        assert.equal(finish.getY(i), -8)
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i) + 0.012
        const angle = Math.atan2(x / 0.161, z / 0.186)
        const level = y - (2.094 - 0.022 * Math.cos(3 * angle))
        if (level < 0 || level > 0.039) continue
        const factor = skinWeight.getX(i) + skinWeight.getY(i) * bone(head, 'comb').scale.x
        assert.ok(factor * Math.hypot(x / 0.168, z / 0.193) < 1)
        strands++
      }
      assert.ok(strands > 0, lineage)
      a.animate(0.1, 1 / 60, p)
      assert.equal(bone(head, 'diadem').scale.x, 1)
      assert.equal(bone(head, 'comb').scale.x, bone(other, 'comb').scale.x)
    }
})
