import { sentries } from '../sentries.js'
import { emptyFight } from '../timed-ward.js'
import { hint, isWardGate, tell, wardJourney } from '../ward-journey.js'
import { skiff, dials, lethraCenters, lethraZone } from './lethra-plan.js'
import {
  awakenLethra,
  finishLethra,
  helpedLethra,
  cueLabel,
  operate,
  tickLethraFight,
  validLethraFight,
} from './lethra-encounters.js'
export { lethraCommand, lethraLord, lethraFight, inLethraArena, lethraHazard } from './lethra-encounters.js'

const journey = wardJourney({
  departure: skiff,
  points: dials,
  // The sheltered side begins exactly three metres from its control.
  hallReach: 3,
  zoneAt: lethraZone,
  chapters: [
    [195, 38],
    [375, 39],
    [300, 41],
    [690, 43],
  ],
})
export const { atPort: atSkallvik, near: nearDial, rest: lethraRest, rewards: lethraRewards } = journey

const guards = sentries({
  key: 'lethra',
  centers: lethraCenters,
  zoneAt: lethraZone,
  kinds: ['knight', 'wraith'],
  packs: [
    [
      [476, 38],
      [120, 40],
      [-110, 41],
      [-474, 42],
    ],
    [[0, 39]],
    [[0, 43]],
  ],
})
export const wakeLethra = guards.wake
export function createLethra(previous) {
  return {
    parallax: emptyFight(previous?.parallax.run),
    crown: emptyFight(previous?.crown.run),
    renew: [0, 0, 0],
  }
}

export function lethraAction(w, p, i) {
  const stage = p.lethraQuest
  if (i === 0) return stage === 7 ? 'Compare the chart in Skallvik' : 'Return to Skallvik'
  if (i === 1 && !stage) return 'Read the drowned dial'
  if (i === 2 && stage === 1) return 'Set the belfry clock'
  if (i === 4) return 'Return to Stillglass'
  if (i === 11) return 'Return to Halion'
  if (stage < 2) return null
  if (i === 3) return 'Enter the Vault of Parallax'
  const { parallax, crown } = w.lethra
  if (i === 5 && !parallax.fighting && w.time >= parallax.until) return 'Awaken the Many-Faced One'
  if (i === 6 || i === 7) return cueLabel(w, p, i)
  if (i === 8 && stage === 3) return 'Mount the suspended lens'
  if (i === 9 && stage === 4) return 'Set Yrsa’s bearings'
  if (stage >= 4 && (i === 15 || i === 16)) return dials[i].name
  if (stage < 5) return null
  if (i === 10) return 'Enter the Crown of Night'
  if (i === 12 && !crown.fighting && w.time >= crown.until) return 'Awaken Azra'
  if (i === 13 || i === 14) return cueLabel(w, p, i)
  if (i === 17 && stage === 6) return 'Align the last shadow'
  return null
}

export function iceSkiff(w, p, returning, events, { notice, spawn, relocate }) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearDial(p, 0)) return notice('Board at the landing in Stillglass.')
    relocate(w, p, skiff, 'Skallvik', events)
    if (p.lethraQuest === 7) {
      p.lethraQuest = 8
      tell(
        events,
        p,
        'An Hour Without Stars · complete',
        'The two charts agree. The missing hour is back in the sky.',
      )
    }
    return
  }
  if (!atSkallvik(p)) return notice('Find the ice skiff in Skallvik, Norrveil.')
  guards.populate(w, 0, spawn)
  relocate(w, p, dials[0], 'Lethra · Stillglass', events)
}

