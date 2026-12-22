import test from 'node:test'
import assert from 'node:assert/strict'
import { horizons } from '../src/client/atlas/new-horizons.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { bossPose } from '../src/client/atlas/shores-ui.js'
import { Vector3 } from 'three'
import { createActor } from '../src/render/actors/actors.js'
import { expeditionCast } from '../src/render/actors/expedition-cast.js'

// The lid used to meet air beyond each side of the eyeball. Sample the inner
// and outer margins across the upper and lower lids on each level of detail.
test('Six mages keep a moist contact rim between the eyeball and lashes in portrait and play', (t) => {
  const actor = createActor('mage')
  t.after(() => actor.dispose())
  const face = actor.root.getObjectByName('mageHead')
  for (const lineage of [{}, { darkElf: true }, { dwarf: true }]) {
    for (const appearance of ['woman', 'man']) {
      for (const portrait of [true, false]) {
        actor.animate(0.52, 1 / 30, { ...lineage, appearance, portrait })
        const { position, finish, skinIndex } = face.geometry.attributes
        assert.ok(position.count < (portrait ? 65535 : 18000))
        const rim = new Map()
        for (let i = 0; i < position.count; i++) {
          if (finish.getY(i) !== -5 || Math.abs(finish.getX(i) - 0.032) > 0.0001) continue
          assert.equal(face.skeleton.bones[skinIndex.getX(i)].name, 'lids')
          const x = position.getX(i)
          if (Math.abs(Math.abs(x) - 0.051) > 0.017) continue
          const key = x + '/' + Math.sign(position.getY(i) - 1.985)
          const line = rim.get(key) ?? []
          line.push(position.getZ(i))
          rim.set(key, line)
        }
        assert.ok(rim.size >= 24)
        for (const line of rim.values()) {
          assert.equal(line.length, 2)
          const thickness = Math.max(...line) - Math.min(...line)
          assert.ok(thickness > 0.0015 && thickness < 0.0042)
        }
      }
    }
  }
})
// Sample a real vertex at the end of the weapon, not the spell emitter
// inside the socket. Both feet are measured in metres before model scale.
function warden(t, othrysBoss) {
  const descriptor = expeditionCast({ othrysBoss })
  const { abyss } = descriptor
  const forge = othrysBoss === 1
  assert.equal(abyss, forge ? 4 : 5)
  assert.equal(descriptor.ward, forge ? 'forge' : 'axis')
  // Match the idle breathing phase when comparing frame rates and late joins.
  // It is randomized once per actor, independently of the encounter clock.
  const roll = t.mock.method(Math, 'random', () => (forge ? 0.62 : 0.18))
  const actor = createActor('warden', null, null, null, null, null, null, abyss)
  roll.mock.restore()
  t.after(() => actor.dispose())
  const body = actor.root.children[0]
  const { position } = body.geometry.attributes
  assert.ok(position.count < 33000)
  assert.ok(body.geometry.index.array instanceof Uint16Array)
  const tip = forge ? new Vector3(1.222, 1.474, 0.1) : new Vector3(0.346, 2.77, 0.1)
  const v = new Vector3()
  let vertex = 0
  while (vertex < position.count && v.fromBufferAttribute(position, vertex).distanceTo(tip) > 0.0021) vertex++
  assert.ok(vertex < position.count)
  const joint = (name) => body.skeleton.getBoneByName(name).getWorldPosition(new Vector3()).divide(body.scale)
  return (time, dt, params) => {
    actor.animate(time, dt, params)
    actor.root.updateMatrixWorld(true)
    return {
      lead: joint('foot-1'),
      rear: joint('foot1'),
      grip: joint('hand1'),
      hips: joint('hips'),
      edge: body.getVertexPosition(vertex, new Vector3()),
    }
  }
}

for (const [id, name] of [
  [1, 'Inara'],
  [2, 'Kharon'],
]) {
  test(name + ' signals each row of the rehearsed score with the same rig and a separate pose', (t) => {
    const sample = warden(t, id)
    const stop = horizons.find((h) => h.name === 'Othrys').stops.find((s) => s.rig?.abyss === id + 3)
    const run = rehearsal(stop)
    run.start()
    const previous = []
    for (const phase of stop.phases) {
      const params = bossPose(stop, run, 0)
      assert.equal(params.othrys?.phase, phase)
      let frame
      for (let f = 0; f < 30; f++) frame = sample(f / 60, 1 / 60, params)
      for (const grip of previous) assert.ok(frame.grip.distanceTo(grip) > 0.078, phase)
      previous.push(frame.grip)
      run.press(run.cue.slot)
    }
    assert.equal(run.phase, 'complete')
  })
  test(name + ' plants the foot before contact at 30, 60 and 120 Hz, including a late arrival', (t) => {
    const frames = []
    for (const hz of [30, 60, 120]) {
      const sample = warden(t, id)
      const ticks = new Map()
      for (let i = -2 * hz; i <= 1.5 * hz; i++) {
        const at = i / hz
        const othrys = at < 0 ? { phase: 'warning', remaining: -at } : { phase: 'rest', remaining: 3 - at }
        const frame = sample(at + 2, 1 / hz, { othrys })
        if (i % (hz / 10) === 0) ticks.set(Math.round(10 * at), frame)
      }
      const lift = ticks.get(-5),
        step = ticks.get(-2),
        impact = ticks.get(0),
        arc = ticks.get(2),
        recovered = ticks.get(15)
      assert.ok(lift.lead.y > impact.lead.y + 0.058)
      assert.ok(step.lead.distanceTo(impact.lead) < 0.008 && impact.lead.distanceTo(arc.lead) < 0.008)
      assert.ok(lift.rear.distanceTo(impact.rear) < 0.014)
      assert.ok(recovered.hips.y > impact.hips.y + 0.093)
      assert.ok(impact.edge.z > 1.3)
      if (id === 1) {
        assert.ok(lift.edge.y > impact.edge.y + 1.24 && arc.edge.y < impact.edge.y)
      } else {
        assert.ok(lift.edge.x > 1.41 && arc.edge.x < -1.35)
        assert.ok(Math.abs(impact.edge.x) < 0.24 && impact.edge.z > 2.5)
      }
      frames.push(impact.edge)
    }
    const join = warden(t, id)(2, 1 / 30, { othrys: { phase: 'rest', remaining: 3 } })
    for (const edge of frames) assert.ok(edge.distanceTo(join.edge) < 0.087)
  })
}
