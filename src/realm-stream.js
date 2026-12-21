// The authoritative simulation has one population. Replication only builds
// nearby scenes, and never puts a private hero into a shared row cache.
import { inRift, rifts } from './rifts.js'
import { floorAt } from './abyss-plan.js'
import { tradePartner } from './trade.js'

export const privateEvent = new Set([
  'notice',
  'purchase',
  'upgrade',
  'gold',
  'xp',
  'loot',
  'quest',
  'wing',
  'riftReward',
  'dungeon',
])
const globalEvents = new Set([
  'seal',
  'spire',
  'war',
  'win',
  'restart',
  'reborn',
  'hunt',
  'hunted',
  'claim',
  'vigil',
])
const nearbyLimit = 12
const tile = 6
const group = (p) => Math.floor(p.x / tile) * 4096 + Math.floor(p.z / tile)
const distance = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
const localRange = 48 ** 2
const round = (n) => Math.round(n * 1000) / 1000
const append = (map, key, value) => {
  let list = map.get(key)
  if (!list) map.set(key, (list = []))
  list.push(value)
}

export function publicMage(p) {
  const {
    id,
    name,
    x,
    z,
    yaw,
    level,
    hp,
    maxHp,
    combat,
    weapon,
    armor,
    hurt,
    safe,
    clan,
    rescue,
    frozen,
    respawn,
    school,
    appearance,
    echo,
    forged,
  } = p
  return {
    id,
    name,
    x,
    z,
    yaw,
    level,
    hp,
    maxHp,
    combat,
    weapon,
    armor,
    hurt,
    safe,
    clan,
    rescue,
    frozen,
    respawn,
    school,
    appearance,
    echo,
    forged: { weapon: { [weapon]: forged.weapon[weapon] }, armor: { [armor]: forged.armor[armor] } },
  }
}

export const publicEnemy = ({ home, patrol, post, cd, attacks, ...visible }) => visible

// The cold half changes on loot, level, gear or quest updates. Moving and
// casting don't have to resend the whole spellbook, inventory, and quest log.
function personal(p, peer) {
  const {
    x,
    z,
    yaw,
    hp,
    mp,
    combat,
    hurt,
    safe,
    rescue,
    cd,
    potionCd,
    signatureCd,
    weaveUntil,
    frozen,
    respawn,
    echo,
    ...rest
  } = p
  const json = JSON.stringify(rest)
  const update = peer.cold === json
  peer.cold = json
  return update
    ? {
        x,
        z,
        yaw,
        hp,
        mp,
        combat,
        hurt,
        safe,
        rescue,
        cd,
        potionCd,
        signatureCd,
        weaveUntil,
        frozen,
        respawn,
        echo,
      }
    : p
}

// A row is encoded once per broadcast. Motion alone uses a small tuple,
// otherwise a full replacement also clears properties that disappeared.
function encode(next, previous, row, shot = false) {
  const {
    id,
    x,
    z,
    yaw,
    life,
    hp,
    combat,
    hurt,
    safe,
    rescue,
    frozen,
    respawn,
    windup,
    tx,
    tz,
    aggro,
    ...rest
  } = row
  const old = previous?.get(id)
  const shape = JSON.stringify(rest)
  const tuple = [id, round(x), round(z), round(shot ? life : yaw)]
  if (!shot) {
    tuple.push(round(hp), round(hurt || 0), round(frozen || 0))
    if (row.kind) tuple.push(round(windup), round(tx), round(tz), aggro)
    else tuple.push(Number(combat > 0), Number(safe > 0), round(rescue || 0), round(respawn || 0))
  }
  const motion = JSON.stringify(tuple)
  next.set(id, { shape, motion })
  const full = old?.shape === shape ? null : JSON.stringify(row)
  return { id, row, full, delta: full ?? (old.motion === motion ? null : motion) }
}
const rowJSON = (r) => (r.full ??= JSON.stringify(r.row))

function globalState(room, globals) {
  const next = new Map(),
    changed = {}
  for (const [key, value] of Object.entries(globals)) {
    const packed = JSON.stringify(value)
    next.set(key, packed)
    if (room.globalRows?.get(key) !== packed) changed[key] = value
  }
  room.globalRows = next
  return JSON.stringify(changed)
}