// The player sends a choice, never the solved bearing. Both instruments
// function during daylight, independently of other mages and the realm clock.
function chooseHour(p, i, events, gainXP) {
  if (i !== 19)
    return hint(
      events,
      p,
      'The dial is reflected',
      'Read V in the water. Reflect it across XII to find the missing hour.',
    )
  p.lethraQuest = 2
  tell(events, p, 'The seventh hour', journey.pay(p, 0, events, gainXP) + ' · The mirror stairs are open.')
}
function alignRing(p, i, events, gainXP) {
  if (i !== 23) {
    p.bearing = (p.bearing + (i === 21 ? 7 : 1)) % 8
    events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
    return
  }
  if (p.bearing !== 7)
    return hint(events, p, 'The dome is still bright', 'Turn the meridian northwest, then lock it in place.')
  p.lethraQuest = 5
  p.bearing = 0
  tell(
    events,
    p,
    'The dome falls into shadow',
    journey.pay(p, 2, events, gainXP) + ' · Enter the Crown of Night.',
  )
}

export function visitLethra(w, p, i, events, api) {
  const { notice, spawn, gainXP, nonce } = api
  const station = i >= 21 ? 9 : i >= 18 ? 2 : i
  if (!nearDial(p, station)) return notice('Move closer to ' + dials[station].name + '.')
  if (!lethraAction(w, p, station)) return notice('Follow the current marker on the Lethra chart.')
  if (isWardGate(i)) return journey.cross(w, p, i, events, api, guards)
  switch (station) {
    case 1:
      p.lethraQuest = 1
      return tell(
        events,
        p,
        'An Hour Without Stars',
        'The lake shows V. Use the reflection to set the belfry clock.',
      )
    case 2:
      return chooseHour(p, i, events, gainXP)
    case 8:
      p.lethraQuest = 4
      return tell(
        events,
        p,
        'Zenith lens mounted',
        'Both star gates are open. Set the meridian to Yrsa’s bearings.',
      )
    case 9:
      return alignRing(p, i, events, gainXP)
    case 17:
      p.lethraQuest = 7
      return tell(events, p, 'The missing hour', 'Return to Skallvik by skiff to compare the charts.')
    case 5:
    case 12: {
      const boss = awakenLethra(w, dials[i].zone, events, spawn)
      return tell(
        events,
        p,
        boss.name,
        i === 5
          ? 'Read in reverse. Turn moon, then sun.'
          : 'Pass shade east to west. Close the shutters in the same order.',
      )
    }
    default:
      if (!operate(w, p, i, nonce, events)) return notice('That cue has passed. Read the next signal.')
  }
}

export function lethraDefeat(w, boss, events, award, gainXP) {
  const zone = boss.lethraBoss
  finishLethra(w, boss, true)
  for (const p of Object.values(w.players)) {
    if (!helpedLethra(w, p, zone)) continue
    award(w, p, boss, events)
    if (zone === 1 && p.lethraQuest === 2) {
      p.lethraQuest = 3
      tell(
        events,
        p,
        'Vault of Parallax · complete',
        journey.pay(p, 1, events, gainXP) + ' · Take the suspended lens to Halion.',
      )
    } else if (zone === 2 && p.lethraQuest === 5) {
      p.lethraQuest = 6
      tell(
        events,
        p,
        'Crown of Night · complete',
        journey.pay(p, 3, events, gainXP) + ' · Align the last shadow at the sundial.',
      )
    } else tell(events, p, boss.name, 'Victory · the sky is clear.')
  }
}
export function tickLethra(w, players, dt, events, damage, spawn) {
  guards.tick(w, players, spawn)
  if (w.won) return
  if (w.lethra.parallax.fighting) tickLethraFight(w, 1, players, dt, events, damage)
  if (w.lethra.crown.fighting) tickLethraFight(w, 2, players, dt, events, damage)
}
export function validLethra(w) {
  if (!guards.valid(w)) return false
  const bosses = w.enemies.filter((e) => e.lethraBoss != null)
  if (w.lethra == null) return !bosses.length
  return (
    bosses.every((e) => [1, 2].includes(e.lethraBoss)) &&
    validLethraFight(w, 1, bosses) &&
    validLethraFight(w, 2, bosses)
  )
}
