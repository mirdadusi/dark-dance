import { threatened } from '../src/world/vigil.js'
import { VILLAGES, WAYPOINTS } from '../src/world/places.js'
import { workload } from '../tools/realm-endurance.mjs'
import { SPELLS } from '../src/core/sim.js'
import { persistArena } from '../src/core/arena.js'
import { isDeepStrictEqual } from 'node:util'

// Keep private character records on the disposable host. Account identity
// matters too: a correct set of heroes under the wrong keys is not recovery.
export function captureProgress(room) {
  const expected = new Map()
  for (const [hash, entry] of room.accounts) {
    const hero = room.world.players[entry.hero.id]
    if (hero) expected.set(hash, JSON.parse(JSON.stringify(persistArena(hero))))
  }
  return restored => {
    let matches = 0
    for (const [hash, hero] of expected)
      if (isDeepStrictEqual(hero, restored.accounts.get(hash)?.hero)) matches++
    return matches
  }
}

const travelGroups = 12

// Mixed play samples at 30 Hz. Reserve two seconds for spells in flight
// on a travel leg. 28 * 30 / 14 and 30 * 30 / 15 both give 60 slots.
export function scheduledCast(frame, index, ms, departing) {
  if (departing && ms % 30000 >= 28000) return -1
  return (frame + index) % (departing ? 14 : 15) === 0 ? 0 : -1
}

// Use only the starter abilities and inventory in the last received state.
// Never restart a departing attack.
export function defend(input, c, target) {
  if ((c.disengaging || c.waitingFor != null) && !input.action && c.time >= c.jumpAt) {
    input.jump = true
    c.jumpAt = undefined
  }
  if (input.cast !== 0 || input.action || (c.raid !== target && !(c.combat > 0))) return
  if (c.hp < .6 * c.maxHp && c.potions > 0 && c.potionCd === 0) input.action = 'potion'
  // Every twelfth mage travels together. Rotate the frost role within each
  // group so it doesn't go exclusively to three of the twelve destinations.
  const frost = (c.index + Math.floor(c.index / travelGroups)) % 4 === 0
  if (frost && c.combat > 0 && c.cd[2] === 0 && c.mp >= SPELLS[2].cost) input.cast = 2
  else if (c.cd[1] === 0 && c.mp >= SPELLS[1].cost) input.cast = 1
}

export function readDefender(c, message) {
  const { vigil, time } = message.patch.world
  if (vigil !== undefined) c.raid = vigil?.type === 'moon' && vigil.outcome === 'active'
    ? WAYPOINTS.findIndex(w => vigil.name === w.name + ' under siege') : -1
  const hero = message.hero
  c.mp = hero.mp
  c.cd = hero.cd
  c.potionCd = hero.potionCd
  c.maxHp = hero.maxHp ?? c.maxHp
  c.potions = hero.potions ?? c.potions
  // Use only visible warnings. Aim for the airborne part of the jump
  // at impact and discard stale cues if the next frame arrived late.
  if (!Number.isFinite(time)) return
  if (time > c.jumpAt + .4) c.jumpAt = undefined
  for (const e of message.events ?? []) {
    if (e.type === 'attack' && e.radius > 0 && Number.isFinite(e.delay) &&
      Math.hypot(e.tx - hero.x, e.tz - hero.z) <= e.radius + .9) {
      c.evadeUntil = time + e.delay + 5
      c.jumpAt = Math.min(c.jumpAt ?? Infinity, time + e.delay - .42)
    }
  }
}

// Leave time for the initial journey. A realm day lasts 12 minutes and the
// attack starts at second 7.5 of a minute, so arrive at the top of the minute.
export function rallyStart(time) {
  if (!Number.isFinite(time) || time < 0) throw Error('Missing realm clock')
  return Math.ceil((time + 2 - 30) / 60) * 60 + 30
}

export function routeFor(mode, start) {
  let minute = -1, stone
  return (index, ms) => {
    if (workload(mode, ms) !== 'crowd') return index % travelGroups
    if (mode === 'crowd') return 1
    const cycle = Math.floor(ms / 60000)
    if (minute !== cycle) {
      minute = cycle
      const { town } = threatened({ time: start + cycle * 60 + 30 })
      stone = WAYPOINTS.findIndex(w => w.name === VILLAGES[town].name)
      if (stone < 0) throw Error('Missing village waystone')
    }
    return stone
  }
}

// Keep only game-defined names and timings, never client identities or messages.
export function observeSiege(window, world) {
  const encounter = world.vigil
  if (encounter?.type !== 'moon') return
  const town = VILLAGES[threatened(world).town].name
  if (encounter.name !== town + ' under siege') throw Error('Unexpected Blood Moon town')
  window.siege = town
  window.siegeDay = encounter.day
  if (encounter.outcome === 'active') window.attacked = true
  if (encounter.outcome === 'won') window.defended = true
}
