import { xpFor, xpUntil } from '../../core/ascent.js'
import { cutter, reeds, selkaCenters, selkaZone, waterPhase } from './selka-plan.js'
import {
  emptyFight,
  awakenSelka,
  finishSelka,
  helpedSelka,
  cueLabel,
  operate,
  tickSelkaFight,
  validSelkaFight,
} from './selka-encounters.js'
export { selkaCommand, selkaLord, selkaFight, inSelkaArena, selkaHazard } from './selka-encounters.js'

const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
export const atGullwatch = (p) => distance(p, cutter) <= 4
// Keep the altar and the two wheels disjoint, including their activation radii.
export const nearReed = (p, i) => distance(p, reeds[i]) <= (i === 0 ? 4 : reeds[i].zone ? 3.2 : 3.5)
export const selkaRest = (p) => selkaZone(p.x) === 0 && (nearReed(p, 1) || nearReed(p, 8) || nearReed(p, 9))
const tell = (events, p, name, message) =>
  events.push({ type: 'quest', id: p.id, x: p.x, z: p.z, name, message })
export const selkaRewards = [
  [135, 26, 2],
  [275, 27, 5],
  [210, 29, 3],
  [490, 31, 8],
].map(([gold, level, percent]) => [gold, Math.round((xpFor(level) * percent) / 100)])
export function createSelka(previous) {
  return { mill: emptyFight(previous?.mill.run), vault: emptyFight(previous?.vault.run), renew: [0, 0, 0] }
}
export function selkaAction(w, p, i) {
  const stage = p.selkaQuest
  if (i === 0) return 'Return to Gullwatch'
  if (i === 1 && !stage) return 'Read Linn’s soundings'
  if (i === 2 && stage === 1)
    return waterPhase(w.time) === 'flood' ? 'Lift the flood key from the roof' : 'Winch up the flood key'
  if (i === 4) return 'Return to Reedcross'
  if (i === 11) return 'Return to Highweir'
  if (stage < 2) return null
  if (i === 3) return 'Enter the Drowned Mill'
  const { mill, vault } = w.selka
  if (i === 5 && !mill.fighting && w.time >= mill.until) return 'Awaken Vessa'
  if (i === 6 || i === 7) return cueLabel(w, p, i)
  if (i === 8 && stage === 3) return 'Fit the wheel axle'
  if (i === 9 && stage === 4) return 'Align Yrsa’s chart'
  if (stage >= 4 && (i === 15 || i === 16)) return reeds[i].name
  if (stage < 5) return null
  if (i === 10) return 'Enter Root Vault'
  if (i === 12 && !vault.fighting && w.time >= vault.until) return 'Awaken Hadrun'
  if (i === 13 || i === 14) return cueLabel(w, p, i)
  return null
}

// Wake only the packs near a visited room, reusing Hollow and Ash Knight.
// The road and hall sentries cannot respawn on top of a passing player.
const packs = [
  [
    [78, 26],
    [-25, 28],
  ],
  [[0, 27]],
  [[0, 31]],
]
// Online players can rejoin a zone after its last visitor left and its
// timer went dormant. Let the next clearance check handle the respawn.
export function wakeSelka(w, p) {
  if (p.id === 'me') return
  const zone = selkaZone(p.x)
  if (zone >= 0 && !w.selka.renew[zone]) w.selka.renew[zone] = w.time + 0.1
}
function populate(w, zone, spawn) {
  if (w.selka.renew[zone] > w.time) return
  for (const [z, level] of packs[zone])
    for (const side of [-1, 1]) {
      if (w.enemies.some((e) => e.selkaPack === zone && e.bank === z && e.side === side)) continue
      const e = spawn(w, side === 1 ? 'wraith' : 'knight', selkaCenters[zone] + side * 4, z, level)
      Object.assign(e, { selkaPack: zone, bank: z, side })
    }
  w.selka.renew[zone] = w.time + 180
}
export function riverCutter(w, p, returning, events, { notice, spawn, relocate }) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearReed(p, 0)) return notice('Board at the southern pier in Reedcross.')
    return relocate(w, p, cutter, 'Gullwatch', events)
  }
  if (!atGullwatch(p)) return notice('Find the river cutter in Gullwatch, Eirn.')
  populate(w, 0, spawn)
  relocate(w, p, reeds[0], 'Selka · Reedcross', events)
}
function pay(p, chapter, events, gainXP) {
  const [gold, budget] = selkaRewards[chapter]
  const xp = Math.min(budget, xpUntil(p))
  if (xp) gainXP(p, xp, events)
  p.gold = Math.min(1e9, p.gold + gold)
  return gold + ' gold' + (xp ? ' · ' + xp + ' XP' : '')
}
const gates = { 3: 4, 4: 3, 10: 11, 11: 10, 15: 16, 16: 15 }
export function visitSelka(w, p, i, events, { notice, spawn, relocate, gainXP, nonce }) {
  if (!nearReed(p, i)) return notice('Move closer to ' + reeds[i].name + '.')
  const label = selkaAction(w, p, i)
  if (!label) return notice('Follow the current marker on the Selka chart.')
  if (gates[i]) {
    if (p.combat > 0) return notice('Wait five seconds after combat to cross.')
    const dest = reeds[gates[i]]
    populate(w, dest.zone, spawn)
    return relocate(w, p, dest, reeds[i].name, events)
  }
  switch (i) {
    case 1:
      p.selkaQuest = 1
      return tell(
        events,
        p,
        'Against the River',
        'Linn marked a roof west of the quay. Work the tollhouse winch for the flood key.',
      )
    case 2:
      p.selkaQuest = 2
      return tell(
        events,
        p,
        'Flood key recovered',
        pay(p, 0, events, gainXP) + ' · Take the key to the Drowned Mill.',
      )
    case 8:
      p.selkaQuest = 4
      return tell(
        events,
        p,
        'Aqueduct lift restored',
        'Ride freely between cities. Align Yrsa’s chart in Highweir to find Root Vault.',
      )
    case 9:
      p.selkaQuest = 5
      return tell(
        events,
        p,
        'The upstream cedar',
        pay(p, 2, events, gainXP) + ' · The gate to Root Vault opens.',
      )
    case 5:
    case 12: {
      const boss = awakenSelka(w, reeds[i].zone, events, spawn)
      return tell(
        events,
        p,
        boss.name,
        i === 5
          ? 'Open the inlet, drain the pit and strike when the altar dries.'
          : 'Cross the ford, drop the root gate, cross back and strike the reflection.',
      )
    }
    default:
      if (!operate(w, p, i, nonce, events)) return notice('The water has turned. Read the next signal.')
  }
}

