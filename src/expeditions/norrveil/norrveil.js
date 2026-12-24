import { WAYPOINTS } from '../../world/places.js'
import { questXP } from '../../core/ascent.js'
import { hint, tell } from '../ward-journey.js'
import { beacons, northZone, northCenters } from './norrveil-plan.js'
import {
  emptyFight,
  awakenNorth,
  finishNorth,
  helpedNorth,
  tickNorthFights,
  validNorthFight,
} from './norrveil-encounters.js'
export { northLord, NORTH_DURATIONS } from './norrveil-encounters.js'

export const ridge = WAYPOINTS.find((v) => v.name === 'Stormglass Ridge')
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
export const atRidge = (p) => distance(p, ridge) <= 5
export const nearBeacon = (p, i) => distance(p, beacons[i]) <= (i === 0 ? 4 : 3.5)
export const northRest = (p) => northZone(p.x) === 0 && (nearBeacon(p, 1) || nearBeacon(p, 3))
export const starSafe = (w) => !w.enemies.some((e) => e.frostGuard && e.pack === 0 && e.hp > 0)
export const GLYPHS = [6, 8, 7]
const song = 'Moon → Sun → Star'
const lampPoint = (i) => beacons[12 + i]

export function createNorrveil(previous) {
  return {
    renew: [0, 0, 0],
    organ: 0,
    lantern: { stand: 0, nearest: 0, carrier: '' },
    abbey: emptyFight(previous?.abbey.run),
    meridian: emptyFight(previous?.meridian.run),
  }
}

function populate(w, zone, spawn) {
  if (w.norrveil.renew[zone] > w.time) return
  const x = zone ? northCenters[zone] : beacons[2].x
  for (const side of [-1, 1]) {
    if (w.enemies.some((e) => e.frostGuard && e.pack === zone && e.side === side)) continue
    const e = spawn(w, 'knight', x + side * 3, 0, 21 + zone)
    Object.assign(e, { name: 'Rimebound Guard', frostGuard: true, pack: zone, side })
  }
  w.norrveil.renew[zone] = w.time + 180
}

export function icebreaker(w, p, returning, events, { notice, spawn, relocate }) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearBeacon(p, 0)) return notice('Board at Hushwater’s south pier.')
    return relocate(w, p, ridge, ridge.name, events)
  }
  if (!atRidge(p)) return notice('Take the waystone to Stormglass Ridge first.')
  populate(w, 0, spawn)
  relocate(w, p, beacons[0], 'Norrveil · Hushwater', events)
}

export function northAction(w, p, i) {
  const stage = p.northQuest
  if (i === 0) return 'Return to Stormglass Ridge'
  if (i === 1 && !stage) return 'Accept · Where the Stars Fell'
  if (i === 2 && stage === 1 && starSafe(w)) return 'Recover the fallen star'
  if (i === 3) return stage === 2 ? 'Show Torven the star' : stage === 5 ? 'Restore the night sky' : null
  if (i === 5 || i === 11) return 'Return to Skallvik'
  if (stage < 3) return null
  if (i === 4) return 'Enter the Tilted Abbey'
  const { organ, lantern, abbey, meridian } = w.norrveil
  if (i >= 6 && i <= 8 && organ < GLYPHS.length) return 'Play ' + beacons[i].name + ' · ' + song
  if (i === 9 && organ === GLYPHS.length && !abbey.fighting && w.time >= abbey.until)
    return 'Awaken the Hollow Cantor'
  if (stage < 4) return null
  if (i === 10) return 'Enter the Black Meridian'
  if (i >= 12 && i <= 14 && lantern.stand < 2) {
    if (!lantern.carrier && i === 12 + lantern.stand) return 'Lift the star lantern'
    if (lantern.carrier === p.id && i === 13 + lantern.stand) return 'Set the star lantern here'
  }
  if (i === 15 && lantern.stand === 2 && !meridian.fighting && w.time >= meridian.until)
    return 'Awaken Hadrun'
  return null
}

