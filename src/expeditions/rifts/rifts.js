import { fieldHealth } from '../../core/almanac.js'
import { riftSites } from './rift-sites.js'
import { battleXP, MAX_LEVEL, xpUntil } from '../../core/ascent.js'

export const RIFT_TOUCH = 3.5
export const RIFT_RANGE = 14
export const RIFT_COOLDOWN = 60
export const ASCENSION_LEVEL = 25
export const rifts = [
  { name: 'Lantern Scar', boss: 'Orven the Bellkeeper', color: '#ff9959', level: 1, gold: 35, xp: 31 },
  { name: 'Briar Maw', boss: 'Sythra the Thornweaver', color: '#59f7bd', level: 7, gold: 120, xp: 3307 },
  { name: 'Crown of Winter', boss: 'Veyrith the Pale', color: '#9bcfff', level: 14, gold: 300, xp: 22425 },
].map((r, i) => ({ ...r, ...riftSites[i] }))

const waves = [
  [
    ['wraith', 'wraith'],
    ['archer', 'wraith', 'wraith'],
  ],
  [
    ['archer', 'wraith', 'archer'],
    ['knight', 'wraith', 'knight', 'archer'],
  ],
  [
    ['knight', 'archer', 'knight'],
    ['archer', 'knight', 'wraith', 'knight', 'archer'],
  ],
]
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const riftAt = (p) => rifts.findIndex((r) => distance(p, r) <= RIFT_TOUCH)
// Only the opener needs the Crown mark. Friends up to ten levels behind can join.
// The same minimum applies to targeting, area damage, hazards and rewards.
export const mayAscend = (p, i) => i === 2 && p.level >= ASCENSION_LEVEL && !!(p.riftMarks & (1 << i))
export const riftLevel = (i, state) =>
  state?.ascended ? Math.max(ASCENSION_LEVEL, state.ascended - 10) : rifts[i].level
export const inRift = (p, i, state) =>
  p?.hp > 0 && p.level >= riftLevel(i, state) && distance(p, rifts[i]) <= RIFT_RANGE

export function riftProfile(level, profile) {
  let riftMarks = 0
  if (Number.isInteger(profile?.riftMarks) && profile.riftMarks >= 0 && profile.riftMarks < 8)
    for (const [i, site] of rifts.entries())
      if (level >= site.level) riftMarks |= profile.riftMarks & (1 << i)
  const n = profile?.attunement
  const attunement = Number.isInteger(n) && rifts[n] && riftMarks & (1 << n) ? n : -1
  return { riftMarks, attunement }
}

function announce(events, i, state, stage, message, point = rifts[i]) {
  const { name } = rifts[i]
  const { x, z, radius } = point
  events.push({
    type: 'rift',
    rift: i,
    wave: state.wave,
    stage,
    x,
    z,
    name,
    message,
    ...(radius ? { radius, hazards: state.hazards } : {}),
  })
}

export function startRift(w, p, i, events, notice, ascend = false) {
  const site = rifts[i]
  if (riftAt(p) !== i) return notice('Stand beside the rift to open it.')
  if (p.level < site.level) return notice('Reach level ' + site.level + ' to enter ' + site.name + '.')
  if (w.rifts[i])
    return notice(w.rifts[i].phase === 'cooldown' ? 'The rift is recovering.' : 'The rift is already open.')
  if (ascend && !mayAscend(p, i)) return notice('Reach level 25 and seal the Crown of Winter first.')
  const state = { run: ++w.serial, phase: 'opening', wave: 1, until: w.time + 2, hazards: [] }
  if (ascend) state.ascended = p.level
  w.rifts[i] = state
  announce(events, i, state, 'start', 'Three waves. Dodge the circles and stay inside the boundary.')
}

function muster(w, i, state, spawn, events) {
  const site = rifts[i]
  const boss = state.wave === 3
  const group = boss ? ['warden'] : waves[i][state.wave - 1]
  for (const [j, kind] of group.entries()) {
    // Spawn in a crescent on opposite sides in successive waves.
    const angle = (j - (group.length - 1) / 2) * 0.9 + (state.wave === 2 ? Math.PI : 0)
    const x = site.x + Math.sin(angle) * 6
    const z = site.z - Math.cos(angle) * 6
    const e = spawn(w, kind, x, z, state.ascended ?? site.level)
    e.rift = i
    // The second crescent is larger. Stagger its opening strikes.
    if (state.wave === 2 && e.rank) e.cd = 1.5 + j * 0.6
    e.aggro = true
    if (boss) {
      e.name = site.boss
      e.riftBoss = true
      e.summoned = true
      const base = state.ascended ? 2450 + (state.ascended - site.level) * 145 : [300, 1120, 2450][i]
      e.maxHp = e.hp = Math.round(base * (1 + w.cycle * 0.45))
    }
    fieldHealth(e)
  }
  Object.assign(state, { phase: 'wave', until: 0, next: w.time + 1, pulse: 0 })
  announce(events, i, state, 'wave', boss ? site.boss : 'Wave ' + state.wave + ' of 3')
}

