// Only dormant inventory can be reused between checkpoints. Individual
// drops never move after depart or restore. Gameplay copies the list into
// the mutable world and collects items by removing them, never by mutation.
// Keep heroes, profiles, escrow and live drops outside this cache. Even an
// offline seller can earn gold between two successive saves.
import { deflateSync, inflateSync } from 'node:zlib'
import { CHARACTER_LIMIT } from './characters.js'

export const PAGE_SCHEMA = 3
export const PAGE_THRESHOLD = 256
const pages = new WeakMap()
// One character normally has at most 5 potions, 27 scrolls and 14 pieces
// of gear pending. Limit both input and decoded output for every page.
const maxPage = 16 * 1024

function check(condition) {
  if (!condition) throw new Error('Invalid party checkpoint.')
}

export function dormantDrops(drops, source) {
  // Loading can move a drop out of a newly blocked path. Only retain the
  // compressed bytes when the restored record still matches byte for byte.
  if (source && JSON.stringify(drops) === source.json) pages.set(drops, source.data)
  for (const drop of drops) Object.freeze(drop)
  return Object.freeze(drops)
}

export function packDrops(drops) {
  if (!drops.length) return []
  const cached = pages.get(drops)
  if (cached) return cached
  const json = JSON.stringify(drops)
  // Keep unusual large legacy lists inline under the file's normal byte
  // ceiling. A migration must not introduce a new per-character limit.
  if (Buffer.byteLength(json) > maxPage) return drops
  const data = deflateSync(json, { level: 1 }).toString('base64')
  if (Object.isFrozen(drops) && drops.every(Object.isFrozen)) pages.set(drops, data)
  return data
}

function unpack(data, owner, sources) {
  if (Array.isArray(data)) {
    check(data.every(d => d?.owner === owner))
    return data
  }
  check(typeof data === 'string' && data.length <= 2 * maxPage)
  const bytes = Buffer.from(data, 'base64')
  check(bytes.toString('base64') === data)
  let drops
  try {
    const json = inflateSync(bytes, { maxOutputLength: maxPage }).toString('utf8')
    drops = JSON.parse(json)
    sources?.set(owner, { json, data })
  } catch {
    throw new Error('Invalid party checkpoint.')
  }
  check(Array.isArray(drops) && drops.every(d => d?.owner === owner))
  return drops
}

// Reassemble before normal save validation. In particular loadWorld checks
// coordinates and validCharacters validates every benched character's drops.
export function unpackRoster(roster, snapshot) {
  check(Array.isArray(snapshot?.world?.drops))
  const sources = new Map()
  const active = new Set(snapshot.world.drops.map(d => d.owner))
  for (const account of roster) {
    const { hero, bench = [], stored } = account
    check(Array.isArray(bench) && bench.length < CHARACTER_LIMIT)
    if (stored !== undefined) {
      check(!active.has(hero.id))
      for (const drop of unpack(stored, hero.id, sources)) snapshot.world.drops.push(drop)
    }
    for (const slot of bench) {
      const drops = unpack(slot.drops, hero.id)
      if (typeof slot.drops === 'string') pages.set(drops, slot.drops)
      slot.drops = drops
    }
  }
  return sources
}
