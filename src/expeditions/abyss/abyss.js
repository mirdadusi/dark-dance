import { floors, floorAt } from './abyss-plan.js'
import { DUNGEONS } from '../../world/places.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const gateAt = (p) => DUNGEONS.findIndex((g) => distance(g, p) <= 4)
export const floorBoss = (w, f) => w.enemies.find((e) => e.abyss === f.i && e.kind === 'warden' && e.hp > 0)
const bit = (p, i) => !!(p.depths & (1 << i))
const guarding = (w, f, j) => w.enemies.some((e) => e.abyss === f.i && e.guard === j && e.hp > 0)
export const checkpoint = (p, f) => !f.depth || bit(p, f.i - 1)
export function descent(w, p) {
  const d = DUNGEONS.findIndex((g) => Math.hypot(p.x - g.cx, p.z + 70) <= 3.2)
  return d >= 0 && w.dungeons[d] ? floors[d * 3] : null
}
export function floorTask(w, p) {
  const f = floorAt(p.x)
  if (!f) return
  const state = w.abyss[f.i]
  if (!state) return
  const boss = floorBoss(w, f)
  if (state.done)
    return { slot: 3, text: f.depth === 2 ? 'Enter the return gate' : 'Descend to ' + floors[f.i + 1].name }
  if (boss)
    return {
      slot: 2,
      text: boss.intro > 0 ? 'Stand clear · ' + f.act[boss.act] : f.act[boss.act] + ' · Dodge the strikes',
    }
  if (state.mask === 3) return { slot: 2, text: 'Awaken ' + f.boss }
  const slot = state.mask & 1 ? 1 : 0
  return { slot, text: (guarding(w, f, slot) ? 'Defeat guards · ' : 'Break the ') + f.points[slot].name }
}
export function floorPrompt(w, p) {
  const stair = descent(w, p)
  if (stair) return ['abyss:' + stair.i, 'Descend to ' + stair.name]
  const f = floorAt(p.x)
  if (!f) return
  const slot = f.points.findIndex((a) => distance(a, p) <= 2.9)
  if (slot < 0) return
  if (slot === 4) return ['exit', 'Return to the Vale']
  const s = w.abyss[f.i]
  if (!s) return
  if (slot === 3) {
    if (!s.done) return ['map', 'Sealed · Open floor map']
    return f.depth === 2
      ? ['exit', 'Return to the Vale']
      : ['abyss:' + (f.i + 1), 'Descend to ' + floors[f.i + 1].name]
  }
  if (s.done || (slot < 2 && s.mask & (1 << slot)) || floorBoss(w, f)) return
  if (slot === 2 && s.mask !== 3) return ['map', 'Find both seals']
  if (slot < 2 && guarding(w, f, slot)) return
  return ['bind:' + slot, slot === 2 ? 'Awaken ' + f.boss : 'Break the ' + f.points[slot].name]
}
function populate(w, f, spawn) {
  const old = w.abyss[f.i]
  if (old && (!old.done || old.until > w.time)) return
  if (old && Object.values(w.players).some((a) => floorAt(a.x) === f)) return
  if (old) w.enemies = w.enemies.filter((e) => e.abyss !== f.i)
  w.abyss[f.i] = { mask: 0, done: false, until: 0 }
  const add = (kind, x, z) => {
    const e = spawn(w, kind, x, z, f.level)
    e.abyss = f.i
    e.name =
      (f.fire ? 'Cinder ' : 'Brine ') + { wraith: 'Spirit', archer: 'Arbalist', knight: 'Templar' }[kind]
    return e
  }
  for (const [j, a] of f.points.slice(0, 2).entries()) {
    const s = Math.sign(f.cx - a.x)
    add('knight', a.x + 3 * s, a.z + 1).guard = j
    add(j ? 'archer' : 'wraith', a.x - 2 * s, a.z - 2).guard = j
    if (f.depth === 2) add('wraith', a.x, a.z + 3).guard = j
  }
  add('archer', f.cx + 3, -54)
  add('wraith', f.cx - 2, -55)
  if (f.depth) add('knight', f.cx + 2, -58)
}
export function enterFloor(w, p, i, events, spawn, relocate, notice) {
  const f = floors[i],
    gate = gateAt(p)
  if (!f || (floorPrompt(w, p)?.[0] !== 'abyss:' + i && (gate !== Number(f.fire) || !checkpoint(p, f))))
    return notice('Return to the dungeon gate or the unlocked stair.')
  populate(w, f, spawn)
  relocate(w, p, f.points[4], f.name, events)
}
const tell = (events, p, name, message) =>
  events.push({ type: 'quest', id: p.id, x: p.x, z: p.z, name, message })