// Snapshot the targeted mage's position. Moving away after the warning always
// works, and overlapping circles only deal damage once per pulse.
function warn(w, i, state, players, events) {
  const target = players[state.pulse++ % players.length]
  const duration = [1.95, 1.8, 1.6][i]
  const mark = (x, z, radius) => ({ x, z, radius, start: w.time, end: w.time + duration })
  const spots = [mark(target.x, target.z, [2.4, 2, 1.85][i])]
  // The Bellkeeper brands one spot. Thorns cut across the arena in a rotating
  // line. The final ring leaves open lanes between the outer ice strikes.
  const count = [0, 2, 6][i]
  for (let j = 0; j < count; j++) {
    const angle = state.pulse * 0.83 + (j / count) * 2 * Math.PI
    const d = i === 1 ? 3.65 : 5.2
    const x = target.x + d * Math.cos(angle)
    const z = target.z + d * Math.sin(angle)
    if (distance({ x, z }, rifts[i]) <= RIFT_RANGE) spots.push(mark(x, z, i === 1 ? 2 : 1.65))
  }
  state.hazards = spots
  announce(events, i, state, 'warning', 'Move out of the marked area.', spots[0])
}

function strike(w, i, state, players, damage, events) {
  announce(events, i, state, 'strike', '', state.hazards[0])
  const power = state.ascended ? 65 + (state.ascended - rifts[i].level) * 3 : [14, 38, 65][i]
  for (const p of players)
    if (state.hazards.some((h) => distance(p, h) <= h.radius)) damage(w, p, power + w.cycle * 8, events)
  state.hazards = []
  state.next = w.time + (state.wave === 3 ? 1.6 : 2.4)
}

export function riftPayout(p, i, first = !(p.riftMarks & (1 << i)), ascended = 0) {
  const site = rifts[i]
  const gold = Math.min(1e9 - p.gold, first ? site.gold : Math.floor(site.gold / 4))
  const level = Math.min(ascended, p.level)
  const base = ascended
    ? battleXP(level, 100 + 5 * level)
    : first
      ? site.xp
      : Math.floor(site.xp / 4)
  const xp = Math.min(base, xpUntil(p))
  return { gold, xp }
}

function settle(w, i, state, players, gainXP, events) {
  const site = rifts[i]
  announce(events, i, state, 'won', site.boss + ' has fallen.')
  w.rifts[i] = { phase: 'cooldown', wave: 3, until: w.time + RIFT_COOLDOWN, hazards: [] }
  for (const p of players) {
    // A spectator must land a hit in this attempt. Distant players, ghosts
    // and earlier runs at this site cannot claim the final reward.
    if (p.riftRun !== state.run) continue
    const first = !(p.riftMarks & (1 << i))
    if (p.riftMarks === 0) p.attunement = i
    p.riftMarks |= 1 << i
    const { gold, xp } = riftPayout(p, i, first, state.ascended)
    p.gold += gold
    gainXP(p, xp, events)
    events.push({
      type: 'riftReward',
      id: p.id,
      x: p.x,
      z: p.z,
      name: site.name,
      rift: i,
      first,
      gold,
      xp,
      message: '+' + gold + ' gold' + (xp ? ' · +' + xp + ' XP' : '') + (first ? ' · New attunement' : ''),
    })
  }
}

// The realm clock can advance by hours while combat is paused. Preserve the
// time left to sidestep a telegraph on reconnect, but let cooldowns expire.
export function skipRiftTime(w, delta) {
  for (const [i, state] of w.rifts.entries()) {
    if (!state) continue
    if (state.phase === 'cooldown') {
      if (w.time >= state.until) w.rifts[i] = null
    } else if (state.phase === 'opening') state.until += delta
    else {
      state.next += delta
      for (const h of state.hazards) {
        h.start += delta
        h.end += delta
      }
    }
  }
}

function abandon(w, i, state, events) {
  w.enemies = w.enemies.filter((e) => e.rift !== i)
  w.bolts = w.bolts.filter((b) => b.rift !== i)
  w.rifts[i] = null
  announce(events, i, state, 'reset', 'No defenders remain. The rift has closed.')
}

