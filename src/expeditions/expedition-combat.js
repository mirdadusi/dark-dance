import {
  inOthrysArena,
  pausedOthrys,
  canHitOthrys,
  hitOthrys,
  helpedOthrys,
  othrysVolley,
  pressAim,
  underRib,
} from './othrys/othrys-encounters.js'
import { othrysDefeat } from './othrys/othrys.js'
import {
  inMirethArena,
  pausedMireth,
  canHitMireth,
  hitMireth,
  helpedMireth,
  mirethVolley,
  markReflection,
  sampleReflection,
} from './mireth/mireth-encounters.js'
import { mirethDefeat } from './mireth/mireth.js'
export { followReflection } from './mireth/mireth-encounters.js'
import {
  inAvaraArena,
  pausedAvara,
  canHitAvara,
  hitAvara,
  helpedAvara,
  avaraVolley,
} from './avara/avara-encounters.js'
import { avaraDefeat } from './avara/avara.js'
import {
  inLethraArena,
  pausedLethra,
  canHitLethra,
  hitLethra,
  helpedLethra,
  lethraVolley,
} from './lethra/lethra-encounters.js'
import { lethraDefeat } from './lethra/lethra.js'
import {
  inDhoramArena,
  pausedDhoram,
  canHitDhoram,
  hitDhoram,
  helpedDhoram,
  dhoramVolley,
} from './dhoram/dhoram-encounters.js'
import { dhoramDefeat } from './dhoram/dhoram.js'
import {
  inSelkaArena,
  pausedSelka,
  canHitSelka,
  hitSelka,
  helpedSelka,
  selkaVolley,
} from './selka/selka-encounters.js'
import { selkaDefeat } from './selka/selka.js'
import { inNave } from './eirn/eirn-plan.js'
import { endVessa, hitVessa } from './eirn/eirn.js'
import { inArena, canHitSun, sunHit, contributed, sunDefeat, sunVolley } from './orsava/orsava.js'
import {
  inChoir,
  canHitNorth,
  northHit,
  helpedNorth,
  pausedNorth,
  northVolley,
} from './norrveil/norrveil-encounters.js'
import { northDefeat } from './norrveil/norrveil.js'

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
const river = encounters({
  contains: inSelkaArena,
  paused: pausedSelka,
  canHit: canHitSelka,
  hit: hitSelka,
  active: helpedSelka,
  defeat: selkaDefeat,
  volley: selkaVolley,
})
const bells = encounters({
  contains: inDhoramArena,
  paused: pausedDhoram,
  canHit: canHitDhoram,
  hit: hitDhoram,
  active: helpedDhoram,
  defeat: dhoramDefeat,
  volley: dhoramVolley,
})
const dials = encounters({
  contains: inLethraArena,
  paused: pausedLethra,
  canHit: canHitLethra,
  hit: hitLethra,
  active: helpedLethra,
  defeat: lethraDefeat,
  volley: lethraVolley,
})
const lines = encounters({
  contains: inAvaraArena,
  paused: pausedAvara,
  canHit: canHitAvara,
  hit: hitAvara,
  active: helpedAvara,
  defeat: avaraDefeat,
  volley: avaraVolley,
})
const roots = encounters({
  contains: inMirethArena,
  paused: pausedMireth,
  canHit: canHitMireth,
  hit: hitMireth,
  active: helpedMireth,
  defeat: mirethDefeat,
  volley: mirethVolley,
})
// The two orchard attacks use their own volleys from the first opening.
// Only Liora samples a bounded trace during the telegraphed wind-up.
roots[1].mark = markReflection
roots[1].sample = sampleReflection
roots[1].volleyFirst = roots[2].volleyFirst = true
const wheels = encounters({
  contains: inOthrysArena,
  paused: pausedOthrys,
  canHit: canHitOthrys,
  hit: hitOthrys,
  active: helpedOthrys,
  defeat: othrysDefeat,
  volley: othrysVolley,
})
wheels[1].aim = pressAim
wheels[1].shelter = underRib
wheels[2].volleyFirst = true
export function expeditionBoss(e) {
  if (e.kind !== 'warden') return null
  if (e.vessa) return bride
  if (e.sunBoss) return sun[e.sunBoss]
  if (e.northBoss) return north[e.northBoss]
  if (e.selkaBoss) return river[e.selkaBoss]
  if (e.dhoramBoss) return bells[e.dhoramBoss]
  if (e.lethraBoss) return dials[e.lethraBoss]
  if (e.avaraBoss) return lines[e.avaraBoss]
  if (e.mirethBoss) return roots[e.mirethBoss]
  return wheels[e.othrysBoss]
}
