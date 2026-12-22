import { createOthrys, validOthrys, wakeOthrys, othrysRest, tickOthrys } from './othrys/othrys.js'
import { restoreOthrysRun } from './othrys/othrys-encounters.js'
import { createMireth, validMireth, wakeMireth, mirethRest, tickMireth } from './mireth/mireth.js'
import { restoreMirethRun } from './mireth/mireth-encounters.js'
import { createAvara, validAvara, wakeAvara, avaraRest, tickAvara } from './avara/avara.js'
import { restoreAvaraRun } from './avara/avara-encounters.js'
import { validFlight } from './avara/avara-flight.js'
import { createLethra, validLethra, wakeLethra, lethraRest, tickLethra } from './lethra/lethra.js'
import { restoreLethraRun } from './lethra/lethra-encounters.js'
import { createDhoram, validDhoram, wakeDhoram, dhoramRest, tickDhoram } from './dhoram/dhoram.js'
import { restoreDhoramRun } from './dhoram/dhoram-encounters.js'
import { createSelka, wakeSelka, validSelka, tickSelka, selkaRest } from './selka/selka.js'
import { restoreSelkaRun } from './selka/selka-encounters.js'
import { flooded } from './selka/selka-plan.js'
import { inNave, inShallows, onEirn } from './eirn/eirn-plan.js'
import { createCoast, tickCoast, validCoast, nearPort } from './eirn/eirn.js'
import { createOrsava, validOrsava, restoreSun, tickOrsava, sunRest, sunSpeed } from './orsava/orsava.js'
import {
  createNorrveil,
  validNorrveil,
  releaseLantern,
  tickNorrveil,
  northRest,
} from './norrveil/norrveil.js'
import { restoreNorthRun } from './norrveil/norrveil-encounters.js'
export { advanceFlight } from './avara/avara-flight.js'
export { recordSpell } from './orsava/orsava.js'
export { releaseLantern }

// A new cycle clears shared puzzle progress, but old character records must
// never count as participants in a later fight with the same boss.
export function createExpeditions(previous) {
  return {
    eirn: { ...createCoast(), run: previous?.eirn?.run ?? 0 },
    orsava: createOrsava(previous?.orsava),
    norrveil: createNorrveil(previous?.norrveil),
    selka: createSelka(previous?.selka),
    dhoram: createDhoram(previous?.dhoram),
    lethra: createLethra(previous?.lethra),
    avara: createAvara(previous?.avara),
    mireth: createMireth(previous?.mireth),
    othrys: createOthrys(previous?.othrys),
  }
}
export const validExpeditions = (w) =>
  validCoast(w) &&
  validOrsava(w) &&
  validNorrveil(w) &&
  validSelka(w) &&
  validDhoram(w) &&
  validLethra(w) &&
  validAvara(w) &&
  validMireth(w) &&
  validOthrys(w)
export function restoreExpeditions(w, party) {
  w.eirn ??= createCoast()
  w.orsava ??= createOrsava()
  w.norrveil ??= createNorrveil()
  w.selka ??= createSelka()
  w.dhoram ??= createDhoram()
  w.lethra ??= createLethra()
  w.avara ??= createAvara()
  w.mireth ??= createMireth()
  w.othrys ??= createOthrys()
  if (party) releaseLantern(w)
}

// Only personal quest stages travel with a profile. Cosmetics and bonuses
// are derived, and combat credit is restored separately on the same world.
const stage = (n, max = 6) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0)
export function expeditionProgress(profile) {
  const othrysQuest = stage(profile?.othrysQuest, 8)
  const mirethQuest = stage(profile?.mirethQuest, 8)
  return {
    eirnQuest: stage(profile?.eirnQuest),
    sunQuest: stage(profile?.sunQuest),
    northQuest: stage(profile?.northQuest),
    selkaQuest: stage(profile?.selkaQuest),
    dhoramQuest: stage(profile?.dhoramQuest, 7),
    tuning: profile?.dhoramQuest === 4 ? stage(profile.tuning, 2) : 0,
    lethraQuest: stage(profile?.lethraQuest, 8),
    bearing: profile?.lethraQuest === 4 ? stage(profile.bearing, 7) : 0,
    avaraQuest: stage(profile?.avaraQuest, 8),
    knots: profile?.avaraQuest === 4 ? stage(profile.knots, 2) : 0,
    othrysQuest,
    weights: othrysQuest === 1 && profile.weights !== 6 ? stage(profile.weights, 7) : 0,
    mirethQuest,
    lamps: mirethQuest >= 2 ? 3 : mirethQuest === 1 ? stage(profile.lamps, 2) : 0,
  }
}
export function expeditionBonuses(p) {
  if (p.eirnQuest === 6) p.maxMp += 12
  p.sunMantle = p.sunQuest === 6
  if (p.sunMantle) p.power += 6
  p.starMantle = p.northQuest === 6
  if (p.starMantle) p.power += 7
}
export const emptyRuns = Object.freeze({
  bridalRun: 0,
  sunRun: 0,
  northRun: 0,
  selkaRun: 0,
  dhoramRun: 0,
  lethraRun: 0,
  avaraRun: 0,
  mirethRun: 0,
  othrysRun: 0,
  gust: 0,
  drill: 0,
  tether: false,
  tetherBeat: 0,
})
export function resumeExpeditions(w, hero, player) {
  if (w.eirn.fighting && inNave(hero) && player.bridalRun === w.eirn.run) hero.bridalRun = player.bridalRun
  restoreSun(w, hero, player)
  restoreNorthRun(w, hero, player)
  wakeSelka(w, hero)
  restoreSelkaRun(w, hero, player)
  wakeDhoram(w, hero)
  restoreDhoramRun(w, hero, player)
  wakeLethra(w, hero)
  restoreLethraRun(w, hero, player)
  wakeAvara(w, hero)
  restoreAvaraRun(w, hero, player)
  wakeMireth(w, hero)
  restoreMirethRun(w, hero, player)
  wakeOthrys(w, hero)
  restoreOthrysRun(w, hero, player)
  if (player.gust && validFlight(player)) hero.gust = player.gust
}

export const expeditionRest = (p) =>
  dhoramRest(p) ||
  lethraRest(p) ||
  avaraRest(p) ||
  mirethRest(p) ||
  othrysRest(p) ||
  selkaRest(p) ||
  northRest(p) ||
  sunRest(p) ||
  (onEirn(p.x) && (nearPort(p, 1) || nearPort(p, 3)))
export const expeditionSpeed = (p, time) =>
  flooded(p, time) ? 3.4 : inShallows(p, time) ? 3.65 : sunSpeed(p, time)
export function tickExpeditions(w, players, dt, events, damage, spawn) {
  if (w.eirn.renew || w.eirn.fighting) tickCoast(w, players, dt, events, damage, spawn)
  tickOrsava(w, players, dt, events, damage, spawn)
  tickNorrveil(w, players, dt, events, damage, spawn)
  tickSelka(w, players, dt, events, damage, spawn)
  tickDhoram(w, players, dt, events, damage, spawn)
  tickLethra(w, players, dt, events, damage, spawn)
  tickAvara(w, players, dt, events, damage, spawn)
  tickMireth(w, players, dt, events, damage, spawn)
  tickOthrys(w, players, dt, events, damage, spawn)
}
