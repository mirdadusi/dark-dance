import { inNave } from './eirn-plan.js'
import { endVessa, hitVessa } from './eirn.js'
import { inArena, canHitSun, sunHit, contributed, sunDefeat, sunVolley } from './orsava.js'
import {
  inChoir,
  canHitNorth,
  northHit,
  helpedNorth,
  pausedNorth,
  northVolley,
} from './norrveil-encounters.js'
import { northDefeat } from './norrveil.js'

// Each expedition owns the encounter state. The combat loop only asks for
// the relevant hooks. The hot path never allocates a strategy per hit.
const bride = {
  contains: inNave,
  paused: () => false,
  canHit: (w, p) => inNave(p) && w.eirn.exposed > 0,
  hit: hitVessa,
  active: (w, p) => p.hp > 0 && inNave(p) && p.bridalRun === w.eirn.run,
  defeat: endVessa,
  volley(w, e, power, shoot) {
    const n = e.hp < e.maxHp / 2 ? 11 : 7
    for (let i = 0; i < n; i++) {
      const yaw = e.yaw + (2 * Math.PI * i) / n
      shoot(w, e, 'shadow', { x: Math.sin(yaw), z: Math.cos(yaw) }, 7, 18, power * 0.53, 2, 1)
    }
  },
}

function encounters({ contains, paused, canHit, hit, active, defeat, volley }) {
  return [
    null,
    ...[1, 2].map((zone) => ({
      contains: (p) => contains(p, zone),
      paused: (w) => paused(w, zone),
      canHit: (w, p) => canHit(w, p, zone),
      hit: (w, p) => hit(w, p, zone),
      active: (w, p) => active(w, p, zone),
      defeat,
      volley,
    })),
  ]
}

const sun = encounters({
  contains: inArena,
  paused: (w, zone) => zone === 2 && !w.orsava.court.open,
  canHit: canHitSun,
  hit: sunHit,
  active: contributed,
  defeat: sunDefeat,
  volley: sunVolley,
})
const north = encounters({
  contains: inChoir,
  paused: pausedNorth,
  canHit: canHitNorth,
  hit: northHit,
  active: helpedNorth,
  defeat: northDefeat,
  volley: northVolley,
})
export function expeditionBoss(e) {
  if (e.kind !== 'warden') return null
  return e.vessa ? bride : e.sunBoss ? sun[e.sunBoss] : north[e.northBoss]
}
