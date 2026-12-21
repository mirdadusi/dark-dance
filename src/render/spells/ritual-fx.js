import * as T from 'three'
import { rites } from '../../core/disciplines.js'
// School-specific animated geometry, using the same terrain height and lifetime
// management as the other spell effects.
const shard = new T.OctahedronGeometry(1)
const clock = new T.RingGeometry(0.978, 1, 80).rotateX(-Math.PI / 2)
const ticks = new T.BoxGeometry(0.04, 0.04, 0.62)
export function ritualFX({ effect, flashLine, flat, pulse, spray, at, halo }) {
  const tint = Object.fromEntries(rites.map((r) => [r.key, r.color]))
  return (e, a, t) => {
    const { school, x, z, type } = e,
      col = tint[school],
      ground = at(x, z, 0.14),
      mid = at(x, z, 1.18)
    if (type === 'chain') {
      const from = at(e.fromX, e.fromZ, 1.54)
      if (e.side) {
        const shade = new T.Group()
        const face = flat(new T.SphereGeometry(0.23, 12, 10), col)
        face.userData.ownGeometry = true
        shade.add(face)
        for (const side of [-1, 1]) {
          const wing = flat(shard, col)
          wing.position.set(0.32 * side, -0.21, 0)
          wing.rotation.z = 0.39 * side
          wing.scale.set(0.12, 0.48, 0.16)
          shade.add(wing)
        }
        const veil = flat(shard, col)
        veil.scale.set(0.38, 0.88, 0.25)
        veil.position.y = -0.63
        shade.add(veil)
        effect(shade, from, 1.22, (g, f) => {
          g.rotation.y = 1.2 * f * e.side
          g.position.y = from.y + 0.35 * Math.sin(f * 4)
          g.children.forEach((o) => (o.material.opacity = 0.6 * Math.sin(f * Math.PI)))
        })
      }
      if (from.distanceToSquared(mid) < 0.04) return
      for (let b = 0; b < 2; b++) {
        const path = Array.from({ length: 17 }, (_, j) => {
          const f = j / 16,
            v = from.clone().lerp(mid, f),
            r = Math.sin(f * Math.PI)
          v.y += r * (school === 'storm' ? Math.random() * 1.4 : b ? 1.4 : -0.65)
          v.x += r * (school === 'storm' ? Math.random() - 0.5 : 0.44 * Math.sin(j * 0.55 + b * 3))
          v.z += r * Math.cos(j * 0.5 + b * 3) * 0.52
          return v.sub(from)
        })
        effect(flashLine(path, col, b ? 0.025 : 0.063), from, 0.54, (o, f) => {
          o.material.opacity = (1 - f) ** 2
        })
      }
      spray(mid, col, 16, 2)
      return
    }
    if (type === 'meteor') {
      const delta = new T.Vector3(-3.1, 10.5, 2)
      for (let i = 0; i < 6; i++)
        effect(halo(i ? '#ff8b21' : '#fff498', i ? 2.45 : 3.1), ground, 0.4 + i * 0.025, (o, f) => {
          o.position.copy(ground).addScaledVector(delta, 1 - f * f)
          o.material.opacity = 1 - f ** 6
        })
      const stone = flat(shard, col)
      effect(stone, ground, 0.46, (o, f) => {
        o.position.copy(ground).addScaledVector(delta, 1 - f * f)
        o.scale.setScalar(0.68)
        o.rotation.set(9 * f, 2 * f, 5 * f)
      })
      pulse(ground, col, e.radius)
      spray(ground, col, 56, 4.2, 1.08)
      return
    }
    if (a) {
      a.cast = t
      a.windup = 0.78
      a.spell = 4
      a.facing = a.root.rotation.y
    }
    const area = school === 'fire' || school === 'death' || school === 'storm' ? 2.45 : e.radius
    pulse(ground, col, area)
    spray(mid, col, 48, 3, 1.11)
    if (school === 'ice') {
      for (let i = 0; i < 24; i++) {
        const angle = (i * Math.PI) / 12
        const radius = area * (0.49 + Math.random() * 0.44)
        const crystal = flat(shard, col)
        const pos = at(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius, 0.45)
        crystal.rotation.set(Math.sin(angle) * 0.48, 0.5, -Math.cos(angle) * 0.48)
        effect(crystal, pos, 1.78, (o, f) => {
          o.scale.set(0.38, Math.min(1, f * 7) * 2.1 * (1 - f * f), 0.32)
          o.material.opacity = 0.87 - f * 0.8
        })
      }
    }
    if (school === 'time') {
      const dial = new T.Group()
      const ring = flat(clock, col)
      ring.scale.setScalar(area * 0.74)
      dial.add(ring)
      for (let i = 0; i < 24; i++) {
        const angle = (i * Math.PI) / 12
        const hand = flat(ticks, col)
        hand.rotation.y = angle
        hand.position.set(Math.sin(angle) * area * 0.66, 0, Math.cos(angle) * area * 0.66)
        hand.scale.set(i % 2 ? 1 : 2.5, 1, i % 2 ? 1 : 1.75)
        dial.add(hand)
      }
      effect(dial, ground, 3, (o, f) => {
        o.rotation.y = -f * 2.7
        o.scale.setScalar(Math.min(1, f * 6))
        o.children.forEach((part) => (part.material.opacity = 1 - f * f))
      })
    }
  }
}
