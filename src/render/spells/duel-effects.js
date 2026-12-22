import { shards, stamp } from './crystal.js'

const { sin, cos, PI } = Math
const tau = PI * 2

export function duelEffects(effect, settings) {
  const wards = new WeakMap()
  let serial = 0
  // One instanced draw per cue. The ward travels with the mage, but the
  // broken fragments and the returning streaks retain the impact bearing.
  return function duel(type, actor, mid, yaw) {
    const ward = type === 'ward'
    const token = ward ? ++serial : 0
    const counter = type === 'riposte'
    const count = settings.quality >= 1 ? 16 : 8
    const mesh = shards(ward ? 0x4ab6ff : counter ? 0xffab43 : 0xb5ffff, count)
    if (actor) {
      if (ward) wards.set(actor, token)
      else if (!counter) wards.delete(actor)
      actor.duelBeat?.(type, yaw - actor.root.rotation.y)
    }
    effect(mesh, mid, ward ? 0.5 : counter ? 0.29 : 0.38, (obj, f) => {
      if (ward && actor) {
        obj.visible = wards.get(actor) === token
        if (!obj.visible) return
        obj.position.copy(actor.root.position)
        obj.position.y += 1.05
      }
      const fly = 1 - (1 - f) ** 2
      const open = 1 - (1 - f) ** 9
      for (let i = 0; i < count; i++) {
        const phase = (tau * i) / count
        const angle = yaw + (ward ? phase + f * 0.57 : (counter ? 0.29 : 1.64) * sin(phase))
        const radius = ward ? 0.5 + open * 0.45 : 0.65 + fly * (counter ? 2.4 : 0.83 + 0.33 * cos(phase))
        const y = ward ? 0.081 * sin(4 * phase + f * tau) : (0.25 + 0.64 * fly) * cos(phase) - 0.39 * f * f
        const length = ward ? (i % 2 ? 0.29 : 0.49) * open : (counter ? 0.56 : 0.28) * (1 - f)
        const lean = ward ? 0.12 : counter ? PI / 2 : 0.41 + 2.9 * fly
        stamp(obj, i, radius * sin(angle), y, radius * cos(angle), ward ? 0.089 : 0.052, length, angle, lean)
      }
      obj.instanceMatrix.needsUpdate = true
      obj.material.opacity = ward ? 0.87 * (1 - f ** 5) : 1 - f * f
    })
  }
}
