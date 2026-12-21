import { floors } from '../abyss/abyss-plan.js'
import { timedWard } from '../timed-ward.js'
import { lines, avaraCenters, avaraZone, BASILICA, GAOL_LANE, KEEL, alarmBounds } from './avara-plan.js'

// The double trim uses four distinct phases even though it has two handles.
// Reusing these wardens never touches their original Abyss floor records.
const rooms = [
  null,
  {
    slot: 'gaol',
    name: floors[3].boss,
    level: 45,
    hp: 13800,
    strike: 5,
    steps: [
      { phase: 'lower', seconds: 6, at: 6, label: 'Lower the cage' },
      { phase: 'brake', seconds: 4, at: 7, label: 'Set the brake' },
    ],
  },
  {
    slot: 'basilica',
    name: floors[0].boss,
    level: 49,
    hp: 15600,
    strike: 5,
    steps: [
      { phase: 'starboard', seconds: 5, at: 14, label: 'Haul starboard' },
      { phase: 'port', seconds: 4, at: 13, label: 'Haul port' },
      { phase: 'starboardAgain', seconds: 4, at: 14, label: 'Haul starboard again' },
      { phase: 'portAgain', seconds: 3, at: 13, label: 'Haul port again' },
    ],
  },
]
const ward = timedWard({
  key: 'avara',
  verb: 'line',
  centers: avaraCenters,
  points: lines,
  zoneAt: avaraZone,
  rooms,
  hazard: (x, zone) => (zone === 1 ? Math.abs(x) < GAOL_LANE : Math.abs(x) > KEEL),
  wave(zone, boss, events) {
    for (const [u, width] of alarmBounds(zone)) {
      const radius = width / 2
      for (let z = -64 + radius; z < -20; z += radius * 2)
        events.push({ type: 'slam', id: boss.id, x: avaraCenters[zone] + u, z, radius })
    }
  },
})
export const {
  fight: avaraFight,
  lord: avaraLord,
  contains: inAvaraArena,
  active: helpedAvara,
  paused: pausedAvara,
  canHit: canHitAvara,
  hit: hitAvara,
  restore: restoreAvaraRun,
  awaken: awakenAvara,
  cueLabel,
  operate,
  finish: finishAvara,
  danger: avaraHazard,
  tick: tickAvaraFight,
  valid: validAvaraFight,
} = ward
export const avaraCommand = (w, i) => (i === 0 ? 'kite:1' : ward.command(w, i))

export function avaraVolley(w, e, power, shoot) {
  const furious = e.hp < e.maxHp / 2
  if (e.avaraBoss === 1) {
    // The links follow the same locked heading at different speeds. Sidestep
    // once and stay out of the old line until the last link passes.
    const heading = { x: Math.sin(e.yaw), z: Math.cos(e.yaw) }
    for (const speed of furious ? [16, 12, 9, 7] : [15, 10, 7])
      shoot(w, e, 'shadow', heading, speed, 23, power * 0.46, 1, 1)
    return
  }
  // Two rows of spray race inwards. End each ray before the protected
  // central keel, including the contact radius of a hostile projectile.
  for (const side of [-1, 1]) {
    const dir = { x: -side, z: 0 }
    const x = BASILICA + side * 17
    const gap = 17 - KEEL - 0.65
    for (let i = furious ? -4 : -3; i <= (furious ? 4 : 3); i++) {
      const z = e.tz + i * 1.65
      if (z < -64 || z > -20) continue
      shoot(w, { id: e.id, kind: e.kind, x, z }, 'shadow', dir, furious ? 11 : 9, gap, power * 0.58, 2, 1)
    }
  }
}
