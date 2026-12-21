import { xpFor, xpUntil } from '../../core/ascent.js'
import { sentries } from '../sentries.js'
import { emptyFight } from '../timed-ward.js'
import { cage, bells, dhoramCenters, dhoramZone, STORM_SECONDS, flashTimes, exposed } from './dhoram-plan.js'
import {
  awakenDhoram,
  finishDhoram,
  helpedDhoram,
  cueLabel,
  operate,
  tickDhoramFight,
  validDhoramFight,
} from './dhoram-encounters.js'
export { dhoramCommand, dhoramLord, dhoramFight, inDhoramArena, dhoramHazard } from './dhoram-encounters.js'

const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
export const atVeyra = (p) => distance(p, cage) <= 4
export const nearBell = (p, i) => distance(p, bells[i]) <= (i === 0 ? 4 : bells[i].zone ? 3.2 : 3.5)
export const dhoramRest = (p) => dhoramZone(p.x) === 0 && (nearBell(p, 1) || nearBell(p, 8) || nearBell(p, 9))
const tell = (events, p, name, message) =>
  events.push({ type: 'quest', id: p.id, x: p.x, z: p.z, name, message })
export const dhoramRewards = [
  [165, 32, 2],
  [325, 33, 5],
  [255, 35, 3],
  [590, 37, 8],
].map(([gold, level, percent]) => [gold, Math.round((xpFor(level) * percent) / 100)])

export function createDhoram(previous) {
  return {
    choir: emptyFight(previous?.choir.run),
    crucible: emptyFight(previous?.crucible.run),
    renew: [0, 0, 0],
  }
}
export function dhoramAction(w, p, i) {
  const stage = p.dhoramQuest
  if (i === 0) return stage === 6 ? 'Return clapper to Veyra' : 'Return to Veyra'
  if (i === 1 && !stage) return 'Insert Sada’s prism'
  if (i === 2 && stage === 1) return 'Release the bright cable'
  if (i === 4) return 'Return to Karstwatch'
  if (i === 11) return 'Return to Garn Hold'
  if (stage < 2) return null
  if (i === 3) return 'Enter the Hanging Choir'
  const { choir, crucible } = w.dhoram
  if (i === 5 && !choir.fighting && w.time >= choir.until) return 'Awaken the Hollow Cantor'
  if (i === 6 || i === 7) return cueLabel(w, p, i)
  if (i === 8 && stage === 3) return 'Recover the tuning fork'
  if (i === 9 && stage === 4) return 'Match Torven’s pitch'
  if (stage >= 4 && (i === 15 || i === 16)) return bells[i].name
  if (stage < 5) return null
  if (i === 10) return 'Enter Black Crucible'
  if (i === 12 && !crucible.fighting && w.time >= crucible.until) return 'Awaken Inara'
  if (i === 13 || i === 14) return cueLabel(w, p, i)
  return null
}
const guards = sentries({
  key: 'dhoram',
  centers: dhoramCenters,
  zoneAt: dhoramZone,
  kinds: ['knight', 'archer'],
  packs: [
    [
      [205, 32],
      [-96, 34],
      [-219, 35],
    ],
    [[0, 33]],
    [[0, 37]],
  ],
})
export const wakeDhoram = guards.wake

export function freightCage(w, p, returning, events, { notice, spawn, relocate }) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearBell(p, 0)) return notice('Board at the freight platform in Karstwatch.')
    relocate(w, p, cage, 'Veyra', events)
    if (p.dhoramQuest === 6) {
      p.dhoramQuest = 7
      tell(
        events,
        p,
        'The Unstruck Bell · complete',
        'The clapper is back in Veyra. The bell rings only once.',
      )
    }
    return
  }
  if (!atVeyra(p)) return notice('Find the freight cage in Veyra, Orsava.')
  guards.populate(w, 0, spawn)
  relocate(w, p, bells[0], 'Dhoram · Karstwatch', events)
}
function pay(p, chapter, events, gainXP) {
  const [gold, budget] = dhoramRewards[chapter]
  const xp = Math.min(budget, xpUntil(p))
  if (xp) gainXP(p, xp, events)
  p.gold = Math.min(1e9, p.gold + gold)
  return gold + ' gold' + (xp ? ' · +' + xp + ' XP' : '')
}