// One world object, never an item in a personal save. The stored nearest
// stand also covers a process restart where all accounts start offline.
function nearestStand(p) {
  let nearest = 0
  for (let i = 1; i < 3; i++) if (distance(p, lampPoint(i)) < distance(p, lampPoint(nearest))) nearest = i
  return nearest
}

export function releaseLantern(w, p) {
  const lamp = w.norrveil.lantern
  if (!lamp.carrier || (p && p.id !== lamp.carrier)) return
  if (p && northZone(p.x) === 2) lamp.nearest = nearestStand(p)
  lamp.stand = lamp.nearest
  lamp.carrier = ''
}
function relay(w, p, i, events) {
  const lamp = w.norrveil.lantern
  if (!lamp.carrier) {
    lamp.carrier = p.id
    return tell(
      events,
      p,
      'Star lantern',
      'Carry the light to the ' + lampPoint(lamp.stand + 1).name.toLowerCase() + '.',
    )
  }
  lamp.stand = lamp.nearest = i - 12
  lamp.carrier = ''
  tell(
    events,
    p,
    'Star lantern',
    lamp.stand === 2
      ? 'The star well opens. Call Hadrun.'
      : 'Lift it again or let a companion take it north.',
  )
}

function playNote(w, p, i, events) {
  const n = w.norrveil
  const previous = n.organ
  const correct = GLYPHS[previous] === i
  n.organ = correct ? previous + 1 : 0
  const reply = previous === n.organ ? hint : tell
  events.push({ type: 'organ', id: p.id, x: p.x, z: p.z, glyph: i - 6 })
  reply(
    events,
    p,
    beacons[i].name,
    n.organ === GLYPHS.length
      ? 'The lectern stirs. Call the Hollow Cantor.'
      : (correct ? 'Next · ' + beacons[GLYPHS[n.organ]].name : 'Try again') + ' · ' + song,
  )
}