export function selkaDefeat(w, boss, events, award, gainXP) {
  const zone = boss.selkaBoss
  finishSelka(w, boss, true)
  for (const p of Object.values(w.players)) {
    if (!helpedSelka(w, p, zone)) continue
    award(w, p, boss, events)
    if (zone === 1 && p.selkaQuest === 2) {
      p.selkaQuest = 3
      tell(
        events,
        p,
        'The Drowned Mill · complete',
        pay(p, 1, events, gainXP) + ' · Take the wheel axle to Highweir.',
      )
    } else if (zone === 2 && p.selkaQuest === 5) {
      p.selkaQuest = 6
      tell(
        events,
        p,
        'Against the River · complete',
        pay(p, 3, events, gainXP) + ' · The river runs towards the sea again.',
      )
    } else tell(events, p, boss.name, 'Victory · the waters settle.')
  }
}
export function tickSelka(w, players, dt, events, damage, spawn) {
  const { renew, mill, vault } = w.selka
  for (let zone = 0; zone < 3; zone++) {
    if (!renew[zone] || renew[zone] > w.time) continue
    const here = players.filter((p) => selkaZone(p.x) === zone)
    if (!here.length) renew[zone] = 0
    else if (here.some((p) => packs[zone].some(([z]) => Math.abs(p.z - z) < 12))) renew[zone] = w.time + 30
    else populate(w, zone, spawn)
  }
  if (!w.won && mill.fighting) tickSelkaFight(w, 1, players, dt, events, damage)
  if (!w.won && vault.fighting) tickSelkaFight(w, 2, players, dt, events, damage)
}
export function validSelka(w) {
  const bosses = w.enemies.filter((e) => e.selkaBoss != null)
  const guards = w.enemies.filter((e) => e.selkaPack != null)
  if (w.selka == null) return !bosses.length && !guards.length
  const { renew } = w.selka
  if (
    !Array.isArray(renew) ||
    renew.length !== 3 ||
    !renew.every((t) => Number.isFinite(t) && t >= 0) ||
    bosses.some((e) => ![1, 2].includes(e.selkaBoss)) ||
    !validSelkaFight(w, 1, bosses) ||
    !validSelkaFight(w, 2, bosses)
  )
    return false
  const seen = new Set()
  for (const e of guards) {
    const zone = e.selkaPack
    if (
      ![0, 1, 2].includes(zone) ||
      selkaZone(e.x) !== zone ||
      selkaZone(e.home.x) !== zone ||
      ![-1, 1].includes(e.side) ||
      e.kind !== (e.side === 1 ? 'wraith' : 'knight') ||
      !packs[zone].some(([z]) => z === e.bank)
    )
      return false
    const key = [zone, e.side, e.bank].join()
    if (seen.has(key)) return false
    seen.add(key)
  }
  return true
}
