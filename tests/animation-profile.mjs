// Compare poses at matching times, without a renderer or network.
// npm run profile:animation -- /path/to/previous-checkout
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const crew = [
  ['mage', { weapon: 0, armor: 0 }],
  ['mage', { weapon: 4, armor: 4, appearance: 'woman', darkElf: true, remote: true }],
  ['mage', { weapon: 3, armor: 3, dwarf: true, remote: true, distant: true, reduced: true }],
  ['knight', { rank: 2 }],
  ['archer', { reduced: true }],
  ['wraith', {}],
  ['warden', {}],
  ['warden', { variant: 'hadrun' }],
  ['wraith', { variant: 'hound' }],
]

async function replay(root, hz) {
  const { prepareActor } = await import(pathToFileURL(resolve(root, 'src/render/actors/actors.js')))
  const { finishNow } = await import(pathToFileURL(resolve(root, 'src/render/slices.js')))
  const hash = createHash('sha256')
  const actors = []
  const random = Math.random
  let conversions = 0, frames = 0
  // Count conversions caused by Three's two-way joint binding. No timing
  // assertions here. The wrappers and hashes are deliberately expensive.
  function watch(target, key) {
    const original = target[key]
    target[key] = function (...args) {
      conversions++
      return original.apply(this, args)
    }
  }
  try {
    // Match random actor phases even when geometry UUID counts change.
    Math.random = () => .45
    for (const [kind, outfit] of crew) {
      const actor = finishNow(prepareActor(kind, outfit))
      const skeleton = actor.root.children.find(child => child.isSkinnedMesh).skeleton
      actors.push({ actor, outfit, skeleton })
      for (const bone of skeleton.bones) {
        watch(bone.rotation, 'setFromQuaternion')
        watch(bone.quaternion, 'setFromEuler')
      }
    }
    const uneven = [16, 33, 17, 66, 22, 100, 25, 16]
    for (let ms = 0; ms < 3999.999;) {
      const elapsed = hz ? 1000 / hz : uneven[frames % uneven.length]
      ms += elapsed
      frames++
      const t = ms / 1000
      for (const { actor, outfit, skeleton } of actors) {
        actor.animate(t, elapsed / 1000, {
          ...outfit, moving: t < 1.4 || t > 3.3, velocity: 3.4, movingAngle: t, yaw: .3,
          cast: t < .3 ? 0 : Math.max(0, 1 - (t - .3) / .78), spell: 4,
          hit: t < 1 ? 0 : Math.max(0, 1 - (t - 1) * 3), hitAngle: 1.4,
          frozen: t > 1.45 && t < 1.8, dead: t > 2.2 && t < 3.15,
        })
        actor.root.updateMatrixWorld(true)
        skeleton.update()
        assert.ok(skeleton.boneMatrices.every(Number.isFinite))
        hash.update(skeleton.boneMatrices)
        hash.update(new Float64Array(actor.tip.matrixWorld.elements))
      }
    }
    return { frames, conversions, digest: hash.digest('hex') }
  } finally {
    Math.random = random
    for (const { actor } of actors) actor.dispose()
  }
}

for (const hz of [15, 30, 60, 120, 0]) {
  const before = process.argv[2] && await replay(process.argv[2], hz)
  const after = await replay('.', hz)
  console.log(JSON.stringify({ hz: hz || 'uneven', actors: crew.length, before, after }))
  if (before) {
    assert.equal(after.digest, before.digest, 'joint palette or attachment point changed at ' + hz)
    assert.ok(after.conversions <= before.conversions)
  }
}
