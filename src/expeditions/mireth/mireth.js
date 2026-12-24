import { sentries } from '../sentries.js'
import { emptyFight } from '../timed-ward.js'
import { hint, isWardGate, tell, wardJourney } from '../ward-journey.js'
import { barge, roots, mirethCenters, mirethZone } from './mireth-plan.js'
import {
  awakenMireth,
  finishMireth,
  helpedMireth,
  cueLabel,
  operate,
  tickMirethFight,
  validMirethFight,
  inMirethArena,
  mirethLord,
} from './mireth-encounters.js'
export { mirethCommand, mirethLord, mirethFight, inMirethArena, mirethHazard } from './mireth-encounters.js'

const journey = wardJourney({
  departure: barge,
  points: roots,
  hallReach: 2,
  zoneAt: mirethZone,
  chapters: [
    [255, 50],
    [490, 51],
    [390, 53],
    [880, 55],
  ],
})
export const { atPort: atTarnholt, near: nearRoot, rest: mirethRest, rewards: mirethRewards } = journey

const guards = sentries({
  key: 'mireth',
  centers: mirethCenters,
  zoneAt: mirethZone,
  kinds: ['knight', 'archer'],
  packs: [
    [
      [433, 50],
      [72, 52],
      [-419, 54],
    ],
    [[0, 51]],
    [[0, 55]],
  ],
})
export const wakeMireth = guards.wake
export function createMireth(previous) {
  return {
    grove: emptyFight(previous?.grove.run),
    nursery: emptyFight(previous?.nursery.run),
    renew: [0, 0, 0],
  }
}

export function mirethAction(w, p, i) {
  const q = p.mirethQuest
  if (i === 0) return 'Return to Tarnholt'
  if (i === 1 && !q) return 'Read Iona’s street register'
  if (i === 2 && q === 1 && !(p.lamps & 1)) return 'Light the mill lamp'
  if (i === 18 && q === 1 && !(p.lamps & 2)) return 'Light the ferry steps lamp'
  if (i === 4 || i === 11) return roots[i].name
  if (q < 2) return null
  if (i === 3) return 'Enter the Inverted Grove'
  const { grove, nursery } = w.mireth
  if (i === 5 && !grove.fighting && w.time >= grove.until) return 'Awaken Liora'
  if (i === 6 || i === 7) return cueLabel(w, p, i)
  if (i === 20 || i === 21) return roots[i].name
  if (i === 8 && q === 3) return 'Open the silver pear'
  if (i === 9 && q === 4) return 'Fit the iron seed'
  if ((i === 15 || i === 16) && q >= 4) return roots[i].name
  if (q < 5) return null
  if (i === 10) return 'Enter the Royal Nursery'
  if (i === 12 && !nursery.fighting && w.time >= nursery.until) return 'Awaken Orren'
  if (i === 13 || i === 14) return cueLabel(w, p, i)
  if (i === 22 || i === 23) return roots[i].name
  if (i === 17 && q === 6) return 'Lift the throne seed'
  if (i === 19 && q === 7) return 'Set the rail switch'
  return null
}

export function reedBarge(w, p, returning, events, { notice, spawn, relocate }) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearRoot(p, 0)) return notice('Board the reed barge at Iverfen.')
    return relocate(w, p, barge, 'Tarnholt', events)
  }
  if (!atTarnholt(p)) return notice('Find the reed barge in Tarnholt, Avara.')
  guards.populate(w, 0, spawn)
  relocate(w, p, roots[0], 'Mireth · Iverfen', events)
}

// The lamps are personal. An already lit lamp has no prompt, so a replay
// cannot skip a stop, pay another chapter or change somebody else's map.
function light(p, i, events, gainXP) {
  p.lamps |= i === 2 ? 1 : 2
  events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
  if (p.lamps !== 3)
    return tell(
      events,
      p,
      'One light below',
      i === 2 ? 'Light the lamp at the ferry steps.' : 'Light the lamp under the mill.',
    )
  p.mirethQuest = 2
  tell(
    events,
    p,
    'A Map of Roots · complete',
    journey.pay(p, 0, events, gainXP) + ' · The stair to the Inverted Grove rises.',
  )
}
function graft(p, i, events, gainXP) {
  if (i !== 27) return hint(events, p, 'The seed slips', 'Find the scar with three straight sides.')
  p.mirethQuest = 5
  tell(
    events,
    p,
    'The Hollow Fruit · complete',
    journey.pay(p, 2, events, gainXP) + ' · The root stair unwinds.',
  )
}