// Both pitch commands are played at the same frame. A wrong note resets
// only the performer's partial phrase, even in a shared world.
export const pitches = [17, 18, 17]
function tune(p, i, events, gainXP) {
  const correct = pitches[p.tuning] === i
  p.tuning = correct ? p.tuning + 1 : 0
  events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
  if (!correct) return tell(events, p, 'The fork falls silent', 'Play low, high, then low again.')
  if (p.tuning < pitches.length) return
  p.tuning = 0
  p.dhoramQuest = 5
  tell(events, p, 'Torven’s pitch', pay(p, 2, events, gainXP) + ' · The gate over the smelting floor opens.')
}
const gates = { 3: 4, 4: 3, 10: 11, 11: 10, 15: 16, 16: 15 }
export function visitDhoram(w, p, i, events, { notice, spawn, relocate, gainXP, nonce }) {
  const note = i === 17 || i === 18
  const at = note ? 9 : i
  if (!nearBell(p, at)) return notice('Move closer to ' + bells[at].name + '.')
  if (!dhoramAction(w, p, at)) return notice('Follow the current marker on the Dhoram chart.')
  if (note) return tune(p, i, events, gainXP)
  if (gates[i]) {
    if (p.combat > 0) return notice('Wait five seconds after combat to cross.')
    const dest = bells[gates[i]]
    guards.populate(w, dest.zone, spawn)
    return relocate(w, p, dest, bells[i].name, events)
  }
  switch (i) {
    case 1:
      p.dhoramQuest = 1
      return tell(events, p, 'The Unstruck Bell', 'Follow the bright cable north to its release.')
    case 2:
      p.dhoramQuest = 2
      return tell(
        events,
        p,
        'Bell shaft unlocked',
        pay(p, 0, events, gainXP) + ' · Cross the bridge to the Hanging Choir.',
      )
    case 8:
      p.dhoramQuest = 4
      return tell(
        events,
        p,
        'Tuning fork recovered',
        'Both lifts are running. Match Torven’s pitch at the frame.',
      )
    case 5:
    case 12: {
      const boss = awakenDhoram(w, bells[i].zone, events, spawn)
      return tell(
        events,
        p,
        boss.name,
        i === 5
          ? 'Answer low, high, low to silence the pipes.'
          : 'Vent, quench and vent again to break the shell.',
      )
    }
    default:
      if (!operate(w, p, i, nonce, events)) return notice('This cue has passed. Watch the next signal.')
  }
}

export function dhoramDefeat(w, boss, events, award, gainXP) {
  const zone = boss.dhoramBoss
  finishDhoram(w, boss, true)
  for (const p of Object.values(w.players)) {
    if (!helpedDhoram(w, p, zone)) continue
    award(w, p, boss, events)
    if (zone === 1 && p.dhoramQuest === 2) {
      p.dhoramQuest = 3
      tell(
        events,
        p,
        'The Hanging Choir · complete',
        pay(p, 1, events, gainXP) + ' · Follow the clapper to the cistern in Garn Hold.',
      )
    } else if (zone === 2 && p.dhoramQuest === 5) {
      p.dhoramQuest = 6
      tell(
        events,
        p,
        'Black Crucible · complete',
        pay(p, 3, events, gainXP) + ' · Bring the clapper back to Veyra.',
      )
    } else tell(events, p, boss.name, 'Victory · the hall is quiet.')
  }
}

// Check a crossed instant, not whether the clock happened to equal the
// strike time. Substeps are at most 1/30 s and flashes are 8 seconds apart.
export function tickDhoram(w, players, dt, events, damage, spawn) {
  guards.tick(w, players, spawn)
  if (w.won) return
  const t = (w.time + 1e-8) % STORM_SECONDS
  if (t >= flashTimes[0] && t < flashTimes[2] + dt) {
    for (let i = 0; i < flashTimes.length; i++)
      if (t >= flashTimes[i] && t - dt < flashTimes[i]) {
        for (const p of players)
          if (p.hp > 0 && exposed(p, i)) damage(w, p, Math.ceil(p.maxHp * 0.18), events)
      }
  }
  if (w.dhoram.choir.fighting) tickDhoramFight(w, 1, players, dt, events, damage)
  if (w.dhoram.crucible.fighting) tickDhoramFight(w, 2, players, dt, events, damage)
}
export function validDhoram(w) {
  if (!guards.valid(w)) return false
  const bosses = w.enemies.filter((e) => e.dhoramBoss != null)
  if (w.dhoram == null) return !bosses.length
  return (
    bosses.every((e) => [1, 2].includes(e.dhoramBoss)) &&
    validDhoramFight(w, 1, bosses) &&
    validDhoramFight(w, 2, bosses)
  )
}
