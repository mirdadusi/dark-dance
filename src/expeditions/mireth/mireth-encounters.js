import { floors } from '../abyss/abyss-plan.js'
import { timedWard } from '../timed-ward.js'
import { roots, mirethCenters, mirethZone, NURSERY, sheltered } from './mireth-plan.js'

const rooms = [
  null,
  {
    slot: 'grove',
    name: floors[1].boss,
    level: 51,
    hp: 16300,
    strike: 4,
    steps: [
      { phase: 'lamp', seconds: 5, at: 6, label: 'Raise the lamp' },
      { phase: 'veil', seconds: 4, at: 7, label: 'Draw the veil' },
      { phase: 'lampAgain', seconds: 3, at: 6, label: 'Raise the lamp again' },
    ],
  },
  {
    slot: 'nursery',
    name: floors[2].boss,
    level: 55,
    hp: 18400,
    strike: 6,
    steps: [
      { phase: 'cut', seconds: 6, at: 13, label: 'Cut the root' },
      { phase: 'bind', seconds: 4, at: 14, label: 'Bind the graft' },
      { phase: 'cutAgain', seconds: 3, at: 13, label: 'Cut the second root' },
      { phase: 'bindAgain', seconds: 3, at: 14, label: 'Bind the second graft' },
    ],
  },
]
const ward = timedWard({
  key: 'mireth',
  verb: 'root',
  centers: mirethCenters,
  points: roots,
  zoneAt: mirethZone,
  rooms,
  hazard: (u, zone, z) => !sheltered(u, z, zone),
  wave(zone, boss, events) {
    // The full warning surface comes from the same analytic boundaries as damage.
    // These small bursts mark water breaking on the centre of the floor.
    for (const z of [-60, -50, -40, -30, -24])
      events.push({
        type: 'slam',
        id: boss.id,
        x: mirethCenters[zone] + (zone === 1 ? 6 : 0),
        z,
        radius: 1.75,
      })
  },
})
export const {
  fight: mirethFight,
  lord: mirethLord,
  contains: inMirethArena,
  active: helpedMireth,
  paused: pausedMireth,
  canHit: canHitMireth,
  hit: hitMireth,
  restore: restoreMirethRun,
  awaken: awakenMireth,
  cueLabel,
  operate,
  finish: finishMireth,
  danger: mirethHazard,
  tick: tickMirethFight,
  valid: validMirethFight,
} = ward
export const mirethCommand = (w, i) => (i === 0 ? 'rush:1' : ward.command(w, i))

// Record a bounded polyline only during the raised mirror. Never follow
// the target after release. The mage can step sideways out of the trail.
export function markReflection(e, target) {
  if (target) e.mirrorTrace = { mage: target.id, trail: [{ x: target.x, z: target.z }] }
  else delete e.mirrorTrace
}
export function sampleReflection(e, w) {
  const mark = e.mirrorTrace
  if (!mark) return
  const p = w.players[mark.mage]
  if (!p || p.hp <= 0 || !inMirethArena(p, 1)) return
  const last = mark.trail.at(-1),
    d = Math.hypot(last.x - p.x, last.z - p.z)
  if (d >= 0.45 && d <= 5 && mark.trail.length < 10) mark.trail.push({ x: p.x, z: p.z })
}
export function followReflection(b, dt) {
  const trace = b.reflections
  // A contact step is at most 0.4 m. Ignore a waypoint if the next
  // step will already reach it. Straight motion continues past the end.
  while (trace.length) {
    const pt = trace[0],
      dx = pt.x - b.x,
      dz = pt.z - b.z,
      d = Math.hypot(dx, dz)
    if (d <= dt * 12) {
      trace.shift()
      continue
    }
    b.vx = (12 * dx) / d
    b.vz = (12 * dz) / d
    return
  }
  delete b.reflections
}
export function mirethVolley(w, e, power, shoot) {
  if (e.mirethBoss === 1) {
    const trail = e.mirrorTrace?.trail ?? [{ x: e.tx, z: e.tz }]
    // The projected warning remains in place until the next attack. The
    // projectile consumes a private copy without moving the drawn trail.
    const heading = { x: Math.sin(e.yaw), z: Math.cos(e.yaw) }
    const distance = Math.hypot(e.x - e.tx, e.z - e.tz)
    const bolt = shoot(w, e, 'shadow', heading, 12, Math.min(25, distance + 6), power * 0.68, 2, 1)
    bolt.reflections = trail.slice()
    return
  }
  // A dark current sweeps the central furrow and two outer channels.
  // Even the widened second surge leaves the raised beds clear.
  for (const lane of [-12, 0, 12]) {
    for (const u of e.hp < e.maxHp / 2 ? [-1, 0, 1] : [-0.5, 0.5]) {
      const source = { id: e.id, kind: e.kind, x: NURSERY + lane + u, z: -51 }
      shoot(w, source, 'shadow', { x: 0, z: 1 }, 16, 30, power * 0.53, 1, 1)
    }
  }
}
