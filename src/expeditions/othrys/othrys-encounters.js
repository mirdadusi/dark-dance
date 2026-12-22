import { floors } from '../abyss/abyss-plan.js'
import { timedWard } from '../timed-ward.js'
import { AXIS, FORGE, stations, othrysCenters, othrysZone, sheltered } from './othrys-plan.js'

const rooms = [
  null,
  {
    slot: 'forge',
    name: floors[4].boss,
    level: 57,
    hp: 19800,
    strike: 5,
    steps: [
      { phase: 'stamp', seconds: 5, at: 6, label: 'Stamp the first face' },
      { phase: 'turn', seconds: 3, at: 7, label: 'Turn the die' },
      { phase: 'stampAgain', seconds: 3, at: 6, label: 'Stamp the reverse' },
    ],
  },
  {
    slot: 'axis',
    name: floors[5].boss,
    level: 61,
    hp: 22500,
    strike: 6,
    steps: [
      { phase: 'wind', seconds: 6, at: 13, label: 'Wind the outer chain' },
      { phase: 'lock', seconds: 5, at: 14, label: 'Lock the outer ring' },
      { phase: 'windMiddle', seconds: 4, at: 13, label: 'Wind the middle chain' },
      { phase: 'lockMiddle', seconds: 4, at: 14, label: 'Lock the middle ring' },
      { phase: 'windInner', seconds: 3, at: 13, label: 'Wind the inner chain' },
      { phase: 'lockInner', seconds: 3, at: 14, label: 'Lock the inner ring' },
    ],
  },
]
const ward = timedWard({
  key: 'othrys',
  verb: 'cog',
  centers: othrysCenters,
  points: stations,
  zoneAt: othrysZone,
  rooms,
  hazard: (u, zone, z) => !sheltered(u, z, zone),
  wave(zone, boss, events) {
    for (const u of [-12, 0, 12])
      for (const z of [-54, -42, -26])
        events.push({ type: 'slam', id: boss.id, x: othrysCenters[zone] + u, z, radius: 2.5 })
  },
})

export const {
  fight: othrysFight,
  lord: othrysLord,
  contains: inOthrysArena,
  active: helpedOthrys,
  paused: pausedOthrys,
  canHit: canHitOthrys,
  hit: hitOthrys,
  restore: restoreOthrysRun,
  awaken: awakenOthrys,
  cueLabel,
  finish: finishOthrys,
  danger: othrysHazard,
  tick: tickOthrysFight,
  valid: validOthrysFight,
} = ward
export const othrysCommand = (w, i) => (i === 0 ? 'rail:1' : ward.command(w, i))

// Lock Inara's first blow to the last operator's footprint. A second
// player drawing aggro or stepping to the press cannot move the mark.
export function operate(w, p, i, nonce, events) {
  if (!ward.operate(w, p, i, nonce, events)) return false
  if (i === 6 && w.othrys.forge.phase === 'strike') {
    const e = othrysLord(w, 1)
    e.pressMark = { x: p.x, z: p.z }
    e.cd = 0.65
    e.attacks = 0
  } else if (i === 14 && w.othrys.axis.phase === 'strike') {
    const e = othrysLord(w, 2)
    e.cd = 0.65
    e.attacks = 0
  }
  return true
}
export function pressAim(e, target) {
  const aim = e.pressMark ?? target
  delete e.pressMark
  return aim
}
export const underRib = (p) => sheltered(p.x - FORGE, p.z, 1)

export function othrysVolley(w, e, power, shoot) {
  if (e.othrysBoss === 1) {
    // Two streams of sparks on either side leave a still channel.
    for (const offset of [-0.62, -0.36, 0.36, 0.62]) {
      const heading = e.yaw + offset
      shoot(w, e, 'shadow', { x: Math.sin(heading), z: Math.cos(heading) }, 12, 19, power * 0.49, 0, 1)
    }
    return
  }
  // The broken wheel emits a spoke through all three rings. Both halves
  // of the missing tooth point to the marked gap on the near side.
  const source = { id: e.id, kind: e.kind, x: AXIS, z: -42 }
  const count = e.hp < e.maxHp / 2 ? 26 : 20
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2
    if (Math.cos(angle) > 0.88) continue
    shoot(w, source, 'shadow', { x: Math.sin(angle), z: Math.cos(angle) }, 11, 21, power * 0.6, 0, 1)
  }
}
