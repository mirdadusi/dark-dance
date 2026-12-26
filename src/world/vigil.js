import { BUILDINGS } from './houses.js'
import { fieldHealth, solarHour, worldDay } from '../core/almanac.js'
import { questXP } from '../core/ascent.js'
import { VILLAGES } from './places.js'

export const roadsides = [
  { name: 'East gate', town: 0, x: -13, z: 9, range: 4 },
  { name: 'West gate', town: 1, x: 61, z: 24, range: 4 },
]
export const troves = [
  { x: -134, z: 48, name: 'Pinewood cache', clue: 'Five steps east of the Hollowpine stone' },
  { x: -64, z: -138, name: 'Icebound cache', clue: 'Five steps west of Frostvein Pass' },
  { x: 118, z: -131, name: 'Starwatch cache', clue: 'Five steps east of Rimewatch' },
]
export const hiddenDoors = [2, 4].map((i) => ({
  x: BUILDINGS[i].cx + 2.6,
  z: -5.75,
  name: 'The Hollow Road',
  to: BUILDINGS[6 - i],
  range: 1.55,
  room: i,
}))
export const hiddenAt = (p) =>
  p.caches === 7 ? hiddenDoors.find((d) => Math.hypot(d.x - p.x, d.z - p.z) < 2.2) : null
export const atTrove = (p, i) =>
  !(p.caches & (1 << i)) && Math.hypot(p.x - troves[i].x, p.z - troves[i].z) < 2
const landing = { name: 'Caravan stop', x: 60, z: 24, town: 1, range: 2.5 }
const ambush = { name: 'The broken axle', x: 40, z: 24, town: 1, range: 3 }
export const trouble = (w) => {
  const h = solarHour(w)
  return h >= 21 ? 'moon' : h >= 12 && h < 15 ? 'road' : ''
}
export const threatened = (w) => roadsides[(worldDay(w) - 1) % 2]
const raidLevel = (w, moon) => moon ? 8 + threatened(w).town * 3 : 4
export function roadTarget(w) {
  const active = w.worldNews
    ? w.vigil?.type === 'road' && w.worldNews.raiders > 0
    : w.enemies.some((e) => e.raid === 'road' && e.hp > 0)
  return active ? ambush : landing
}
export function caravan(w) {
  const h = solarHour(w)
  const raided = trouble(w) === 'road' && w.vigil?.outcome !== 'won'
  const turning = h >= 12
  const time = (h - 11.5) * 30
  const distance = Math.max(0, Math.min(20, (time * 4) / 3))
  const returnAt = raided
    ? 15
    : Math.max(12, w.vigil?.type === 'road' && w.vigil?.outcome === 'won' ? (w.vigil.returnAt ?? 12) : 12)
  const home = (h - returnAt) * 30
  const back = Math.max(0, Math.min(20, (home * 4) / 3))
  return {
    x: landing.x - distance + back,
    z: 24,
    angle: turning ? Math.PI / 2 : -Math.PI / 2,
    speed: (distance > 0 && distance < 20) || (back > 0 && back < 20) ? 4 / 3 : 0,
    visible: h >= 6 && h < 19,
    open: h >= 6 && h < 19 && (h < 11.5 || home >= 15),
  }
}
export function cartNear(w, p) {
  const v = caravan(w)
  return v.open && Math.hypot(p.x - v.x, p.z - v.z) < 4.4
}
export function vigil(w, spawn, events) {
  const type = trouble(w),
    day = worldDay(w)
  if ((w.vigil?.type || '') === type && (!type || w.vigil.day === day)) return
  if (w.vigil) {
    const invaders = new Set(w.enemies.filter((e) => e.raid).map((e) => e.id))
    w.enemies = w.enemies.filter((e) => !e.raid)
    w.bolts = w.bolts.filter((b) => !invaders.has(b.owner))
    w.vigil = null
  }
  if (!type) return
  const moon = type === 'moon',
    place = moon ? threatened(w) : ambush
  const name = moon ? VILLAGES[place.town].name + ' under siege' : 'Ambush on the west road'
  w.vigil = { day, type, outcome: 'active', name }
  events.push({
    type: 'vigil',
    ...place,
    name,
    message: moon
      ? 'Defend the gate before midnight. Open World Hunts [H].'
      : 'Rescue the caravan by 15:00. Open World Hunts [H].',
  })
  const kinds = moon
    ? ['archer', 'knight', 'wraith', 'knight', 'wraith', 'archer']
    : ['archer', 'knight', 'archer', 'knight']
  const level = raidLevel(w, moon)
  for (const [j, kind] of kinds.entries()) {
    const e = spawn(
      w,
      kind,
      place.x + ((j % 3) - 1) * 2.1,
      place.z + (j < 3 ? 1 : -1) * 1.6,
      level,
    )
    e.raid = type
    e.name = moon
      ? 'Moonbound ' + (kind === 'wraith' ? 'Hollow' : kind === 'knight' ? 'Knight' : 'Archer')
      : kind === 'knight'
        ? 'Highwayman'
        : 'Poacher'
    if (moon) e.hp = e.maxHp = Math.round(e.maxHp * 1.65)
    fieldHealth(e)
  }
}

// Each day has one roadside ambush and one gate attack. Sign separates
// the two without advancing the world's sequence for enemies and drops.
export function defenseRun(w, raid = w.vigil?.type) {
  const v = w.vigil
  if (!w.publicRealm || v?.outcome !== 'active' || raid !== v.type || !Number.isSafeInteger(v.day) || v.day < 1)
    return 0
  return v.type === 'moon' ? -v.day : v.day
}

export function finishVigil(w, e, events, gainXP, grant, defenders) {
  if (!e.raid || w.vigil?.type !== e.raid || w.vigil.outcome !== 'active') return
  if (w.enemies.some((a) => a.raid && a.hp > 0)) return
  const moon = e.raid === 'moon'
  w.vigil.outcome = 'won'
  w.vigil.returnAt = solarHour(w)
  const name = moon ? 'City defended' : 'Caravan rescued'
  events.push({
    type: 'vigil',
    x: e.x,
    z: e.z,
    name,
    message: moon ? 'The gate holds until dawn.' : 'The wagon returns to Alderwick.',
  })
  const level = raidLevel(w, moon)
  for (const p of defenders) {
    if (Math.hypot(e.x - p.x, e.z - p.z) > 22 || Math.hypot(p.x, p.z) <= 3 || p.hp <= 0) continue
    const gold = Math.min(1e9 - p.gold, moon ? 145 : 65)
    p.gold += gold
    const earned = questXP(p, moon ? 215 : 90, level)
    if (earned) gainXP(p, earned, events)
    grant(p, 'scroll', moon ? 2 : 1, events)
    events.push({
      type: 'quest',
      x: p.x,
      z: p.z,
      id: p.id,
      name,
      message: '+' + gold + ' gold' + (earned ? ' · +' + earned + ' XP' : ''),
    })
  }
}
