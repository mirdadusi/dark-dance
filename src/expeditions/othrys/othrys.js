import { sentries } from '../sentries.js'
import { emptyFight } from '../timed-ward.js'
import { hint, isWardGate, tell, wardJourney } from '../ward-journey.js'
import { rail, stations, othrysCenters, othrysZone, landingsAt } from './othrys-plan.js'
import {
  awakenOthrys,
  finishOthrys,
  helpedOthrys,
  cueLabel,
  operate,
  tickOthrysFight,
  validOthrysFight,
  othrysLord,
} from './othrys-encounters.js'
export { othrysCommand, othrysLord, othrysFight, inOthrysArena, othrysHazard } from './othrys-encounters.js'

const journey = wardJourney({
  departure: rail,
  points: stations,
  hallReach: 2,
  zoneAt: othrysZone,
  chapters: [
    [285, 56],
    [555, 57],
    [460, 59],
    [980, 61],
  ],
})
export const { atPort: atYewbridge, near: nearStation, rest: othrysRest, rewards: othrysRewards } = journey
const guards = sentries({
  key: 'othrys',
  centers: othrysCenters,
  zoneAt: othrysZone,
  kinds: ['knight', 'archer'],
  packs: [
    [
      [444, 56],
      [-50, 58],
      [-525, 60],
    ],
    [[0, 57]],
    [[0, 61]],
  ],
})
export const wakeOthrys = guards.wake
export function createOthrys(previous) {
  return { forge: emptyFight(previous?.forge.run), axis: emptyFight(previous?.axis.run), renew: [0, 0, 0] }
}

export function othrysAction(w, p, i) {
  const q = p.othrysQuest
  if (i === 0) return 'Return to Yewbridge'
  if (i === 1 && !q) return 'Read Bram’s scale'
  if (i === 2 && q === 1) return 'Balance the weighing stones'
  if (i === 4 || i === 11) return stations[i].name
  // The last imprint is made back in Halion. Its clients have no Othrys clocks.
  if (i === 19 && q === 7) return 'Compare Yrsa’s chart'
  if (q < 2) return null
  if (i === 3) return 'Enter the Falling Forge'
  if (i === 5 && !w.othrys.forge.fighting && w.time >= w.othrys.forge.until) return 'Awaken Inara'
  if (i === 6 || i === 7) return cueLabel(w, p, i)
  if (i === 20 || i === 21) return stations[i].name
  if (i === 8 && q === 3) return 'Mount the finished pin'
  if (i === 9 && q === 4) return 'Align the wheel tracing'
  if ((i === 15 || i === 16) && q >= 4) return stations[i].name
  if (q < 5) return null
  if (i === 10) return 'Enter the Broken Axis'
  if (i === 12 && !w.othrys.axis.fighting && w.time >= w.othrys.axis.until) return 'Awaken Kharon'
  if (i === 13 || i === 14) return cueLabel(w, p, i)
  if (i === 22 || i === 23) return stations[i].name
  if (i === 17 && q === 6) return 'Copy the fixed sky'
  return null
}

export function cliffRailway(w, p, returning, events, { notice, spawn, relocate }) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearStation(p, 0)) return notice('Board the cliff railway in Chalkhaven.')
    return relocate(w, p, rail, 'Yewbridge', events)
  }
  if (!atYewbridge(p)) return notice('Find the cliff railway in Yewbridge, Mireth.')
  guards.populate(w, 0, spawn)
  relocate(w, p, stations[0], 'Othrys · Chalkhaven', events)
}

export const weightOf = (mask) => (mask & 1) + (mask & 2) + (mask & 4 ? 3 : 0)
function balance(p, i, events, gainXP) {
  p.weights ^= 1 << (i - 24)
  const weight = weightOf(p.weights)
  events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
  if (weight !== 5)
    return tell(
      events,
      p,
      weight < 5 ? 'The seed sinks' : 'The stones sink',
      weight + ' of 5 marks. Touch a stone again to lift it.',
    )
  p.othrysQuest = 2
  p.weights = 0
  tell(
    events,
    p,
    'The Weight of a Star · complete',
    journey.pay(p, 0, events, gainXP) + ' · The forge lift descends.',
  )
}
function trace(p, i, events, gainXP) {
  if (i !== 28)
    return hint(
      events,
      p,
      'A second shadow',
      i === 27 ? 'Slide the tracing right.' : 'Slide the tracing left.',
    )
  p.othrysQuest = 5
  tell(
    events,
    p,
    'The Missing Tooth · complete',
    journey.pay(p, 2, events, gainXP) + ' · The crater stair opens.',
  )
}

const drills = [null, [20, 21, 20], [22, 23, 22, 23, 22, 23]]
function practice(p, i, events) {
  const zone = stations[i].zone,
    score = drills[zone]
  const index = score[p.drill] === i ? p.drill + 1 : 0
  const reply = index === p.drill ? hint : tell
  p.drill = index === score.length ? 0 : index
  const name = zone === 1 ? 'Practice die' : 'Practice chains'
  if (index === score.length)
    return tell(
      events,
      p,
      name,
      zone === 1
        ? 'Strike for five seconds. Dodge under a stone rib.'
        : 'Strike for six seconds. Face the gap in the spoke.',
    )
  reply(events, p, name, (index ? 'Good. Next · ' : 'Start with ') + stations[score[index]].name)
}

