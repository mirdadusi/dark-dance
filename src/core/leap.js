export const peak = 1.48
export const jumpDelay = 1.65
const flight = 0.74

// The client only requests takeoff. Both simulation and poses evaluate the
// same trajectory on realm time, even if an intermediate packet is missing.
export function liftAt(time, p, takeoff = p.leap) {
  if (takeoff == null || p.hp <= 0 || p.gust) return 0
  const t = (time - takeoff) / flight
  return t > 0 && t < 1 ? peak * 4 * t * (1 - t) : 0
}
export const airborne = (w, p) => liftAt(w.time, p) > 0.72
export function tickLeap(w, p, requested) {
  if (p.leap != null && (w.time - p.leap >= flight || p.gust)) p.leap = null
  if (!requested || p.frozen > 0 || p.gust || p.jumpReady > w.time || w.won) return
  p.leap = w.time
  p.jumpReady = w.time + jumpDelay
}
export function boltHeight(shot, life = shot.life) {
  if (shot.kind === 'fire') return 1.22
  if (shot.kind !== 'arrow') return 1 + 0.09 * Math.sin(life * 5)
  const t = Math.max(0, Math.min(1, life / (shot.span || 16 / 12)))
  return 0.66 + 1.52 * t * (1 - t)
}

// Segment versus standing cylinders. Evaluate clearance at the entry time,
// so sweep order and leap timing are independent of actor list order.
export function sweepContact(actors, shot, x, z, radius, time, delta) {
  const dx = x - shot.x,
    dz = z - shot.z,
    length2 = dx * dx + dz * dz
  let first = Infinity,
    actor
  for (const a of actors) {
    if (!(a.hp > 0)) continue
    const ux = a.x - shot.x,
      uz = a.z - shot.z
    const outside = ux * ux + uz * uz - radius * radius
    let t = 0
    if (outside > 0) {
      const dot = dx * ux + dz * uz
      if (dot <= 0) continue
      const disc = dot * dot - length2 * outside
      if (disc < 0) continue
      t = (dot - Math.sqrt(disc)) / length2
    }
    if (t > 1 || t >= first) continue
    if (
      a.leap != null &&
      shot.kind !== 'fire' &&
      liftAt(time + t * delta, a) > boltHeight(shot, shot.life - t * delta) + 0.08
    )
      continue
    first = t
    actor = a
  }
  return actor ? { actor, fraction: first } : null
}
