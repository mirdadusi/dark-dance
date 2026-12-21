import { timedWard } from '../timed-ward.js'
import { bells, dhoramCenters, dhoramZone } from './dhoram-plan.js'

// Times in simulation seconds. The Atlas rehearsal has a separate,
// reward-free timeline. A regression test compares both scores.
const rooms = [
  null,
  {
    slot: 'choir',
    name: 'The Hollow Cantor',
    level: 33,
    hp: 9050,
    strike: 4,
    steps: [
      { phase: 'low', seconds: 5, at: 6, label: 'Ring the low bell' },
      { phase: 'high', seconds: 3, at: 7, label: 'Answer high' },
      { phase: 'echo', seconds: 3, at: 6, label: 'Echo the low bell' },
    ],
  },
  {
    slot: 'crucible',
    name: 'Inara, Heart of the Forge',
    level: 37,
    hp: 10500,
    strike: 5,
    steps: [
      { phase: 'vent', seconds: 5, at: 14, label: 'Vent the bed' },
      { phase: 'quench', seconds: 4, at: 13, label: 'Quench the mould' },
      { phase: 'steam', seconds: 3, at: 14, label: 'Vent the steam' },
    ],
  },
]

const ward = timedWard({
  key: 'dhoram',
  verb: 'bell',
  centers: dhoramCenters,
  points: bells,
  zoneAt: dhoramZone,
  rooms,
  // In the Choir flee west to the hinged wall. In the Crucible the cooling
  // strips at ±6 stay safe while the three seams erupt.
  hazard: (x, zone) => (zone === 1 ? x > -3 : Math.abs(x) < 3 || Math.abs(Math.abs(x) - 14) < 3),
  wave(zone, boss, events) {
    for (const u of zone === 1 ? [4, 17] : [-14, 0, 14])
      for (const z of [-55, -42, -29])
        events.push({ type: 'slam', id: boss.id, x: dhoramCenters[zone] + u, z, radius: zone === 1 ? 7 : 3 })
  },
})
export const {
  fight: dhoramFight,
  lord: dhoramLord,
  contains: inDhoramArena,
  active: helpedDhoram,
  paused: pausedDhoram,
  canHit: canHitDhoram,
  hit: hitDhoram,
  restore: restoreDhoramRun,
  awaken: awakenDhoram,
  cueLabel,
  operate,
  finish: finishDhoram,
  danger: dhoramHazard,
  tick: tickDhoramFight,
  valid: validDhoramFight,
} = ward
export const dhoramCommand = (w, i) => (i === 0 ? 'cage:1' : ward.command(w, i))

export function dhoramVolley(w, e, power, shoot) {
  // A fan of notes converges on the target. Inara seals the whole floor
  // with a ring instead. The gaps shrink as either enemy loses health.
  const cantor = e.dhoramBoss === 1
  const n = (cantor ? 5 : 10) + (e.hp < e.maxHp / 2 ? 4 : 0)
  for (let i = 0; i < n; i++) {
    const yaw = e.yaw + (cantor ? ((i - (n - 1) / 2) * 1.48) / (n - 1) : (2 * Math.PI * i) / n)
    shoot(
      w,
      e,
      'shadow',
      { x: Math.sin(yaw), z: Math.cos(yaw) },
      cantor ? 9 : 7,
      22,
      power * 0.54,
      cantor ? 2 : 1,
      1,
    )
  }
}