export function northReward(p, chapter) {
  if (chapter === 0) return [180, questXP(p, 360, 21)]
  if (chapter === 1) return [240, questXP(p, 480, 23)]
  return [450, questXP(p, 700, 25), 7]
}
function pay(p, chapter, events, gainXP) {
  const [gold, earned] = northReward(p, chapter)
  if (earned) gainXP(p, earned, events)
  p.gold = Math.min(1e9, p.gold + gold)
  return gold + ' gold' + (earned ? ' · ' + earned + ' XP' : '')
}
export function visitNorth(w, p, i, events, { notice, spawn, relocate, gainXP, stats }) {
  if (!nearBeacon(p, i)) return notice('Move closer to ' + beacons[i].name + '.')
  if (!northAction(w, p, i)) return notice('Check the current task on your Norrveil chart.')
  if (i === 1) {
    p.northQuest = 1
    return tell(
      events,
      p,
      'Where the Stars Fell',
      'Soren’s chart points north. Defeat the guards and recover the star.',
    )
  }
  if (i === 2) {
    p.northQuest = 2
    return tell(events, p, 'Soren’s chart', 'Show the star to Organist Torven in Skallvik.')
  }
  if (i === 3 && p.northQuest === 2) {
    p.northQuest = 3
    return tell(
      events,
      p,
      'Where the Stars Fell · complete',
      pay(p, 0, events, gainXP) + ' · Play the abbey organ. ' + song,
    )
  }
  if (i === 3) {
    p.northQuest = 6
    stats(p)
    return tell(
      events,
      p,
      'A sky restored',
      pay(p, 2, events, gainXP) + ' · Star mantle, +7 spell power',
    )
  }
  if (i === 4 || i === 5 || i === 10 || i === 11) {
    if (p.combat > 0) return notice('Wait five seconds after combat to pass the gate.')
    const entering = i === 4 || i === 10
    const dest = beacons[entering ? i + 1 : i - 1]
    populate(w, dest.zone, spawn)
    return relocate(w, p, dest, entering ? beacons[i].name : 'Skallvik', events)
  }
  if (i >= 6 && i <= 8) return playNote(w, p, i, events)
  if (i >= 12 && i <= 14) return relay(w, p, i, events)
  const boss = awakenNorth(w, i === 9 ? 1 : 2, events, spawn)
  tell(
    events,
    p,
    boss.name,
    i === 9
      ? 'Leave the glowing aisle before the chord strikes.'
      : 'Dodge the wake. Hit the reflection during each dive.',
  )
}
export function northDefeat(w, boss, events, award, gainXP) {
  const zone = boss.northBoss
  finishNorth(w, boss, true)
  for (const p of Object.values(w.players)) {
    if (!helpedNorth(w, p, zone)) continue
    award(w, p, boss, events)
    if (zone === 1 && p.northQuest === 3) {
      p.northQuest = 4
      tell(
        events,
        p,
        'The Tilted Abbey · complete',
        pay(p, 1, events, gainXP) + ' · Carry the lantern through the Black Meridian.',
      )
    } else if (zone === 2 && p.northQuest === 4) {
      p.northQuest = 5
      tell(events, p, 'The Black Meridian · complete', 'Return to Torven in Skallvik to restore the sky.')
    } else tell(events, p, boss.name, 'Victory · the ice falls silent.')
  }
}
export function tickNorrveil(w, players, dt, events, damage, spawn) {
  const { lantern, renew, abbey, meridian } = w.norrveil
  if (lantern.carrier) {
    const p = w.players[lantern.carrier]
    if (!p || p.hp <= 0 || northZone(p.x) !== 2) releaseLantern(w, p)
    else lantern.nearest = nearestStand(p)
  }
  for (let zone = 0; zone < 3; zone++) {
    if (!renew[zone] || w.time < renew[zone]) continue
    const here = players.filter((p) => northZone(p.x) === zone)
    if (!here.length) renew[zone] = 0
    else if (here.some((p) => Math.abs(p.z) < 12)) renew[zone] = w.time + 30
    else populate(w, zone, spawn)
  }
  if (!w.won && (abbey.fighting || meridian.fighting)) tickNorthFights(w, players, dt, events, damage)
}

export function validNorrveil(w) {
  const n = w.norrveil
  const bosses = w.enemies.filter((e) => e.northBoss != null)
  const guards = w.enemies.filter((e) => e.frostGuard)
  if (n == null) return !bosses.length && !guards.length
  if (
    !Array.isArray(n.renew) ||
    n.renew.length !== 3 ||
    !n.renew.every((t) => Number.isFinite(t) && t >= 0) ||
    ![0, 1, 2, 3].includes(n.organ) ||
    bosses.some((e) => ![1, 2].includes(e.northBoss)) ||
    !validNorthFight(w, 1, bosses) ||
    !validNorthFight(w, 2, bosses)
  )
    return false
  const slots = new Set()
  for (const e of guards) {
    if (
      e.kind !== 'knight' ||
      ![0, 1, 2].includes(e.pack) ||
      ![-1, 1].includes(e.side) ||
      northZone(e.x) !== e.pack ||
      northZone(e.home.x) !== e.pack
    )
      return false
    const slot = e.pack + '/' + e.side
    if (slots.has(slot)) return false
    slots.add(slot)
  }
  const lamp = n.lantern
  if (typeof lamp?.carrier !== 'string') return false
  if (lamp.carrier && Object.keys(w.players).length) {
    const p = w.players[lamp.carrier]
    if (!p || p.hp <= 0 || northZone(p.x) !== 2 || !(p.northQuest >= 4)) return false
  }
  return (
    [0, 1, 2].includes(lamp.stand) &&
    [0, 1, 2].includes(lamp.nearest) &&
    (lamp.carrier ? lamp.stand < 2 : lamp.stand === lamp.nearest) &&
    (!n.abbey.fighting || n.organ === GLYPHS.length) &&
    (!n.meridian.fighting || lamp.stand === 2)
  )
}