const drills = [null, [20, 21, 20], [22, 23, 22, 23]]
function practice(p, i, events) {
  const zone = roots[i].zone,
    score = drills[zone]
  const index = score[p.drill] === i ? p.drill + 1 : 0
  const reply = index === p.drill ? hint : tell
  p.drill = index === score.length ? 0 : index
  const name = zone === 1 ? 'Practice pool' : 'Practice graft'
  if (index === score.length)
    return tell(
      events,
      p,
      name,
      zone === 1
        ? 'Strike for four seconds. Shelter in the rooted pool.'
        : 'Strike for six seconds. Shelter on either raised bed.',
    )
  reply(events, p, name, (index ? 'Good. Next · ' : 'Start with ') + roots[score[index]].name)
}

export function visitMireth(w, p, i, events, api) {
  const { notice, spawn, gainXP, nonce } = api
  const station = i >= 26 ? 9 : i
  if (!nearRoot(p, station)) return notice('Move closer to ' + roots[station].name + '.')
  if (!mirethAction(w, p, station)) return notice('Check the next mark on Iona’s register.')
  if (isWardGate(i)) {
    if (!p.combat) p.drill = 0
    return journey.cross(w, p, i, events, api, guards)
  }
  if (i >= 20 && i <= 23) return practice(p, i, events)
  switch (station) {
    case 1:
      p.mirethQuest = 1
      return tell(
        events,
        p,
        'A Map of Roots',
        'Two pinholes point to the mill and the ferry steps. Light both lamps.',
      )
    case 2:
    case 18:
      return light(p, i, events, gainXP)
    case 8:
      p.mirethQuest = 4
      return tell(
        events,
        p,
        'The pear opens',
        'The hand ferry runs again. Match the iron seed to a graft scar.',
      )
    case 9:
      return graft(p, i, events, gainXP)
    case 17:
      p.mirethQuest = 7
      return tell(events, p, 'Iron in the Sap', 'Take the seed to the rail switch in Yewbridge.')
    case 19:
      p.mirethQuest = 8
      return tell(
        events,
        p,
        'The Orchard Below · complete',
        'The rails point up the cliffs of Othrys. Its route is recorded in the Atlas.',
      )
    case 5:
    case 12: {
      const boss = awakenMireth(w, roots[i].zone, events, spawn)
      return tell(
        events,
        p,
        boss.name,
        i === 5
          ? 'Raise the lamp, veil the pool, then light it again.'
          : 'Cut and bind each of the two grafts.',
      )
    }
    default:
      if (!operate(w, p, i, nonce, events)) return notice('That cue has passed. Watch the next signal.')
  }
}

export function mirethDefeat(w, boss, events, award, gainXP) {
  const zone = boss.mirethBoss
  finishMireth(w, boss, true)
  for (const p of Object.values(w.players)) {
    if (!helpedMireth(w, p, zone)) continue
    award(w, p, boss, events)
    if (zone === 1 && p.mirethQuest === 2) {
      p.mirethQuest = 3
      tell(
        events,
        p,
        'One True Reflection · complete',
        journey.pay(p, 1, events, gainXP) + ' · Open the silver pear in Yewbridge.',
      )
    } else if (zone === 2 && p.mirethQuest === 5) {
      p.mirethQuest = 6
      tell(
        events,
        p,
        'Iron in the Sap · complete',
        journey.pay(p, 3, events, gainXP) + ' · Lift the seed outside the Nursery.',
      )
    } else tell(events, p, boss.name, 'Victory · the waters still.')
  }
}

export function tickMireth(w, players, dt, events, damage, spawn) {
  guards.tick(w, players, spawn)
  if (w.won) return
  const grove = w.mireth.grove
  if (grove.fighting) {
    const striking = grove.phase === 'strike'
    tickMirethFight(w, 1, players, dt, events, damage)
    if (striking && grove.fighting && grove.phase !== 'strike') delete mirethLord(w, 1).mirrorTrace
  }
  if (w.mireth.nursery.fighting) tickMirethFight(w, 2, players, dt, events, damage)
}

const validTrail = (trail) =>
  Array.isArray(trail) &&
  trail.length > 0 &&
  trail.length <= 10 &&
  trail.every((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z) && inMirethArena(p, 1))

export function validMireth(w) {
  if (!guards.valid(w)) return false
  const bosses = w.enemies.filter((e) => e.mirethBoss != null)
  for (const bolt of w.bolts)
    if (
      bolt.reflections != null &&
      (!validTrail(bolt.reflections) || !bolt.hostile || !inMirethArena(bolt, 1))
    )
      return false
  if (w.mireth == null) return !bosses.length
  return (
    bosses.every(
      (e) =>
        [1, 2].includes(e.mirethBoss) &&
        !e.avaraBoss &&
        !e.lethraBoss &&
        !e.dhoramBoss &&
        !e.selkaBoss &&
        (!e.mirrorTrace ||
          (e.mirethBoss === 1 && typeof e.mirrorTrace.mage === 'string' && validTrail(e.mirrorTrace.trail))),
    ) &&
    validMirethFight(w, 1, bosses) &&
    validMirethFight(w, 2, bosses)
  )
}
