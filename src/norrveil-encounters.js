import { northCenters, northZone } from './norrveil-plan.js'

// Timers use simulation seconds. The scene renders the same decisions as the
// host. A late join never re-rolls a warning or restarts its countdown.
export const NORTH_DURATIONS = { sing: 5, chord: 2.5, surface: 4, wake: 3, dive: 10 }
const phases = {
  sing: 'chord',
  chord: 'sing',
  surface: 'wake',
  wake: 'dive',
  dive: 'surface',
}
const openings = [null, 'sing', 'surface']
const titles = ['', 'The Hollow Cantor', 'Hadrun, Eater of Stars']
export const encounter = (w, zone) => (zone === 1 ? w.norrveil.abbey : w.norrveil.meridian)
export const northLord = (w, zone) => w.enemies.find((e) => e.northBoss === zone && e.hp > 0)
export const inChoir = (p, zone) => Math.abs(p.x - northCenters[zone]) <= 24 && p.z >= -65 && p.z <= -24
const laneOf = (p, zone) => {
  const x = p.x - northCenters[zone]
  return x < -8 ? 0 : x > 8 ? 2 : 1
}
export const emptyFight = (run = 0) => ({
  run,
  fighting: false,
  phase: 'idle',
  remaining: 0,
  lane: 1,
  alone: 0,
  until: 0,
})
const mark = (w, zone) => (zone === 1 ? w.norrveil.abbey.run : -w.norrveil.meridian.run)

export function restoreNorthRun(w, p, record) {
  const zone = northZone(p.x)
  if (zone > 0 && encounter(w, zone).fighting && record.northRun === mark(w, zone) && inChoir(p, zone))
    p.northRun = record.northRun
}
export function canHitNorth(w, p, zone) {
  return (
    p?.hp > 0 &&
    p.northQuest >= zone + 2 &&
    inChoir(p, zone) &&
    (zone === 1 || w.norrveil.meridian.phase === 'dive')
  )
}
export function northHit(w, p, zone) {
  if (!canHitNorth(w, p, zone)) return false
  p.northRun = mark(w, zone)
  return true
}
export function helpedNorth(w, p, zone) {
  return p.hp > 0 && p.northRun === mark(w, zone) && inChoir(p, zone)
}
export function pausedNorth(w, zone) {
  return encounter(w, zone).phase !== openings[zone]
}

function begin(s, phase) {
  s.phase = phase
  s.remaining = NORTH_DURATIONS[phase]
}
const toll = (events, e) => events.push({ type: 'toll', id: e.id, x: e.x, z: e.z })
export function awakenNorth(w, zone, events, spawn) {
  const s = encounter(w, zone)
  const e = spawn(w, 'warden', northCenters[zone], -45, zone === 1 ? 23 : 25)
  const hp = (zone === 1 ? 5400 : 6450) + w.cycle * 950
  Object.assign(e, { name: titles[zone], northBoss: zone, hp, maxHp: hp, summoned: true, cd: 2, yaw: 0 })
  Object.assign(s, { fighting: true, run: s.run + 1, alone: 0, lane: 1 })
  begin(s, openings[zone])
  toll(events, e)
  return e
}
export function finishNorth(w, boss, victory) {
  const s = encounter(w, boss.northBoss)
  Object.assign(s, emptyFight(s.run))
  if (victory) s.until = w.time + (boss.northBoss === 1 ? 60 : 90)
  for (const b of w.bolts) if (b.owner === boss.id) b.life = 0
}

// The cantor targets a singer when his chord starts. Hadrun sweeps the
// floes in a fixed order, centre → east → west, regardless of aggro changes.
function impact(w, s, boss, party, events, damage) {
  const zone = boss.northBoss
  const x = northCenters[zone] + 16 * (s.lane - 1)
  for (const z of [-59, -45, -31]) events.push({ type: 'slam', id: boss.id, x, z, radius: 7 })
  for (const p of party) {
    if (laneOf(p, zone) !== s.lane) continue
    damage(w, p, Math.ceil(p.maxHp * (zone === 1 ? 0.21 : 0.31)) + 10, events)
  }
}

function tickPhase(w, s, boss, party, dt, events, damage) {
  const remaining = Math.max(0, s.remaining - dt)
  // Cold water ticks once every two seconds after the initial collapse.
  // Stepping onto the safe ice before the next pulse avoids the damage.
  if (s.phase === 'dive' && remaining > 0 && Math.ceil(remaining / 2) < Math.ceil(s.remaining / 2)) {
    for (const p of party) if (laneOf(p, 2) === s.lane) damage(w, p, Math.ceil(p.maxHp * 0.08) + 8, events)
  }
  s.remaining = remaining
  if (s.remaining > 0) return
  const prior = s.phase
  if (prior === 'chord' || prior === 'wake') impact(w, s, boss, party, events, damage)
  if (prior === 'sing') s.lane = laneOf(party[0], 1)
  if (prior === 'dive') s.lane = (s.lane + 1) % 3
  if (prior === 'sing' || prior === 'surface') {
    boss.windup = 0
    toll(events, boss)
  }
  begin(s, phases[prior])
}

export function tickNorthFights(w, players, dt, events, damage) {
  for (let zone = 1; zone <= 2; zone++) {
    const s = encounter(w, zone)
    if (!s.fighting) continue
    const party = players.filter((p) => p.hp > 0 && inChoir(p, zone))
    if (!party.length) {
      s.alone += dt
      if (s.alone >= 45) {
        const boss = northLord(w, zone)
        finishNorth(w, boss, false)
        w.enemies = w.enemies.filter((e) => e !== boss)
      }
      continue
    }
    s.alone = 0
    tickPhase(w, s, northLord(w, zone), party, dt, events, damage)
  }
}

export function northVolley(w, e, power, shoot) {
  const cantor = e.northBoss === 1
  const count = e.hp < e.maxHp / 2 ? 9 : 5
  for (let i = 0; i < count; i++) {
    const yaw = e.yaw + (i - (count - 1) / 2) * (cantor ? 0.33 : 0.22)
    shoot(
      w,
      e,
      'shadow',
      { x: Math.sin(yaw), z: Math.cos(yaw) },
      cantor ? 8 : 11,
      20,
      power * 0.58,
      2,
      cantor ? 0 : 1,
    )
  }
}

export function validNorthFight(w, zone, bosses) {
  const s = encounter(w, zone)
  if (
    !s ||
    !Number.isSafeInteger(s.run) ||
    s.run < 0 ||
    !Number.isFinite(s.until) ||
    s.until < 0 ||
    !Number.isFinite(s.alone) ||
    s.alone < 0 ||
    s.alone >= 45 ||
    ![0, 1, 2].includes(s.lane) ||
    !Number.isFinite(s.remaining) ||
    typeof s.fighting !== 'boolean'
  )
    return false
  const live = bosses.filter((e) => e.northBoss === zone)
  if (!s.fighting) return !live.length && s.phase === 'idle' && !s.remaining && !s.alone
  const allowed = zone === 1 ? ['sing', 'chord'] : ['surface', 'wake', 'dive']
  const [e] = live
  return (
    s.run > 0 &&
    allowed.includes(s.phase) &&
    s.remaining > 0 &&
    s.remaining <= NORTH_DURATIONS[s.phase] &&
    live.length === 1 &&
    e.kind === 'warden' &&
    e.hp > 0 &&
    e.summoned === true &&
    inChoir(e, zone) &&
    inChoir(e.home, zone)
  )
}
