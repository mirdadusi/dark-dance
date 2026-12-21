import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { horizons } from '../src/client/atlas/new-horizons.js'
import { rehearsal } from '../src/client/atlas/rehearsal.js'
import { bossPose } from '../src/client/atlas/shores-ui.js'
import { mirethAir } from '../src/expeditions/mireth/mireth-air.js'
import { MIRETH } from '../src/expeditions/mireth/mireth-plan.js'
import { createActor } from '../src/render/actors/actors.js'
import { expeditionCast } from '../src/render/actors/expedition-cast.js'
import { riverFinish, riverLight } from '../src/render/actors/river-finish.js'

test('both dark elves have cool ash skin and fine arched brows in direct light', (t) => {
  const actor = createActor('mage')
  t.after(() => actor.dispose())
  for (const appearance of ['woman', 'man']) {
    actor.animate(1, 0.03, { appearance, darkElf: true, portrait: true })
    const face = actor.root.getObjectByName('mageHead')
    const { finish, color, position, skinIndex } = face.geometry.attributes
    const brow = face.skeleton.bones.findIndex((b) => b.name === 'brow')
    const pigment = [],
      arch = []
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i)
      if (
        Math.abs(finish.getY(i) + 2.14) < 0.001 &&
        Math.abs(x) < 0.03 &&
        y > 2.02 &&
        y < 2.06 &&
        position.getZ(i) > 0.1
      ) {
        pigment.push(new Vector3().fromBufferAttribute(color, i))
      }
      if (skinIndex.getX(i) === brow && Math.abs(x - 0.046) < 0.003) arch.push(y)
    }
    assert.ok(pigment.length > 0)
    const {
      x: r,
      y: g,
      z: b,
    } = pigment.reduce((sum, c) => sum.add(c), new Vector3()).divideScalar(pigment.length)
    assert.ok(r > 0.13 && r < g && g < b && b - r < 0.065 && b < 0.3, JSON.stringify({ r, g, b }))
    assert.ok(arch.length > 0 && Math.max(...arch) - Math.min(...arch) < 0.014)
  }
})

test('forest mist condenses on armor and clears when the renderer leaves Mireth', () => {
  const shader = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '' }
  riverFinish(shader)
  const stage = shader.uniforms.riverStage.value
  riverLight(undefined, mirethAir(122, MIRETH, 30))
  assert.equal(stage.x, MIRETH)
  assert.ok(stage.w > 0.4 && stage.z < 0)
  riverLight(undefined, mirethAir(12, MIRETH, 30))
  assert.equal(stage.w, 0)
  riverLight()
  assert.notEqual(stage.x, MIRETH)
})

function encounter(t, mirethBoss) {
  const { abyss, ward } = expeditionCast({ mirethBoss })
  assert.equal(abyss, mirethBoss)
  assert.equal(ward, abyss === 1 ? 'grove' : 'nursery')
  const actor = createActor('warden', null, null, null, null, null, null, abyss)
  t.after(() => actor.dispose())
  const body = actor.root.children[0]
  assert.ok(body.geometry.attributes.position.count < 33000)
  assert.ok(body.geometry.index.array instanceof Uint16Array)
  // Track a skinned vertex at the outer edge of the sickle or longest
  // fork tine. The magic emitter on the shaft has a different trajectory.
  const { position } = body.geometry.attributes
  const rest = abyss === 1 ? new Vector3(1.222, 1.474, 0.1) : new Vector3(0.346, 2.77, 0.1)
  const vertex = new Vector3()
  let blade = 0
  while (blade < position.count && vertex.fromBufferAttribute(position, blade).distanceTo(rest) > 0.0021)
    blade++
  assert.ok(blade < position.count)
  const at = (bone) => bone.getWorldPosition(new Vector3()).divide(body.scale)
  const joint = (name) => at(body.skeleton.getBoneByName(name))
  return (time, dt, params) => {
    actor.animate(time, dt, params)
    actor.root.updateMatrixWorld(true)
    return {
      left: joint('hand-1'),
      right: joint('hand1'),
      lead: joint('foot-1'),
      support: joint('foot1'),
      waist: joint('hips').y,
      edge: body.getVertexPosition(blade, new Vector3()),
    }
  }
}
for (const [id, name] of [
  [1, 'Liora'],
  [2, 'Orren'],
]) {
  test(name + ' signals each cooperative cue before exposing the chest', (t) => {
    const animate = encounter(t, id)
    const fight = horizons.find((h) => h.name === 'Mireth').stops.find((stop) => stop.rig?.abyss === id)
    const run = rehearsal(fight)
    run.start()
    let frame = 0
    const poses = []
    for (const phase of fight.phases) {
      run.advance(0.18)
      const params = bossPose(fight, run, 0)
      assert.deepEqual(params.mireth, { phase, remaining: run.remaining })
      let pose
      for (let i = 0; i < 52; i++) pose = animate(++frame / 60, 1 / 60, params)
      poses.push(pose)
      run.press(run.cue.slot)
    }
    assert.equal(run.phase, 'complete')
    const [a, b, c] = poses
    if (id === 1) {
      assert.ok(Math.min(a.left.y, c.left.y) > b.left.y + 0.16)
      assert.ok(b.left.x < a.left.x - 0.28)
    } else {
      assert.ok(c.right.x > a.right.x + 0.42)
      assert.ok(b.left.y > a.left.y + 0.17)
      assert.ok(poses[3].left.y > c.left.y + 0.23)
    }
    assert.ok(poses.at(-1).waist < a.waist - 0.04)
  })

  test(name + ' plants the heel before impact and recovers at different frame rates', (t) => {
    for (const fps of [30, 60, 120]) {
      const animate = encounter(t, id)
      let frame = -2 * fps
      const sample = (at) => {
        let pose
        for (; frame <= Math.round(at * fps); frame++) {
          const s = frame / fps
          const mireth = s < 0 ? { phase: 'warning', remaining: -s } : { phase: 'rest', remaining: 3 - s }
          pose = animate(s + 2, 1 / fps, { phase: 2, mireth })
        }
        return pose
      }
      const start = sample(-2),
        lift = sample(-0.62),
        plant = sample(-0.11),
        impact = sample(0),
        follow = sample(0.24),
        end = sample(1.8)
      for (const pose of [lift, plant, impact, follow, end])
        assert.ok(start.support.distanceTo(pose.support) < 0.001)
      assert.ok(lift.lead.y > start.lead.y + 0.05)
      assert.ok(plant.lead.distanceTo(impact.lead) < 0.001)
      assert.ok(impact.lead.distanceTo(follow.lead) < 0.001)
      assert.ok(start.lead.distanceTo(end.lead) < 0.001)
      assert.ok(impact.edge.z > 1.92 && Math.abs(impact.edge.x) < 0.15)
      assert.ok(follow.edge.x < -0.33)
      if (id === 1) assert.ok(impact.edge.y > 1)
      else assert.ok(Math.abs(impact.edge.y) < 0.085 && plant.edge.y > 0.52)
    }
  })
}
