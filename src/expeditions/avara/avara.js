import { sentries } from '../sentries.js'
import { emptyFight } from '../timed-ward.js'
import { hint, isWardGate, tell, wardJourney } from '../ward-journey.js'
import { ferry, lines, avaraCenters, avaraZone, windAt } from './avara-plan.js'
import { boardKite, validFlight } from './avara-flight.js'
import {
  awakenAvara,
  finishAvara,
  helpedAvara,
  cueLabel,
  operate,
  tickAvaraFight,
  validAvaraFight,
} from './avara-encounters.js'
export { avaraCommand, avaraLord, avaraFight, inAvaraArena, avaraHazard } from './avara-encounters.js'

const journey = wardJourney({
  departure: ferry,
  points: lines,
  hallReach: 2,
  zoneAt: avaraZone,
  chapters: [
    [225, 44],
    [425, 45],
    [345, 47],
    [790, 49],
  ],
})
export const { atPort: atHalion, near: nearLine, rest: avaraRest, rewards: avaraRewards } = journey

const guards = sentries({
  key: 'avara',
  centers: avaraCenters,
  zoneAt: avaraZone,
  kinds: ['knight', 'archer'],
  packs: [
    [
      [466, 44],
      [120, 46],
      [-174, 47],
      [-484, 48],
    ],
    [[0, 45]],
    [[0, 49]],
  ],
})
export const wakeAvara = guards.wake
export function createAvara(previous) {
  return {
    gaol: emptyFight(previous?.gaol.run),
    basilica: emptyFight(previous?.basilica.run),
    renew: [0, 0, 0],
  }
}

export function avaraAction(w, p, i) {
  if (p.gust) return null
  const q = p.avaraQuest
  if (i === 0) return 'Return to Halion'
  if (i === 1 && !q) return 'Read Yrsa’s chart'
  if (i === 2 && q === 1) return 'Tie the contrary line'
  if (i === 4) return 'Return to Kestrel Rise'
  if (i === 11) return 'Return to Tarnholt'
  if ((i === 18 || i === 19) && windAt(w.time).gust) return lines[i].name
  if (q < 2) return null
  if (i === 3) return 'Enter the Sky Gaol'
  const { gaol, basilica } = w.avara
  if (i === 5 && !gaol.fighting && w.time >= gaol.until) return 'Awaken Varro'
  if (i === 6 || i === 7) return cueLabel(w, p, i)
  if (i === 20 || i === 21) return lines[i].name
  if (i === 8 && q === 3) return 'Mount the clapper'
  if (i === 8 && q === 7) return 'Register the forest tracing'
  if (i === 9 && q === 4) return 'Pluck the knotted lines'
  if ((i === 15 || i === 16) && q >= 4) return lines[i].name
  if (q < 5) return null
  if (i === 10) return 'Enter the Basilica of Sails'
  if (i === 12 && !basilica.fighting && w.time >= basilica.until) return 'Awaken Vesper'
  if (i === 13 || i === 14) return cueLabel(w, p, i)
  if (i === 22 || i === 23) return lines[i].name
  if (i === 17 && q === 6) return 'Trace the drowned forest'
  return null
}

export function kiteFerry(w, p, returning, events, { notice, spawn, relocate }) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearLine(p, 0)) return notice('Board the ferry at Kestrel Rise.')
    return relocate(w, p, ferry, 'Halion', events)
  }
  if (!atHalion(p)) return notice('Find the kite ferry in Halion, Lethra.')
  guards.populate(w, 0, spawn)
  relocate(w, p, lines[0], 'Avara · Kestrel Rise', events)
}

// Both city mechanisms belong to the mage. The stage gate precedes payment,
// so resubmitting a completed answer never pays a second time.
function tie(p, i, events, gainXP) {
  if (i !== 26)
    return hint(events, p, 'The knot slips', 'Three lines lean east. Tie the one that pulls west.')
  p.avaraQuest = 2
  tell(
    events,
    p,
    'Against the Wind · complete',
    journey.pay(p, 0, events, gainXP) + ' · The prison stair descends.',
  )
}
function pluck(p, i, events, gainXP) {
  if (i !== 28 + p.knots) {
    const reply = p.knots ? tell : hint
    p.knots = 0
    return reply(events, p, 'The loom falls silent', 'Start with one knot, then two, then three.')
  }
  events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
  if (++p.knots < 3) return
  p.knots = 0
  p.avaraQuest = 5
  tell(
    events,
    p,
    'The Silent Loom · complete',
    journey.pay(p, 2, events, gainXP) + ' · Cross the sail bridge.',
  )
}