export function seal(w, p, j, events, spawn, notice) {
  const f = floorAt(p.x)
  if (!f || floorPrompt(w, p)?.[0] !== 'bind:' + j)
    return notice('Stand by an unguarded seal or the summoning dais.')
  const s = w.abyss[f.i]
  if (j < 2) {
    s.mask |= 1 << j
    for (const a of Object.values(w.players))
      if (floorAt(a.x) === f && a.hp > 0) {
        a.hp = Math.min(a.maxHp, a.hp + Math.ceil(a.maxHp * 0.25))
        a.mp = a.maxMp
        tell(
          events,
          a,
          f.points[j].name + ' broken',
          s.mask === 3
            ? 'Both seals broken · Use the northern dais.'
            : 'Mana restored · Find the second seal.',
        )
      }
    return
  }
  const e = spawn(w, 'warden', f.cx, -136, f.level + 1)
  Object.assign(e, { abyss: f.i, act: 0, name: f.boss, yaw: 0, intro: 4, cd: 0.6, summoned: true })
  e.maxHp = e.hp = Math.round([1100, 1780, 2760, 2850, 3860, 5440][f.i] * (1 + w.cycle * 0.45))
  events.push({ type: 'summon', abyss: f.i, act: 0, id: e.id, x: e.x, z: e.z, radius: 5 })
}
// Limit very large hits to one act so a high-level visitor cannot skip the
// phase change. The boss pauses briefly to telegraph its new pattern.
export function phaseHit(e, value, events) {
  if (e.act === 2) return value
  const threshold = Math.ceil(e.maxHp * (e.act === 0 ? 0.68 : 0.34))
  if (e.hp - value > threshold) return value
  e.act++
  e.intro = 1.2
  e.windup = e.frozen = 0
  e.cd = 0.16
  e.attacks = 1
  events.push({ type: 'summon', abyss: e.abyss, act: e.act, id: e.id, x: e.x, z: e.z, radius: 3 + e.act })
  return Math.max(0, e.hp - threshold)
}
export function floorVolley(w, e, power, shoot) {
  const f = floors[e.abyss]
  const n = 3 + 2 * (e.act + f.depth)
  // Brine circles turn between casts. The furnace breaks into a slow
  // second fan, offset by half a spoke to catch a premature dodge.
  for (let wave = 0; wave <= (e.act === 2 ? 1 : 0); wave++) {
    const step = f.fire ? 0.32 : (Math.PI * 2) / n
    const base = e.yaw + (f.fire ? 0 : 0.39 * e.attacks)
    for (let k = 0; k < n; k++) {
      const angle = base + (k - (n - 1) / 2 + 0.5 * wave) * step
      shoot(
        w,
        e,
        'shadow',
        { x: Math.sin(angle), z: Math.cos(angle) },
        (wave ? 5.5 : 8.5) + f.depth,
        21,
        power * (wave ? 0.33 : 0.55),
        f.fire ? 3 : 2,
      )
    }
  }
}
export function floorDefeat(w, e, events, award, grant, stats) {
  const f = floors[e.abyss],
    boss = e.kind === 'warden'
  if (boss) {
    const s = w.abyss[f.i]
    s.done = true
    s.until = w.time + 120
  }
  for (const p of Object.values(w.players)) {
    if (p.hp <= 0 || distance(p, e) > 26 || floorAt(p.x) !== f) continue
    award(w, p, e, events)
    if (!boss) continue
    const first = !bit(p, f.i)
    p.depths |= 1 << f.i
    let reward = 'Floor cleared'
    if (first) {
      stats(p)
      if (!f.fire) p.mp = Math.min(p.mp + 5, p.maxMp)
      reward = f.fire ? '+2 spell power' : '+5 max mana'
      if (f.depth === 2) {
        grant(p, f.fire ? 'weapon' : 'armor', f.fire ? 7 : 6, events)
        reward += ' · Legendary ' + (f.fire ? 'staff' : 'armor')
      }
    }
    tell(
      events,
      p,
      f.boss + ' defeated',
      reward + ' · ' + (f.depth === 2 ? 'Return gate open' : 'Lower stair open'),
    )
  }
}
export function depthStats(p) {
  for (const f of floors)
    if (bit(p, f.i)) {
      if (f.fire) p.power += 2
      else p.maxMp += 5
    }
}
export function validAbyss(w) {
  if (w.abyss === undefined) return !w.enemies.some((e) => e.abyss != null)
  if (!Array.isArray(w.abyss) || w.abyss.length !== floors.length) return false
  const bosses = new Set()
  for (const e of w.enemies)
    if (e.abyss != null) {
      const f = floors[e.abyss],
        s = w.abyss[e.abyss]
      if (!Number.isInteger(e.abyss) || !f || !s || floorAt(e.x) !== f || e.site !== -1) return false
      if (e.kind === 'warden') {
        if (
          s.mask !== 3 ||
          s.done ||
          bosses.has(f.i) ||
          ![0, 1, 2].includes(e.act) ||
          !Number.isFinite(e.intro) ||
          e.intro < 0 ||
          e.intro > 4
        )
          return false
        bosses.add(f.i)
      }
    }
  return w.abyss.every(
    (s) =>
      s === null ||
      ([0, 1, 2, 3].includes(s?.mask) &&
        typeof s.done === 'boolean' &&
        (!s.done || s.mask === 3) &&
        Number.isFinite(s.until)),
  )
}