// All views in the same six-metre square share the same ordered set of
// nearby actors. Friends, the current trade partner and siege opponents
// take priority even in a crowd at a waystone.
export function realmBroadcast(room, events) {
  const { players, enemies, bolts, drops, lootSeed, ...world } = room.world
  const heroes = Object.values(players)
  const crowded = heroes.length > 64
  world.online = heroes.length
  world.clanRoster = Object.create(null)
  for (const { id, name, level, clan } of heroes) if (clan) world.clanRoster[id] = { id, name, level, clan }
  world.riftCounts = rifts.map((_, i) => heroes.reduce((n, p) => n + Number(inRift(p, i)), 0))
  const globals = globalState(room, world)
  const next = new Map(),
    prior = room.spatialRows
  const mages = new Map()
  const byCell = new Map(),
    views = new Map()
  for (const p of heroes) {
    const row = encode(next, prior, publicMage(p))
    mages.set(p.id, row)
    append(byCell, group(p), row)
  }
  const foes = enemies.map((e) => encode(next, prior, publicEnemy(e)))
  const shots = new Map(),
    dangers = []
  for (const b of bolts) {
    const row = encode(next, prior, b, true)
    if (b.hostile) dangers.push(row)
    else append(shots, b.owner, row)
  }
  room.spatialRows = next
  const ownDrops = new Map(),
    personalEvents = new Map(),
    actions = new Map(),
    effects = []
  for (const d of drops) append(ownDrops, d.owner, d)
  for (const e of events) {
    if (privateEvent.has(e.type)) append(personalEvents, e.id, e)
    else if (e.type !== 'shatter' && !globalEvents.has(e.type) && players[e.id]) append(actions, e.id, e)
    else effects.push(e)
  }
  function nearby(hero) {
    const k = crowded ? group(hero) : 0
    if (views.has(k)) return views.get(k)
    const a = Math.floor(hero.x / tile),
      b = Math.floor(hero.z / tile)
    const center = { x: (a + 0.5) * tile, z: (b + 0.5) * tile }
    const near = (p) => !crowded || distance(p, center) <= localRange
    const list = []
    if (crowded) {
      // Visit inner rings first. Thick spawn crowds stay bounded without
      // sorting the whole population once for each connected player.
      for (let radius = 0; radius <= 8 && list.length < nearbyLimit; radius++) {
        for (let x = -radius; x <= radius; x++)
          for (let z = -radius; z <= radius; z++) {
            if (Math.max(Math.abs(x), Math.abs(z)) !== radius) continue
            const bucket = byCell.get((a + x) * 4096 + b + z)
            if (bucket) for (const r of bucket) if (near(r.row)) list.push(r)
          }
      }
      list.sort((x, y) => distance(x.row, center) - distance(y.row, center))
      list.length = Math.min(nearbyLimit, list.length)
    } else list.push(...mages.values())
    const floor = floorAt(hero.x)
    const scene = {
      list,
      foes: foes.filter(
        ({ row: e }) => near(e) || e.kind === 'warden' || e.site >= 0 || (floor && floor.i === e.abyss),
      ),
      dangers: dangers.filter((s) => near(s.row)),
      effects: effects.filter((e) => globalEvents.has(e.type) || !Number.isFinite(e.x) || near(e)),
    }
    views.set(k, scene)
    return scene
  }
  return (peer, legacy = false) => {
    const hero = players[peer.id]
    const scene = nearby(hero)
    const selected = new Set(scene.list)
    selected.add(mages.get(peer.id))
    if (crowded) {
      const include = (id) => {
        if (mages.has(id)) selected.add(mages.get(id))
      }
      include(tradePartner(room, peer.id))
      for (const id of room.byId.get(peer.id).profile.friends)
        if (players[id] && distance(hero, players[id]) <= localRange) include(id)
      if (world.war?.roster?.includes(peer.id)) for (const id of world.war.roster) include(id)
    }
    // A previous-generation tab may already be playing when the crowd
    // grows. Still bound its view, with the older full-frame envelope.
    if (legacy) {
      const nearbyPlayers = Object.create(null)
      const nearbyBolts = scene.dangers.map((b) => b.row)
      const localEvents = scene.effects.slice()
      for (const { id, row } of selected) {
        nearbyPlayers[id] = row
        for (const shot of shots.get(id) ?? []) nearbyBolts.push(shot.row)
        if (actions.has(id)) localEvents.push(...actions.get(id))
      }
      if (personalEvents.has(peer.id)) localEvents.push(...personalEvents.get(peer.id))
      return JSON.stringify({
        type: 'state',
        hero,
        drops: ownDrops.get(peer.id) ?? [],
        events: localEvents,
        world: {
          ...world,
          players: nearbyPlayers,
          enemies: scene.foes.map((e) => e.row),
          bolts: nearbyBolts,
          drops: [],
        },
      })
    }
    const before = peer.rows
    const rows = new Set()
    const friends = [],
      monsters = [],
      missiles = []
    const visibleEvents = scene.effects.slice()
    const insert = (entry, dest) => {
      const id = entry.id
      rows.add(id)
      const change = before?.has(id) ? entry.delta : rowJSON(entry)
      if (change) dest.push(change)
    }
    for (const entry of selected) {
      if (entry.id !== peer.id) insert(entry, friends)
      const ownerShots = shots.get(entry.id)
      if (ownerShots) for (const b of ownerShots) insert(b, missiles)
      const ownerEvents = actions.get(entry.id)
      if (ownerEvents) visibleEvents.push(...ownerEvents)
    }
    for (const e of scene.foes) insert(e, monsters)
    for (const b of scene.dangers) insert(b, missiles)
    if (personalEvents.has(peer.id)) visibleEvents.push(...personalEvents.get(peer.id))
    const gone = []
    if (before) for (const id of before) if (!rows.has(id)) gone.push(id)
    peer.rows = rows
    if (!before) peer.cold = null
    const msg = JSON.stringify({
      type: 'state',
      events: visibleEvents,
      drops: ownDrops.get(peer.id) || [],
      hero: personal(hero, peer),
      patch: {
        v: 2,
        reset: !before,
        gone,
      },
    })
    return (
      msg.slice(0, -2) +
      ',"world":' +
      (before ? globals : JSON.stringify(world)) +
      ',"players":[' +
      friends.join(',') +
      '],"enemies":[' +
      monsters.join(',') +
      '],"bolts":[' +
      missiles.join(',') +
      ']}}'
    )
  }
}
