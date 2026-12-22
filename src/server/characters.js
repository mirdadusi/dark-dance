import { mageLook } from '../core/lineage.js'
import { join, resumeHero, validDrop } from '../core/sim.js'
import { regionKeys } from '../expeditions/regions.js'
import { acceptableContent } from './moderation.js'

export const CHARACTER_LIMIT = 4
export const namePattern = /^[a-zA-Z][a-zA-Z0-9_-]{2,15}$/

// A public account owns one identity in clan, social and moderation records.
// The active save stays at entry.hero for older checkpoints and clients.
// Only one save per account may contribute a player or drops to the world.
export const activeSlot = (entry) => entry.slot ?? 0
export function characterAt(entry, slot) {
  return activeSlot(entry) === slot ? entry : entry.bench?.find((other) => other.slot === slot)
}
export const loginName = (entry) => characterAt(entry, 0).hero.name

export function validCharacters(entry, names, cycle) {
  const { hero, bench = [], slot = 0 } = entry
  if (!Array.isArray(bench) || bench.length >= CHARACTER_LIMIT) return false
  const slots = new Set([slot])
  names.add(hero.name.toLowerCase())
  for (const other of bench) {
    const p = other?.hero
    if (
      !p ||
      p.id !== hero.id ||
      typeof p.name !== 'string' ||
      !namePattern.test(p.name) ||
      names.has(p.name.toLowerCase()) ||
      !Number.isSafeInteger(other.cycle) ||
      other.cycle < 0 ||
      other.cycle > cycle ||
      ![p.x, p.z, p.hp, p.mp, p.level].every(Number.isFinite) ||
      !Array.isArray(other.drops) ||
      !other.drops.every(
        (d) => d?.owner === hero.id && typeof d.id === 'string' && typeof d.name === 'string' && validDrop(d),
      )
    )
      return false
    slots.add(other.slot)
    names.add(p.name.toLowerCase())
  }
  // Creation only appends. Gaps or duplicates could make a mage inaccessible
  // or route a market payment to the wrong save.
  for (let i = 0; i <= bench.length; i++) if (!slots.has(i)) return false
  return true
}

export function characterList(entry, message = '') {
  const characters = [entry, ...(entry.bench ?? [])]
    .map(({ slot = 0, hero }) => ({
      slot,
      name: hero.name,
      level: hero.level,
      ...mageLook(hero),
    }))
    .sort((a, b) => a.slot - b.slot)
  return {
    type: 'characters',
    accountName: loginName(entry),
    active: activeSlot(entry),
    limit: CHARACTER_LIMIT,
    characters,
    message,
  }
}

// Resume can populate caves and wake expedition sentries. Copy only those
// collections and timers so a failed checkpoint can discard the entire switch.
// Existing player references retain their live duel and trade state.
function stageSwitch(world) {
  const next = {
    ...world,
    players: Object.assign(Object.create(null), world.players),
    drops: [...world.drops],
    enemies: [...world.enemies],
  }
  for (const key of regionKeys) {
    const region = world[key]
    if (Array.isArray(region?.renew)) next[key] = { ...region, renew: [...region.renew] }
  }
  return next
}

// Recheck authorization at the moment of entry. Several devices can have
// the same roster open while no one is playing. Never take a hash from JSON.
export function chooseCharacter(room, hash, data, capacity, checkpoint) {
  const entry = room.accounts.get(hash)
  if (!entry || entry.profile.suspendedUntil > Date.now()) return { error: 'Sign in again.' }
  const { world } = room
  const { id } = entry.hero
  if (world.players[id]) return { error: 'Already playing. Sign out on your other device first.' }
  if (room.members.size >= capacity) return { error: 'The Ashen Vale is full. Try again soon.' }
  const create = data.action === 'create'
  const slot = create ? (entry.bench?.length ?? 0) + 1 : data.slot
  const selected = characterAt(entry, slot)
  if (!create && (data.action !== 'enter' || !selected)) return { retry: 'Choose an existing character.' }
  const switching = slot !== activeSlot(entry)
  if (switching && (world.war?.caller === id || world.war?.roster.includes(id)))
    return {
      retry: 'Your current character is committed to a siege. Return to that mage until the war ends.',
    }
  const name = typeof data.name === 'string' ? data.name.trim() : ''
  if (create) {
    if (slot >= CHARACTER_LIMIT) return { retry: 'All character slots are in use.' }
    if (!namePattern.test(name))
      return { retry: 'Use 3–16 letters, numbers, underscores or dashes. Start with a letter.' }
    if (!acceptableContent(name)) return { retry: 'Choose a different mage name.' }
    if (room.byName.has(name.toLowerCase())) return { retry: 'That mage name is taken. Choose another.' }
  }

  // Do not publish a slot or reserve a name before a successful save.
  const next = switching ? stageSwitch(world) : world
  const hero = create ? join(next, id, name, mageLook(data)) : resumeHero(next, id, selected.hero)
  if (!hero) return { error: 'Could not restore this mage.' }
  hero.clan = entry.hero.clan ?? null
  if (switching && entry.hero.markUntil > world.time) hero.markUntil = entry.hero.markUntil
  hero.leap = null
  const drops = create ? [] : selected.drops
  next.drops.push(...drops)
  if (switching) {
    const previous = { slot: activeSlot(entry), hero: entry.hero, drops: entry.drops, cycle: entry.cycle }
    const bench = [...(entry.bench ?? []).filter((other) => other !== selected), previous]
    const record = { profile: entry.profile, slot, hero, drops, cycle: next.cycle, bench }
    const accounts = new Map(room.accounts)
    accounts.set(hash, record)
    if (!checkpoint({ ...room, world: next, accounts }))
      return { retry: 'Could not save your character. Please try again.' }
    room.world = next
    room.accounts = accounts
    room.byId.set(id, record)
    if (create) room.byName.set(name.toLowerCase(), hash)
  }
  return { id, hash }
}
