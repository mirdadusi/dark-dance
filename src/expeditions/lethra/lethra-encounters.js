import { timedWard } from '../timed-ward.js'
import { dials, lethraCenters, lethraZone } from './lethra-plan.js'

// Authoritative scores. The Atlas has a standalone, reward-free rehearsal.
// Its symbol order and time windows are checked against both rooms in tests.
const rooms = [
  null,
  {
    slot: 'parallax',
    name: 'The Many-Faced One',
    level: 39,
    hp: 11250,
    strike: 4,
    steps: [
      { phase: 'moon', seconds: 6, at: 7, label: 'Turn the moon lens' },
      { phase: 'sun', seconds: 4, at: 6, label: 'Turn the sun lens' },
    ],
  },
  {
    slot: 'crown',
    name: 'Azra of the Second Sun',
    level: 43,
    hp: 12900,
    strike: 5,
    steps: [
      { phase: 'east', seconds: 5, at: 14, label: 'Cover the east light' },
      { phase: 'west', seconds: 4, at: 13, label: 'Pass the shade west' },
      { phase: 'shutterEast', seconds: 3, at: 14, label: 'Close the east shutter' },
      { phase: 'shutterWest', seconds: 3, at: 13, label: 'Close the west shutter' },
    ],
  },
]
const ward = timedWard({
  key: 'lethra',
  verb: 'dial',
  centers: lethraCenters,
  points: dials,
  zoneAt: lethraZone,
  rooms,
  // The opaque dial is to the west in Parallax. The closed petal
  // shields the east side of the final chamber.
  hazard: (x, zone) => (zone === 1 ? x > -3 : x < 3),
  wave(zone, boss, events) {
    const sign = zone === 1 ? 1 : -1
    for (const u of [4, 17])
      for (const z of [-55, -42, -29])
        events.push({ type: 'slam', id: boss.id, x: lethraCenters[zone] + sign * u, z, radius: 7 })
  },
})
export const {
  fight: lethraFight,
  lord: lethraLord,
  contains: inLethraArena,
  active: helpedLethra,
  paused: pausedLethra,
  canHit: canHitLethra,
  hit: hitLethra,
  restore: restoreLethraRun,
  awaken: awakenLethra,
  cueLabel,
  operate,
  finish: finishLethra,
  danger: lethraHazard,
  tick: tickLethraFight,
  valid: validLethraFight,
} = ward
export const lethraCommand = (w, i) => (i === 0 ? 'skiff:1' : ward.command(w, i))

export function lethraVolley(w, e, power, shoot) {
  // Parallax leaves a seam between two mirrored fans. Azra fires from
  // six petals in turn, splitting each ray below half health.
  const vault = e.lethraBoss === 1
  const split = e.hp < e.maxHp / 2
  const ray = (yaw, speed) =>
    shoot(w, e, 'shadow', { x: Math.sin(yaw), z: Math.cos(yaw) }, speed, 24, power * 0.55, vault ? 5 : 2, 1)
  if (vault) {
    for (const sign of [-1, 1])
      for (let i = 0; i < (split ? 5 : 3); i++) ray(e.yaw + sign * (0.1 + i * 0.19), 10 - i * 0.6)
  } else {
    for (let i = 0; i < 6; i++) {
      const yaw = e.yaw + ((i + (e.attacks % 2) * 0.5) * Math.PI) / 3
      ray(yaw, 8)
      if (split) ray(yaw + Math.PI / 6, 6)
    }
  }
}