export function tickRifts(w, players, events, spawn, damage, gainXP) {
  for (let i = 0; i < rifts.length; i++) {
    const state = w.rifts[i]
    if (!state) continue
    if (state.phase === 'cooldown') {
      if (w.time >= state.until) w.rifts[i] = null
      continue
    }
    const here = players.filter((p) => inRift(p, i, state))
    if (!here.length) {
      abandon(w, i, state, events)
      continue
    }
    // Clear dead waves even on the frame another party member wins at the
    // Spire. No new foes or hazards can appear during the victory screen.
    if (state.phase === 'wave' && !w.enemies.some((e) => e.rift === i)) {
      w.bolts = w.bolts.filter((b) => b.rift !== i)
      if (state.wave === 3) settle(w, i, state, here, gainXP, events)
      else {
        state.phase = 'opening'
        // Only living contributors inside the ring recover between waves.
        // Leave the original level-one tutorial unchanged.
        for (const p of here) {
          if (p.riftRun !== state.run || (!i && !w.cycle)) continue
          p.mp = p.maxMp
          p.hp = p.maxHp
        }
        state.wave++
        state.until = w.time + 2
        state.hazards = []
      }
    } else if (w.won) continue
    else if (state.phase === 'opening') {
      if (w.time >= state.until) muster(w, i, state, spawn, events)
    } else if (state.hazards.length) {
      if (w.time >= state.hazards[0].end) {
        strike(w, i, state, here, damage, events)
        if (!here.some((p) => p.hp > 0)) abandon(w, i, state, events)
      }
    } else if (w.time >= state.next) warn(w, i, state, here, events)
  }
}

export function validRifts(w) {
  const index = (i) => Number.isInteger(i) && rifts[i]
  if (
    !w.enemies.every(
      (e) =>
        e.rift == null ||
        (index(e.rift) &&
          w.rifts?.[e.rift]?.phase === 'wave' &&
          (e.kind === 'warden') === (w.rifts[e.rift].wave === 3) &&
          !!e.riftBoss === (e.kind === 'warden') &&
          e.site === -1 &&
          e.hp > 0),
    )
  )
    return false
  if (
    !w.bolts.every(
      (b) => b.rift == null || (index(b.rift) && b.hostile && w.rifts?.[b.rift]?.phase === 'wave'),
    )
  )
    return false
  if (w.rifts === undefined) return true
  return (
    Array.isArray(w.rifts) &&
    w.rifts.length === rifts.length &&
    w.rifts.every((s, i) => {
      if (s === null) return true
      if (!Number.isFinite(s?.until) || !Array.isArray(s.hazards) || ![1, 2, 3].includes(s.wave)) return false
      if (
        s.ascended !== undefined &&
        (i !== 2 ||
          !Number.isInteger(s.ascended) ||
          s.ascended < ASCENSION_LEVEL ||
          s.ascended > MAX_LEVEL ||
          s.phase === 'cooldown')
      )
        return false
      if (s.phase === 'cooldown') return s.wave === 3 && !s.hazards.length
      if (!Number.isSafeInteger(s.run) || s.run <= 0 || s.run > w.serial) return false
      if (s.phase === 'opening') return !s.hazards.length
      return (
        s.phase === 'wave' &&
        w.enemies.some((e) => e.rift === i) &&
        Number.isFinite(s.next) &&
        Number.isSafeInteger(s.pulse) &&
        s.pulse >= 0 &&
        s.hazards.length <= 7 &&
        s.hazards.every(
          (h) =>
            [h?.x, h?.z, h?.start, h?.end, h?.radius].every(Number.isFinite) &&
            h.end > h.start &&
            h.radius > 0 &&
            h.radius <= 3 &&
            distance(h, rifts[i]) <= RIFT_RANGE,
        )
      )
    })
  )
}

// A narrow fan leaves the Bellkeeper's flanks open, while thorn volleys
// split to either side and the winter crown turns between radial bursts.
export function riftVolley(w, e, power, shoot) {
  const count = [3, 6, 12][e.rift]
  for (let j = 0; j < count; ++j) {
    const gap = j - (count - 1) / 2
    const yaw = e.yaw + (e.rift === 2 ? e.attacks * 0.21 + (j * Math.PI) / 6 : gap * (e.rift ? 0.36 : 0.48))
    shoot(
      w,
      e,
      'shadow',
      { x: Math.sin(yaw), z: Math.cos(yaw) },
      7 + e.rift,
      18,
      power * 0.7,
      [1, 4, 2][e.rift],
    )
  }
}
