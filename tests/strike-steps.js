import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { prepareActor } from '../src/render/actors/actors.js'
import { finishNow } from '../src/render/slices.js'

const point = (actor, name) =>
  actor.root.children[0].skeleton.getBoneByName(name).getWorldPosition(new Vector3())
const ground = (x, z) => 3 + 0.114 * (x - 13) - 0.036 * (z - 10)

export const strikeSteps = {
  'a Mirror Hound winding up a bite'(c) {
    c.hound = finishNow(prepareActor('wraith', { variant: 'hound' }))
    c.rest = point(c.hound, 'hips').z
    for (let i = 0; i < 30; i++) c.hound.animate(i / 60, 1 / 60, { cast: 1 - i / 60 })
    c.muzzle = c.hound.tip.getWorldPosition(new Vector3())
    assert.ok(point(c.hound, 'hips').z < c.rest - 0.12)
  },
  'the hound freezes and thaws with no remaining warning'(c) {
    for (let i = 30; i < 45; i++) c.hound.animate(i / 60, 1 / 60, { frozen: true })
    assert.deepEqual(c.hound.tip.getWorldPosition(new Vector3()), c.muzzle)
    c.recovery = []
    for (let i = 45; i < 75; i++) {
      c.hound.animate(i / 60, 1 / 60)
      if (i === 45) c.jump = c.hound.tip.getWorldPosition(new Vector3()).distanceTo(c.muzzle)
      c.recovery.push(point(c.hound, 'hips').z - c.rest)
    }
    c.hound.dispose()
  },
  'the muzzle eases back to guard without a phantom lunge'({ recovery, jump }) {
    assert.ok(jump < 0.04, 'first thaw frame moved ' + jump + ' m')
    assert.ok(Math.max(...recovery) < 0.001)
    assert.ok(Math.abs(recovery.at(-1)) < 0.001)
  },
  'a Mirror Hound and Hadrun standing across a slope'(c) {
    c.creatures = [
      finishNow(prepareActor('wraith', { variant: 'hound', reduced: true })),
      finishNow(prepareActor('warden', { variant: 'hadrun' })),
    ]
    for (const a of c.creatures) {
      a.root.position.set(13, 3, 10)
      a.root.rotation.y = 1.09
    }
  },
  'the nearby creatures settle before an attack'(c) {
    c.errors = []
    for (const a of c.creatures) {
      for (let i = 0; i < 60; i++) a.animate(i / 60, 1 / 60, { ground })
      for (const paw of ['forePaw-1', 'forePaw1', 'hindPaw-1', 'hindPaw1']) {
        const p = point(a, paw)
        c.errors.push(Math.abs(p.y - ground(p.x, p.z) - 0.109 * a.root.children[0].scale.y))
      }
      a.dispose()
    }
  },
  'all four paws of each creature meet the slope'({ errors }) {
    assert.ok(Math.max(...errors) < 0.003, 'paw height errors in metres ' + errors.join(', '))
  },
  'a mage moving sideways while aiming Tempest'(c) {
    c.style = { appearance: 'woman', darkElf: true, reduced: true }
    c.mage = finishNow(prepareActor('mage', c.style))
  },
  'the caster strides at steady speed with the staff raised'(c) {
    const { mage, style } = c
    const scale = mage.root.children[0].scale
    c.contacts = []
    c.width = Infinity
    let at
    for (let i = 0; i < 240; i++) {
      mage.root.position.x += 2.4 / 60
      mage.animate(i / 60, 1 / 60, {
        ...style, moving: true, movingAngle: Math.PI / 2, velocity: 2.4, spell: 4, cast: 0.59,
      })
      if (i < 60) continue
      const boot = point(mage, 'foot-1')
      c.width = Math.min(c.width, point(mage, 'foot1').x - boot.x)
      if (Math.abs(boot.y / scale.y - 0.134) > 0.003) at = undefined
      else if (!at) at = boot
      else c.contacts.push(boot.distanceTo(at))
    }
    mage.dispose()
  },
  'the lead boot stays planted during support without crossing the other leg'({ contacts, width }) {
    assert.ok(width > 0.12)
    assert.ok(contacts.length > 18)
    assert.ok(Math.max(...contacts) < 0.035, 'boot slip ' + Math.max(...contacts) + ' m')
  },
}
