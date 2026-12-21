import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'
import { riverFinish, riverLight } from '../src/render/actors/river-finish.js'
import { riverPose } from '../src/render/motion/river-motion.js'
import { waterLevel, SELKA } from '../src/expeditions/selka/selka-plan.js'
import { Vector3 } from 'three'

function subject(t, kind, variant) {
  const a = createActor(
    kind,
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
  t.after(() => a.dispose())
  return a
}
test('Skinning precedes the waterline and all actors share one immutable river boundary', () => {
  const shader = () => ({
    uniforms: {},
    vertexShader: '#include <skinning_vertex>\n#include <project_vertex>',
    fragmentShader: '',
  })
  const a = shader(),
    b = shader()
  riverFinish(a)
  riverFinish(b)
  assert.ok(a.vertexShader.indexOf('riverPos') > a.vertexShader.indexOf('skinning_vertex'))
  assert.equal(a.uniforms.riverStage, b.uniforms.riverStage)
  riverLight(waterLevel(100), { kind: 'rain', intensity: 1 })
  const stage = b.uniforms.riverStage.value
  assert.equal(stage.x, SELKA)
  assert.equal(stage.z, waterLevel(100))
  assert.equal(stage.w, 1)
  riverLight(undefined, { kind: 'rain', intensity: 1 })
  assert.ok(stage.z < 0 && stage.w === 0)
})
test('Hadrun dives on the six-second Selka cue and a late observer sees the same reflection', (t) => {
  const actor = subject(t, 'warden', 'hadrun')
  const mesh = actor.root.children[0]
  const sample = (remaining) => actor.animate(4, 0.05, { north: riverPose({ phase: 'strike', remaining }) })
  sample(6)
  assert.equal(mesh.castShadow, true)
  sample(5.79)
  assert.ok(mesh.position.y < -1.5)
  sample(4)
  assert.equal(mesh.castShadow, false)
  assert.ok(Math.abs(mesh.position.y) < 0.2)
  const other = subject(t, 'warden', 'hadrun')
  other.animate(4, 0.05, { north: riverPose({ phase: 'strike', remaining: 4 }) })
  assert.equal(other.root.children[0].material, mesh.material)
})
test('Vessa turns toward the open sluice before releasing a flood wave', (t) => {
  const a = subject(t, 'warden', 'vessa')
  const joint = (n) => a.root.getObjectByName(n)
  const turn = (phase, remaining) => {
    a.animate(1, 0.05, { mill: { phase, remaining } })
    return joint('head').rotation.y
  }
  const west = turn('inlet', 5)
  const east = turn('drain', 4)
  assert.ok(east - west > 0.2)
  const begin = turn('warning', 2)
  assert.ok(turn('warning', 0.1) > begin + 0.1)
  turn('strike', 3)
  assert.equal(joint('digits-1').rotation.x, 0)
})
test('The swing boot rises above its normal gait on each existing lineage', (t) => {
  for (const look of [{}, { darkElf: true }, { dwarf: true }]) {
    const a = subject(t, 'mage')
    const foot = a.root.getObjectByName('foot1')
    const peak = (depth) => {
      let max = 0
      const v = new Vector3()
      for (let i = 0; i < 130; i++) {
        a.animate(i / 60, 1 / 60, { ...look, moving: true, velocity: 3.3, waterDepth: depth })
        if (i > 50) max = Math.max(max, foot.getWorldPosition(v).y)
      }
      return max
    }
    assert.ok(peak(0.8) > peak(0) + 0.045)
  }
})
