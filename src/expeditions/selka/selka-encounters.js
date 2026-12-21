import { reeds, selkaCenters, selkaZone } from './selka-plan.js'

import { timedWard } from '../timed-ward.js'
export { emptyFight } from '../timed-ward.js'

const rooms = [
  null,
  {
    slot: 'mill',
    name: 'Vessa, the Brine Bride',
    level: 27,
    hp: 7050,
    strike: 5,
    steps: [
      { phase: 'inlet', seconds: 6, at: 6, label: 'Open the inlet' },
      { phase: 'drain', seconds: 4, at: 7, label: 'Drain the pit' },
    ],
  },
  {
    slot: 'vault',
    name: 'Hadrun, Eater of Stars',
    level: 31,
    hp: 8300,
    strike: 6,
    steps: [
      { phase: 'ford', seconds: 5, at: 13, label: 'Cross the ford' },
      { phase: 'gate', seconds: 4, at: 14, label: 'Drop the root gate' },
      { phase: 'back', seconds: 4, at: 13, label: 'Cross back over the ford' },
    ],
  },
]
const ward = timedWard({
  key: 'selka',
  verb: 'reed',
  centers: selkaCenters,
  points: reeds,
  zoneAt: selkaZone,
  rooms,
  hazard: (x, zone) => (zone === 1 ? Math.abs(x) < 5 : Math.abs(x) > 5),
  wave(zone, boss, events) {
    for (const u of zone === 1 ? [0] : [-14, 14])
      for (const z of [-55, -42, -29])
        events.push({ type: 'slam', id: boss.id, x: selkaCenters[zone] + u, z, radius: zone === 1 ? 5 : 8 })
  },
})
export const {
  fight: selkaFight,
  lord: selkaLord,
  contains: inSelkaArena,
  active: helpedSelka,
  paused: pausedSelka,
  canHit: canHitSelka,
  hit: hitSelka,
  restore: restoreSelkaRun,
  awaken: awakenSelka,
  cueLabel,
  operate,
  finish: finishSelka,
  danger: selkaHazard,
  tick: tickSelkaFight,
  valid: validSelkaFight,
} = ward
export const selkaCommand = (w, i) => (i === 0 ? 'river:1' : ward.command(w, i))

export function selkaVolley(w, e, power, shoot) {
  const mill = e.selkaBoss === 1
  const n = e.hp < e.maxHp / 2 ? 9 : 5
  for (let i = 0; i < n; i++) {
    const yaw = e.yaw + (i - (n - 1) / 2) * (mill ? 0.36 : 0.25)
    shoot(
      w,
      e,
      'shadow',
      { x: Math.sin(yaw), z: Math.cos(yaw) },
      mill ? 8 : 11,
      20,
      power * 0.52,
      5,
      mill ? 1 : 0,
    )
  }
}
