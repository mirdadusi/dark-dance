import { mageLook } from '../core/lineage.js'
import { migrateHero } from '../world/geography.js'
import { INTERIORS } from '../world/places.js'
// Only the host opens these files. Each party has one atomic checkpoint of its
// empty map and its private hero records. Never attach a record to world.
import { createHash, randomBytes, randomInt } from 'node:crypto'
import {
  closeSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { open, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join as pathJoin, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validMarket } from './market.js'
import { checkpointWriter, checkSaveSize } from './checkpoint-writer.js'
import { rosterPages } from './roster-pages.js'
import { validCharacters } from './characters.js'
import { dormantDrops, packDrops, PAGE_SCHEMA, PAGE_THRESHOLD, unpackRoster } from './drop-pages.js'
import { persistArena } from '../core/arena.js'
import { PUBLIC_CODE, validProfile, MAX_ACCOUNTS } from './citizens.js'
import { acceptableContent, validReports } from './moderation.js'
import { clanLocked } from '../core/siege.js'
import { advanceTime, createWorld, join, leave, loadWorld, resumeHero, roomSaveView } from '../core/sim.js'

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ'
const CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/
const TOKEN = /^[A-Za-z0-9_-]{43}$/
const DIGEST = /^[a-f0-9]{64}$/
const PLAYER = /^p[a-f0-9]{16}$/
const SUFFIX = '.dd-world.json'
const SCHEMA = 1
// Pre-roster hosts must refuse a multi-character checkpoint. Otherwise their
// next save would silently drop every dormant character and its escrow.
const ROSTER_SCHEMA = 2
const MAX_WORLDS = 256
const MAX_HEROES = 64
export const REALM_BYTES = 32 * 1024 * 1024
const maxBytes = (code) => (code === PUBLIC_CODE ? REALM_BYTES : 1024 * 1024)
const MAX_CLANS = 8
const CLAN = /^c[a-f0-9]{12}$/
const COLOR = /^#[a-f0-9]{6}$/i
const freshCode = () => Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
const digest = (token) => createHash('sha256').update(token).digest('hex')

function cleanName(value, limit) {
  if (typeof value !== 'string') return ''
  const name = value.normalize('NFC').trim().replace(/ +/g, ' ')
  if (name.length > limit || !/^[\p{L}\p{M}\p{N} ’'_-]+$/u.test(name) || !/[\p{L}\p{N}]/u.test(name))
    return ''
  return name
}

const comma = Buffer.from(',')
const endRoster = Buffer.from(']}')

function archive(room, background = false, pages) {
  const { world, accounts, code } = room
  // The drop list is private for dormant appends. Nested encounter records
  // are borrowed until JSON.stringify below, before any asynchronous work.
  const snapshot = roomSaveView(world)
  const paged = code === PUBLIC_CODE && accounts.size >= PAGE_THRESHOLD
  const rows = []
  let hasBench = false
  function encode(row) {
    if (typeof row === 'string') return row
    if (!paged) return JSON.stringify(row)
    const { bench, stored } = row
    return JSON.stringify({
      ...row,
      bench: bench?.map(slot => ({ ...slot, drops: packDrops(slot.drops) })),
      stored: stored?.length ? packDrops(stored) : undefined,
    })
  }
  for (const [hash, entry] of accounts) {
    const current = world.players[entry.hero.id]
    const stored = !current && entry.cycle === world.cycle ? entry.drops : null
    const row = {
      hash,
      profile: entry.profile,
      hero: persistArena(current || entry.hero),
      slot: entry.slot,
      bench: entry.bench,
      stored: paged ? stored : undefined,
      cycle: current ? world.cycle : entry.cycle,
    }
    // Freeze the live frame before yielding. Restored mages resume into a
    // fresh object. Depart replaces the account's hero and drops, so hold
    // the original references here. All other changes to dormant records
    // (sales, profile edits, slot switches) cross the sync save barrier.
    if (paged && pages) {
      const bytes = () => Buffer.from(encode(row))
      if (rows.length) rows.push(comma)
      rows.push(current ? bytes() : pages.row(entry, hash, world.cycle, bytes))
    } else rows.push(background && current ? encode(row) : row)
    if (entry.bench !== undefined) hasBench = true
    if (!paged && stored) snapshot.world.drops.push(...stored)
  }
  const header = {
    schema: paged ? PAGE_SCHEMA : hasBench ? ROSTER_SCHEMA : SCHEMA,
    code,
    savedAt: Date.now(),
    progressId: room.progressId,
    invite: room.invite,
    market: room.market,
    reports: room.reports?.length ? room.reports : undefined,
    snapshot,
  }
  // Small immediate checkpoints have no cached byte segments. Encode the
  // document once, without an intermediate string per mage and a join.
  if (!background && !paged) return JSON.stringify({ ...header, roster: rows })
  const prefix = JSON.stringify(header).slice(0, -1) + ',"roster":['
  if (background) return { prefix, rows, encode, limit: maxBytes(code) }
  // Limit the encoded byte count before allocating the final block. A
  // single non-ASCII name must not widen a multi-megabyte JSON string.
  const parts = [Buffer.from(prefix), ...rows, endRoster]
  const size = parts.reduce((sum, b) => sum + b.length, 0)
  checkSaveSize(size, maxBytes(code))
  return Buffer.concat(parts, size)
}

function check(condition) {
  if (!condition) throw new Error('Invalid party checkpoint.')
}

function restore(code, file) {
  const { schema, code: savedCode, snapshot, roster, savedAt, invite, market, reports, progressId } = JSON.parse(file)
  check(progressId === undefined || (typeof progressId === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(progressId)))
  check(
    (schema === SCHEMA || ([ROSTER_SCHEMA, PAGE_SCHEMA].includes(schema) && code === PUBLIC_CODE)) &&
      savedCode === code &&
      Array.isArray(roster) &&
      (roster.length > 0 || code === PUBLIC_CODE) &&
      roster.length <= (code === PUBLIC_CODE ? MAX_ACCOUNTS : MAX_HEROES),
  )
  let sources
  if (schema === PAGE_SCHEMA) sources = unpackRoster(roster, snapshot)
  else check(roster.every(entry => entry.stored === undefined))
  const world = loadWorld(snapshot, { party: true })
  check(world && !Object.keys(world.players).length)
  const accounts = new Map(),
    heroes = new Map()
  const names = new Set()
  const byOwner = new Map()
  for (const drop of world.drops) {
    if (!byOwner.has(drop.owner)) byOwner.set(drop.owner, [])
    byOwner.get(drop.owner).push(drop)
  }
  for (const { hash, hero, cycle, profile, slot, bench } of roster) {
    check(DIGEST.test(hash) && !accounts.has(hash) && PLAYER.test(hero.id) && !heroes.has(hero.id))
    check(cleanName(hero.name, 16) && Number.isSafeInteger(cycle) && cycle >= 0 && cycle <= world.cycle)
    if (!snapshot.world.expanse) migrateHero(hero, INTERIORS)
    const drops = byOwner.get(hero.id) || []
    const entry = { hero, cycle, drops, profile }
    if (code === PUBLIC_CODE) {
      check(validProfile(profile, hero.name) && !names.has(hero.name.toLowerCase()))
      if (slot !== undefined || bench !== undefined) {
        check(schema !== SCHEMA && Number.isSafeInteger(slot) && Array.isArray(bench))
        Object.assign(entry, { slot, bench })
      }
      check(validCharacters(entry, names, world.cycle))
      dormantDrops(drops, sources?.get(hero.id))
      for (const other of bench ?? []) dormantDrops(other.drops)
    } else check(slot === undefined && bench === undefined)
    accounts.set(hash, entry)
    heroes.set(hero.id, hero)
  }
  check(
    world.drops.every((d) => heroes.has(d.owner) && typeof d.id === 'string' && typeof d.name === 'string'),
  )
  if (code === PUBLIC_CODE) {
    world.publicRealm = true
    check(validMarket(market, accounts))
    check(validReports(reports, heroes))
    for (const { profile } of accounts.values()) {
      for (const ids of [profile.friends, profile.requests, profile.blocked])
        check(ids.every((id) => heroes.has(id)))
    }
  } else check(!world.publicRealm && market === undefined && reports === undefined)
  world.drops = []
  check(world.clans && Object.keys(world.clans).length <= (world.publicRealm ? 64 : MAX_CLANS))
  const claimed = new Set()
  for (const [id, clan] of Object.entries(world.clans)) {
    check(CLAN.test(id) && clan.id === id && cleanName(clan.name, 24) && COLOR.test(clan.color))
    check(Array.isArray(clan.members) && clan.members.length)
    for (const member of clan.members) {
      check(heroes.get(member)?.clan === id && !claimed.has(member))
      claimed.add(member)
    }
  }
  for (const hero of heroes.values()) check(!hero.clan || claimed.has(hero.id))
  check(invite === undefined || (typeof invite === 'string' && TOKEN.test(invite)))
  // Run the calendar exactly once on wake, even if the host was stopped for months.
  // Simulation of fighting and capture stays suspended until players return.
  if (Number.isSafeInteger(savedAt) && savedAt > 0) {
    const elapsed = Math.max(0, Date.now() - savedAt) / 1000
    advanceTime(world, elapsed)
    if (world.war?.phase === 'challenge') {
      world.war.remaining -= elapsed
      if (world.war.remaining <= 0) world.war = null
    }
  }
  return { code, world, accounts, invite, market, reports, progressId }
}

// The common case has no stale stage. Only remove it after an interrupted
// save, and still require an exclusive open before writing any private data.
function openStage(path) {
  try {
    return openSync(path, 'wx', 0o600)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    rmSync(path, { force: true })
    return openSync(path, 'wx', 0o600)
  }
}

// A host runs one writer per data directory. At most MAX_WORLDS files can
// be allocated, including archived parties. Full storage never evicts a save.
export function partyStore(
  dataDir = process.env.VELTHRAIN_DATA_DIR || process.env.DARK_DANCE_DATA_DIR || pathJoin(homedir(), '.dark-dance', 'worlds'),
) {
  const root = fileURLToPath(new URL('../../', import.meta.url))
  const directory = resolve(dataDir)
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const dir = realpathSync(directory)
  for (const part of ['dist', 'public']) {
    const web = pathJoin(root, part)
    if (dir === web || dir.startsWith(web + sep)) throw new Error('Store Velthrain data outside web assets.')
  }
  const codes = new Set()
  const abandoned = []
  for (const file of readdirSync(dir)) {
    const code = file.slice(0, 5)
    if (CODE.test(code) && file === code + SUFFIX) codes.add(code)
    const owner = file.split('.')[0]
    if (
      (owner === PUBLIC_CODE || CODE.test(owner)) &&
      file.startsWith(owner + SUFFIX) &&
      /^\.[0-9a-f]{16}\.pending$/.test(file.slice(owner.length + SUFFIX.length))
    ) abandoned.push(pathJoin(dir, file))
  }
  const destination = code => pathJoin(dir, code + SUFFIX)
  const committed = code => {
    if (code !== PUBLIC_CODE) codes.add(code)
  }
  const validate = room => check(CODE.test(room.code) || (room.code === PUBLIC_CODE && room.world.publicRealm))
  const writer = checkpointWriter(room => archive(room, true), destination, committed, abandoned)
  const pages = rosterPages()
  const gameplay = new Map()
  function capture(room, trace) {
    const json = archive(room, false, room.code === PUBLIC_CODE ? pages : undefined)
    const bytes = Buffer.byteLength(json)
    if (trace) {
      trace.bytes = bytes
      trace.captured = performance.now()
    }
    checkSaveSize(bytes, maxBytes(room.code))
    return json
  }

  // One extra stage at most across the entire store, including a losing
  // handle that has not closed yet. Never amplify a slow volume into a queue.
  let extraBusy = false
  async function commitProgress(room, trace) {
    validate(room)
    const { code } = room
    if (gameplay.has(code))
      throw Object.assign(Error('Gameplay checkpoint already pending.'), { code: 'CHECKPOINT_IN_FLIGHT' })
    writer.supersede(code)
    const file = destination(code)
    const generation = {}
    const current = () => gameplay.get(code) === generation
    gameplay.set(code, generation)
    let published = false
    try {
      if (code === PUBLIC_CODE && room.accounts.size < PAGE_THRESHOLD) pages.clear()
      const json = capture(room, trace)
      if (abandoned.length)
        await Promise.all(abandoned.splice(0).map(path => unlink(path).catch(() => {})))
      if (!current()) return false

      // Each copy owns a private file, but both must publish exactly the
      // same image. Never capture live heroes again after yielding.
      async function writeCopy(phase) {
        const stage = file + '.' + randomBytes(8).toString('hex') + '.pending'
        let owned = false
        try {
          const handle = await open(stage, 'wx', 0o600)
          owned = true
          try {
            if (!current()) return published
            await handle.writeFile(json)
            if (phase) phase.written = performance.now()
            if (!current()) return published
            await handle.sync()
            if (phase) phase.flushed = performance.now()
          } finally {
            await handle.close()
          }
          // No await from the ownership check through publication and
          // invalidation. The slower copy cannot even touch the .tmp file.
          if (!current()) return published
          const temp = file + '.tmp'
          renameSync(stage, temp)
          owned = false
          renameSync(temp, file)
          gameplay.delete(code)
          published = true
          committed(code)
          if (trace && phase !== trace) Object.assign(trace, phase)
          return true
        } finally {
          if (owned) await unlink(stage).catch(() => {})
        }
      }

      if (code !== PUBLIC_CODE || !(room.members?.size > 1) || extraBusy)
        return await writeCopy(trace)
      const firstPhase = trace && {}
      const primary = writeCopy(firstPhase)
      let timer
      try {
        const slow = new Promise(resolve => { timer = setTimeout(resolve, 75) })
        const result = await Promise.race([primary, slow])
        if (result !== undefined) return result
        if (!current() || extraBusy) return await primary
        extraBusy = true
        if (trace) trace.extraWrite = true
        const secondary = writeCopy(trace && {})
        const copies = [primary, secondary]
        Promise.allSettled(copies).then(() => { extraBusy = false })
        try {
          return await Promise.any(copies)
        } catch (failure) {
          throw failure.errors[0]
        }
      } finally {
        clearTimeout(timer)
        if (!published && trace) Object.assign(trace, firstPhase)
      }
    } catch (error) {
      if (!current()) return published
      if (code === PUBLIC_CODE) pages.clear()
      throw error
    } finally {
      if (current()) gameplay.delete(code)
    }
  }

  function publish(room, gameplayOnly, trace) {
    validate(room)
    gameplay.delete(room.code)
    writer.supersede(room.code)
    const file = destination(room.code)
    const temp = file + '.tmp'
    const shared = room.code === PUBLIC_CODE
    // Transactions can mutate a profile, seller or bench in place, or
    // present a staged copy. Invalidate before encoding and after rollback.
    if (shared && (!gameplayOnly || room.accounts.size < PAGE_THRESHOLD)) pages.clear()
    try {
      const json = capture(room, trace)
      // Separate the flush from the write without changing their order.
      // Never publish after a failed write, flush or close.
      const fd = openStage(temp)
      try {
        writeFileSync(fd, json)
        if (trace) trace.written = performance.now()
        fsyncSync(fd)
        if (trace) trace.flushed = performance.now()
      } finally {
        closeSync(fd)
      }
      renameSync(temp, file)
      committed(room.code)
    } catch (error) {
      if (shared) pages.clear()
      throw error
    }
  }
  return {
    directory: dir,
    commitProgress,
    // Reserving a routine checkpoint may coalesce with a waiting request.
    // The returned promise resolves true after publication and false if
    // superseded by a transaction. Failures reject so the host can retry.
    schedule(room, { gameplayOnly = false } = {}) {
      validate(room)
      if (gameplay.has(room.code)) return Promise.resolve(false)
      // The async writer always captures its own state and never populates
      // the synchronous cache. Only known movement saves may retain it.
      if (!gameplayOnly && room.code === PUBLIC_CODE) pages.clear()
      return writer.schedule(room)
    },
    realm() {
      const file = pathJoin(dir, PUBLIC_CODE + SUFFIX)
      try {
        check(statSync(file).size <= maxBytes(PUBLIC_CODE))
        return restore(PUBLIC_CODE, readFileSync(file, 'utf8'))
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
      const world = createWorld()
      world.publicRealm = true
      return { code: PUBLIC_CODE, world, accounts: new Map() }
    },
    create() {
      if (codes.size >= MAX_WORLDS) return null
      let code
      do {
        code = freshCode()
      } while (codes.has(code))
      return { code, world: createWorld(), accounts: new Map() }
    },
    read(code) {
      if (!CODE.test(code) || !codes.has(code)) return null
      const file = pathJoin(dir, code + SUFFIX)
      check(statSync(file).size <= maxBytes(code))
      return restore(code, readFileSync(file, 'utf8'))
    },
    save(room, trace) { publish(room, false, trace) },
    saveProgress(room, trace) { publish(room, true, trace) },
  }
}

export function enterParty(room, data, full) {
  const { world, accounts } = room
  const noSpace = { error: 'This party is full.', reason: 'full' }
  if (data.token != null) {
    const token = data.token
    const hash = typeof token === 'string' && TOKEN.test(token) && digest(token)
    const account = hash && accounts.get(hash)
    if (!account) return { error: 'This mage key is not valid for this party.', reason: 'invalidToken' }
    const { hero, drops, cycle } = account
    if (world.players[hero.id]) {
      return {
        error: 'This mage is already playing. Close the other tab or wait for it to disconnect.',
        reason: 'inUse',
      }
    }
    if (full) return noSpace
    const p =
      cycle === world.cycle
        ? resumeHero(world, hero.id, hero)
        : join(world, hero.id, hero.name, { ...hero, potions: Math.max(3, hero.potions) })
    if (!p) return { error: 'The saved mage could not be loaded.' }
    p.clan = hero.clan ?? null
    if (cycle === world.cycle) world.drops.push(...drops)
    return { token, id: p.id, hash }
  }
  if (full) return noSpace
  if (accounts.size >= MAX_HEROES) return { error: 'This world has reached its limit of saved mages.' }
  const name = cleanName(data.name ?? 'Mage', 16)
  if (!name) return { error: 'Use a mage name of 1–16 letters or numbers.' }
  if (!acceptableContent(name)) return { error: 'Choose a different mage name.' }
  const token = randomBytes(32).toString('base64url')
  const id = 'p' + randomBytes(8).toString('hex')
  // An invitation admits a new level-one mage, never client-supplied progress.
  const hero = join(world, id, name, mageLook(data))
  hero.clan = null
  const hash = digest(token)
  accounts.set(hash, { hero, drops: [], cycle: world.cycle })
  return { id, token, hash, fresh: true }
}

export function depart(room, id, hash) {
  const { world, accounts } = room
  const hero = world.players[id]
  if (!hero) return
  const drops = world.drops.filter((d) => d.owner === id)
  if (world.publicRealm) dormantDrops(drops)
  Object.assign(accounts.get(hash), { hero, drops, cycle: world.cycle })
  leave(world, id)
  hero.leap = null
}

// Use copy-on-write membership lists and crowns. A failed checkpoint can
// return the exact old tables while keeping the live actor and duel identity.
export function commitClan(room, id, data, checkpoint) {
  const { world } = room
  const hero = world.players[id]
  const { clan } = hero
  const { clans, crowns } = world
  const message = changeClan(world, hero, data)
  if (hero.clan === clan) return message
  try {
    if (checkpoint(room)) return message
  } catch {
    // The host normally catches I/O errors and returns false.
  }
  hero.clan = clan
  Object.assign(world, { clans, crowns })
  return 'Could not save your clan change. Try again.'
}

export function changeClan(world, hero, data) {
  if (clanLocked(world, hero, data)) return 'Wait for the current war to end before changing sides.'
  const clans = world.clans
  if (data.action === 'leave') {
    const clan = clans[hero.clan]
    if (!clan) return 'You are not in a clan.'
    const members = clan.members.filter((id) => id !== hero.id)
    world.clans = { ...clans }
    hero.clan = null
    if (members.length) world.clans[clan.id] = { ...clan, members }
    else {
      world.crowns = world.crowns.map((c) => (c?.clan === clan.id ? null : c))
      delete world.clans[clan.id]
    }
    return 'Left ' + clan.name + '.'
  }
  if (hero.clan) return 'Leave your current clan first.'
  let clan
  if (data.action === 'create') {
    if (Object.keys(clans).length >= (world.publicRealm ? 64 : MAX_CLANS))
      return world.publicRealm
        ? 'The realm has reached its clan limit.'
        : 'This world already has eight clans.'
    const name = cleanName(data.name, 24)
    if (name.length < 2) return 'Use a clan name of 2–24 letters or numbers.'
    if (!acceptableContent(name)) return 'Choose a different clan name.'
    if (Object.values(clans).some((c) => c.name.toLowerCase() === name.toLowerCase()))
      return 'That clan name is taken.'
    if (typeof data.color !== 'string' || !COLOR.test(data.color)) return 'Choose a banner color.'
    const id = 'c' + randomBytes(6).toString('hex')
    clan = { id, name, color: data.color, members: [] }
  } else if (data.action === 'join') {
    if (typeof data.id !== 'string' || !CLAN.test(data.id) || !Object.hasOwn(clans, data.id))
      return 'Clan not found.'
    clan = clans[data.id]
  } else return 'Unknown clan action.'
  world.clans = { ...clans, [clan.id]: { ...clan, members: [...clan.members, hero.id] } }
  hero.clan = clan.id
  return 'Joined ' + clan.name + '.'
}