// Rehearsal at the entry is optional and harmless. No live cue, kill,
// clock, loot or participation changes here, even if a fight is underway.
const drills = [null, [20, 21], [23, 22, 23, 22]]
function practice(p, i, events) {
  const z = lines[i].zone,
    score = drills[z]
  const index = score[p.drill] === i ? p.drill + 1 : 0
  const reply = index === p.drill ? hint : tell
  p.drill = index === score.length ? 0 : index
  const name = z === 1 ? 'Practice cage' : 'Practice sails'
  if (index === score.length)
    return tell(
      events,
      p,
      name,
      z === 1
        ? 'Brake set. Strike for five seconds. Shelter beside a winch.'
        : 'Deck level. Strike for five seconds. Shelter on the centre keel.',
    )
  reply(events, p, name, (index ? 'Good. Next · ' : 'Start with ') + lines[score[index]].name)
}

export function visitAvara(w, p, i, events, api) {
  const { notice, spawn, gainXP, nonce } = api
  const station = i >= 28 ? 9 : i >= 24 ? 2 : i
  if (!nearLine(p, station)) return notice('Move closer to ' + lines[station].name + '.')
  if (station === 18 || station === 19) {
    if (p.combat > 0) return notice('Wait five seconds after combat to ride.')
    if (!windAt(w.time).gust)
      return notice('The wind is too low. Take the covered road or wait for the gust.')
    return boardKite(p, i, events)
  }
  if (!avaraAction(w, p, station)) return notice('Follow the current marker on Yrsa’s chart.')
  if (isWardGate(i)) {
    if (!p.combat) p.drill = 0
    return journey.cross(w, p, i, events, api, guards)
  }
  if (i >= 20 && i <= 23) return practice(p, i, events)
  switch (station) {
    case 1:
      p.avaraQuest = 1
      return tell(
        events,
        p,
        'A Bell in the Grass',
        'Line III pulls west. Tie the contrary line at the west winch.',
      )
    case 2:
      return tie(p, i, events, gainXP)
    case 8:
      if (p.avaraQuest === 7) {
        p.avaraQuest = 8
        return tell(
          events,
          p,
          'A Bell in the Grass · complete',
          'The forest traces the channel into Mireth. Its route is recorded in the Atlas.',
        )
      }
      p.avaraQuest = 4
      return tell(
        events,
        p,
        'The clapper rings',
        'Both sail cars are ready. Pluck the lines from fewest knots to most.',
      )
    case 9:
      return pluck(p, i, events, gainXP)
    case 17:
      p.avaraQuest = 7
      return tell(events, p, 'Soundings in Air', 'Register the tracing at Linnet’s loom in Tarnholt.')
    case 5:
    case 12: {
      const boss = awakenAvara(w, lines[i].zone, events, spawn)
      return tell(
        events,
        p,
        boss.name,
        i === 5 ? 'Lower the cage, then set the brake.' : 'Haul starboard and port twice.',
      )
    }
    default:
      if (!operate(w, p, i, nonce, events)) return notice('That cue has passed. Read the next signal.')
  }
}

export function avaraDefeat(w, boss, events, award, gainXP) {
  const zone = boss.avaraBoss
  finishAvara(w, boss, true)
  for (const p of Object.values(w.players)) {
    if (!helpedAvara(w, p, zone)) continue
    award(w, p, boss, events)
    if (zone === 1 && p.avaraQuest === 2) {
      p.avaraQuest = 3
      tell(
        events,
        p,
        'The Sky Gaol · complete',
        journey.pay(p, 1, events, gainXP) + ' · Take the clapper to Tarnholt.',
      )
    } else if (zone === 2 && p.avaraQuest === 5) {
      p.avaraQuest = 6
      tell(
        events,
        p,
        'Basilica of Sails · complete',
        journey.pay(p, 3, events, gainXP) + ' · Trace the forest outside the basilica.',
      )
    } else tell(events, p, boss.name, 'Victory · the sails fill again.')
  }
}

export function tickAvara(w, players, dt, events, damage, spawn) {
  guards.tick(w, players, spawn)
  if (w.won) return
  if (w.avara.gaol.fighting) tickAvaraFight(w, 1, players, dt, events, damage)
  if (w.avara.basilica.fighting) tickAvaraFight(w, 2, players, dt, events, damage)
}
export function validAvara(w) {
  if (!guards.valid(w) || !Object.values(w.players).every(validFlight)) return false
  const bosses = w.enemies.filter((e) => e.avaraBoss != null)
  if (w.avara == null) return !bosses.length
  return (
    bosses.every((e) => [1, 2].includes(e.avaraBoss)) &&
    validAvaraFight(w, 1, bosses) &&
    validAvaraFight(w, 2, bosses)
  )
}