export function visitOthrys(w, p, i, events, api) {
  const { notice, spawn, gainXP, nonce } = api
  const station = i >= 27 ? 9 : i >= 24 ? 2 : i
  if (!nearStation(p, station)) return notice('Move closer to ' + stations[station].name + '.')
  if (!othrysAction(w, p, station)) return notice('Check the next stop on the railway chart.')
  if (isWardGate(i)) {
    if (!p.combat) p.drill = 0
    return journey.cross(w, p, i, events, api, guards)
  }
  if (i >= 20 && i <= 23) return practice(p, i, events)
  switch (station) {
    case 1:
      p.othrysQuest = 1
      return tell(
        events,
        p,
        'The Weight of a Star',
        (p.mirethQuest >= 8 ? 'The seed' : 'A cast of the seed') +
          ' weighs five marks. Match it with the stones.',
      )
    case 2:
      return balance(p, i, events, gainXP)
    case 8:
      p.othrysQuest = 4
      return tell(
        events,
        p,
        'Soren’s gauge',
        'The express runs again. Match the two northern stars on the tracing.',
      )
    case 9:
      return trace(p, i, events, gainXP)
    case 17:
      p.othrysQuest = 7
      return tell(
        events,
        p,
        'The Last Turn',
        'The pin seats in the axle. Take the chart back to Yrsa in Halion.',
      )
    case 19:
      p.othrysQuest = 8
      return tell(
        events,
        p,
        'A Nail for the Sky · complete',
        'Both holes meet. The moon turns with the sky again.',
      )
    case 5:
    case 12: {
      const boss = awakenOthrys(w, stations[i].zone, events, spawn)
      return tell(
        events,
        p,
        boss.name,
        i === 5 ? 'Stamp, turn the die and stamp again.' : 'Wind and lock each chain, from the outside in.',
      )
    }
    default:
      if (!operate(w, p, i, nonce, events)) return notice('That cue has passed. Watch the next signal.')
  }
}

export function othrysDefeat(w, boss, events, award, gainXP) {
  const zone = boss.othrysBoss
  finishOthrys(w, boss, true)
  for (const p of Object.values(w.players)) {
    if (!helpedOthrys(w, p, zone)) continue
    award(w, p, boss, events)
    if (zone === 1 && p.othrysQuest === 2) {
      p.othrysQuest = 3
      tell(
        events,
        p,
        'Two Faces of Iron · complete',
        journey.pay(p, 1, events, gainXP) + ' · Take the finished pin to Redwatch.',
      )
    } else if (zone === 2 && p.othrysQuest === 5) {
      p.othrysQuest = 6
      tell(
        events,
        p,
        'The Last Turn · complete',
        journey.pay(p, 3, events, gainXP) + ' · Record the sky outside the Axis.',
      )
    } else tell(events, p, boss.name, 'Victory · the iron cools.')
  }
}

// Warnings begin on quarter-second boundaries. Cross each such boundary
// once, even if a slow frame has been split into several simulation steps.
function fallingStars(w, players, dt, events, damage) {
  const impacts = landingsAt(w.time, dt)
  if (!impacts.length) return
  const nearby = players.filter((p) => p.hp > 0 && othrysZone(p.x) === 0)
  if (!nearby.length) return
  for (const { x, z, r } of impacts) {
    let visible = false
    for (const p of nearby) {
      if (Math.abs(p.z - z) > 90) continue
      visible = true
      if ((p.x - x) ** 2 + (p.z - z) ** 2 <= r * r) damage(w, p, Math.ceil(p.maxHp * 0.16) + 12, events)
    }
    if (visible) events.push({ type: 'slam', id: 'starfall', x, z, radius: r })
  }
}
export function tickOthrys(w, players, dt, events, damage, spawn) {
  guards.tick(w, players, spawn)
  if (w.won) return
  fallingStars(w, players, dt, events, damage)
  const { forge, axis } = w.othrys
  if (forge.fighting) {
    const wasOpen = forge.phase === 'strike'
    tickOthrysFight(w, 1, players, dt, events, damage)
    if (wasOpen && forge.fighting && forge.phase !== 'strike') delete othrysLord(w, 1).pressMark
  }
  if (axis.fighting) tickOthrysFight(w, 2, players, dt, events, damage)
}

export function validOthrys(w) {
  if (!guards.valid(w)) return false
  const bosses = w.enemies.filter((e) => e.othrysBoss != null)
  if (w.othrys == null) return !bosses.length
  return (
    bosses.every(
      (e) =>
        [1, 2].includes(e.othrysBoss) &&
        !e.mirethBoss &&
        !e.avaraBoss &&
        !e.lethraBoss &&
        !e.dhoramBoss &&
        !e.selkaBoss &&
        (e.pressMark == null ||
          (e.othrysBoss === 1 &&
            w.othrys.forge?.phase === 'strike' &&
            Number.isFinite(e.pressMark.x) &&
            Number.isFinite(e.pressMark.z) &&
            nearStation(e.pressMark, 6))),
    ) &&
    validOthrysFight(w, 1, bosses) &&
    validOthrysFight(w, 2, bosses)
  )
}
