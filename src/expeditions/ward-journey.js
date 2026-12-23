import { xpFor, xpUntil } from '../core/ascent.js'

// The Far Shores all have a town, a trial, a second town and a final trial.
// Each plan supplies coordinates and reward amounts. Gate and payment checks are shared.
const gates = { 3: 4, 4: 3, 10: 11, 11: 10, 15: 16, 16: 15 }
const budgets = [2, 5, 3, 8]
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)

export function tell(events, p, name, message) {
  events.push({ type: 'quest', id: p.id, x: p.x, z: p.z, name, message })
}

export function wardJourney({ departure, points, zoneAt, chapters, hallReach = 3.2 }) {
  const atPort = (p) => distance(p, departure) <= 4
  // The altar cannot overlap a control in the same room.
  const near = (p, i) => distance(p, points[i]) <= (i === 0 ? 4 : points[i].zone ? hallReach : 3.5)
  const rest = (p) => zoneAt(p.x) === 0 && (near(p, 1) || near(p, 8) || near(p, 9))
  const rewards = chapters.map(([gold, level], i) => [gold, Math.round((xpFor(level) * budgets[i]) / 100)])

  function pay(p, chapter, events, gainXP) {
    const [gold, budget] = rewards[chapter]
    const xp = Math.min(budget, xpFor(p.level), xpUntil(p))
    if (xp) gainXP(p, xp, events)
    p.gold = Math.min(1e9, p.gold + gold)
    return gold + ' gold' + (xp ? ' · +' + xp + ' XP' : '')
  }

  // Call only after checking this traveller's current stage and proximity.
  function cross(w, p, i, events, { notice, spawn, relocate }, guards) {
    if (p.combat > 0) return notice('Wait five seconds after combat to cross.')
    const dest = points[gates[i]]
    guards.populate(w, dest.zone, spawn)
    return relocate(w, p, dest, points[i].name, events)
  }
  return { atPort, near, rest, rewards, pay, cross }
}

export const isWardGate = (i) => Object.hasOwn(gates, i)
