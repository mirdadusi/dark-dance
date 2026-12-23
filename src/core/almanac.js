// The simulation is the clock. A party and its solo counterpart advance by
// two world minutes per second, independent of the browser's local time zone.
const HOUR = 30
const DAY = 24 * HOUR
const START = 6.75 * HOUR

// Substeps are fractions of a second. Treat 07:59:59.999999 as 08:00 so
// that the HUD, map and spawn checks agree on every hour boundary.
const elapsed = (w) => START + w.time + 1e-7
const pad = (n) => String(n).padStart(2, '0')
export const solarHour = (w) => (elapsed(w) % DAY) / HOUR
export const worldDay = (w) => Math.floor(elapsed(w) / DAY) + 1

export function clock(w) {
  const minutes = Math.floor((elapsed(w) * 60) / HOUR)
  const hour = Math.floor(minutes / 60) % 24
  const minute = minutes % 60
  return {
    day: worldDay(w),
    hour,
    minute,
    label: pad(hour) + ':' + pad(minute),
    phase: hour < 5 || hour >= 20 ? 'Night' : hour < 8 ? 'Dawn' : hour < 17 ? 'Day' : 'Dusk',
  }
}

export const ranks = [
  { name: 'Normal', color: '#e5d7ba', health: 1, power: 1, speed: 1 },
  { name: 'Veteran', color: '#87c9ff', health: 1.12, power: 1.08, speed: 1.04 },
  { name: 'Elite', color: '#e797ff', health: 1.24, power: 1.16, speed: 1.09 },
  // The boss combat profile already has its own damage, pursuit and attack timings.
  { name: 'Boss', color: '#ffac50', health: 1, power: 1, speed: 1 },
]

export function rankEnemy(e) {
  if (Number.isInteger(e.rank) && ranks[e.rank]) return e
  e.rank = e.kind === 'warden' ? 3 : e.level >= 6 ? 2 : e.level >= 3 ? 1 : 0
  const health = ranks[e.rank].health
  e.maxHp = Math.round(e.maxHp * health)
  e.hp = Math.round(e.hp * health)
  return e
}

// Camps and patrols carry their own slot in the world. Exclude the starter
// camp and leave dungeon packs, boss reinforcements and seals on their budgets.
export const fieldFighter = (e) =>
  (e.rank === 1 || e.rank === 2) && (e.camp != null || e.patrol != null)

// A level 10 Nightfall mage hits for ~100 per bolt. A honed Cinderbrand
// with Potency can open with 810 damage. Budget by enemy level, so a nearby
// mage's gear and the number of players never change anyone's health bar.
const fieldBolts = { wraith: 9.5, archer: 10.25, knight: 12 }
const packBolts = { wraith: 9.5, archer: 9.75, knight: 10 }
const summonBolts = { wraith: 4.25, archer: 4.75, knight: 6 }

export function fieldHealth(e) {
  let floor = 0
  if (e.kind === 'warden') {
    // The opening rift's small cycle bonus otherwise falls behind by the
    // fourth journey. Keep every other boss on its authored phase budget.
    if (e.rift === 0) floor = 100 * e.level
  } else if (e.reinforcement) {
    if (e.rank === 2) floor = summonBolts[e.kind] * Math.min(20 * (e.level - 4), 50 + 5 * e.level)
  } else if (e.rank >= 1) {
    const power = Math.min(14 * (e.level - 1), 40 + 6 * e.level)
    floor = (fieldFighter(e) ? fieldBolts : packBolts)[e.kind] * power
  }
  floor = Math.round(floor)
  if (e.maxHp > 0 && e.maxHp < floor) {
    // Apply the same floor to old saves once, retaining the fraction wounded.
    e.hp = Math.round((e.hp / e.maxHp) * floor)
    e.maxHp = floor
  }
  return e
}

// These clear stretches of road have room for the mage and three companions.
// The scroll lands outside melee range with a clear line of sight to the boss.
export const hunts = [
  {
    name: 'Ashwing',
    place: 'Eastwatch',
    hour: 8,
    level: 3,
    color: '#ffc15b',
    x: 69,
    z: -20,
    landing: { x: 62, z: -12 },
    health: 0.34,
  },
  {
    name: 'Mire Queen',
    place: 'Mistfen',
    hour: 16,
    level: 6,
    color: '#5af5ba',
    x: -1,
    z: 72,
    landing: { x: -11, z: 67 },
    health: 0.74,
  },
  {
    name: 'Nightglass',
    place: 'Starfall Pass',
    hour: 0,
    level: 9,
    color: '#c38bff',
    x: -25,
    z: -78,
    landing: { x: -15, z: -73 },
    health: 1.15,
  },
]

export function huntLanding(i) {
  return { ...hunts[i].landing }
}

const activeHunt = (w, i) => w.enemies.some((e) => e.hunt === i && e.hp > 0)

// Day 1 starts at 06:45. A midnight before the world was created is never due.
function latestDay(time, hunt) {
  const day = 1 + Math.floor((time - hunt.hour * HOUR) / DAY)
  return day === 1 && hunt.hour * HOUR < START ? 0 : day
}

// A legacy save or a fresh journey starts at its current time without
// replaying any hunts from earlier that day.
export function restoreHunts(w) {
  w.huntDays = hunts.map((hunt) => latestDay(elapsed(w), hunt))
  return w.huntDays
}

// Rest uses the exact interval. Only the displayed countdown rounds up.
export function untilHunt(w, i) {
  const slot = hunts[i].hour * HOUR
  const next = Math.floor((elapsed(w) - slot) / DAY) + 1
  return next * DAY + slot - START - w.time
}

export function schedule(w, i) {
  if (w.worldNews?.hunts.includes(i) ?? activeHunt(w, i)) return { active: true, seconds: 0 }
  return { active: false, seconds: Math.ceil(untilHunt(w, i) - 1e-7) }
}

export function advanceHunts(w, spawn, events) {
  if (w.won) return
  const time = elapsed(w)
  for (let i = 0; i < hunts.length; i++) {
    const h = hunts[i]
    const day = latestDay(time, h)
    if (day <= w.huntDays[i]) continue
    // A boss that survives into the next day's slot consumes that slot.
    // Killing it a moment later must not immediately spawn a replacement.
    w.huntDays[i] = day
    if (activeHunt(w, i)) continue
    const boss = spawn(w, 'warden', h.x, h.z, h.level)
    boss.name = h.name
    boss.hunt = i
    boss.rank = 3
    boss.maxHp = Math.round(boss.maxHp * h.health)
    boss.hp = boss.maxHp
    boss.yaw = Math.atan2(h.landing.x - boss.x, h.landing.z - boss.z)
    events.push({ type: 'hunt', id: boss.id, x: boss.x, z: boss.z, hunt: i, name: h.name })
  }
}
