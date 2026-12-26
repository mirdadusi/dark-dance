// The authoritative simulation has one population. Replication only builds
// nearby scenes, and never puts a private hero into a shared row cache.
import { personal } from '../net/hero-snapshot.js'
import { sceneDelta } from '../net/scene-delta.js'
import { inRift, rifts } from '../expeditions/rifts/rifts.js'
import { beginBroadcast } from '../net/continuity.js'
import { sceneZone, siegePriority, worldZones } from './world-zones.js'
import { publicScope, regionFrames, regionState } from './region-stream.js'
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
// These sounds and impacts belong to the room even if their initiator
// is outside the visible player limit.
const spatialEvents = new Set(['shatter', 'organ', 'toll'])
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
export const visibleEffect = (e, near) => globalEvents.has(e.type) || !Number.isFinite(e.x) || near(e)

// A caster may change rooms while a bolt is flying or two ticks are being
// combined for delivery. Detached effects still belong to their original room.
const withOwner = (e, owner) =>
  owner && (!Number.isFinite(e.x) || sceneZone(e.x) === sceneZone(owner.x))
const nearbyLimit = 12
const tile = 6
const stride = 4096
const group = (p) => Math.floor(p.x / tile) * stride + Math.floor(p.z / tile)
const distance = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
const localRange = 48 ** 2
// A cell key is linear in its grid coordinates. Precompute the offsets in
// X then Z order so equal scores retain the same order across all cells.
const rings = Array.from({ length: 1 + Math.ceil(Math.sqrt(localRange) / tile) }, (_, radius) => {
  const offsets = []
  for (let x = -radius; x <= radius; x++)
    for (let z = -radius; z <= radius; z++)
      if (Math.max(Math.abs(x), Math.abs(z)) === radius) offsets.push(x * stride + z)
  return offsets
})

function nearbyMages(byCell, key, center, kept) {
  const list = [], scores = []
  for (const ring of rings) {
    for (const offset of ring) {
      const bucket = byCell.get(key + offset)
      if (!bucket) continue
      for (const r of bucket) {
        const d = distance(r, center)
        if (d > localRange) continue
        // A previous neighbour gets a small preference inside the range.
        // Score once, then insert after ties without growing past the cap.
        const score = d - (kept?.has(r.id) ? 9 : 0)
        let i = list.length
        if (i === nearbyLimit) {
          if (score >= scores[i - 1]) continue
          i--
        }
        while (i > 0 && score < scores[i - 1]) {
          scores[i] = scores[i - 1]
          list[i] = list[i - 1]
          i--
        }
        scores[i] = score
        list[i] = r
      }
    }
    // A later bucket in the same ring can still displace the last row.
    if (list.length === nearbyLimit) break
  }
  return list
}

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
    ...(p.leap != null ? { leap: p.leap } : {}),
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
    ...(p.gust ? { gust: p.gust } : {}),
    ...(p.dwarf ? { dwarf: true } : {}),
    ...(p.starMantle ? { starMantle: true } : {}),
    ...(p.sunMantle ? { sunMantle: true } : {}),
    ...(p.darkElf ? { darkElf: true } : {}),
    forged: { weapon: { [weapon]: forged.weapon[weapon] }, armor: { [armor]: forged.armor[armor] } },
  }
}

// The journal remains global while visible actors are local. Compute this
// once per broadcast, then let the existing delta cache send only changes.
export function worldNews(enemies) {
  const hunts = []
  let raiders = 0
  for (const e of enemies) {
    if (e.hp <= 0) continue
    if (e.hunt != null) hunts.push(e.hunt)
    if (e.raid) raiders++
  }
  return { hunts, raiders }
}

export function publicEnemy({ home, patrol, post, cd, attacks, mirrorTrace, ...visible }) {
  // The HUD uses the coastal clock. Only resend the rig when its veil changes.
  if (visible.vessa) visible.unveiled = Number(visible.unveiled > 0)
  // Render the visible trail in the Grove without exposing its target identity.
  if (mirrorTrace) visible.mirrorTrace = { trail: mirrorTrace.trail }
  return visible
}

// Reflection waypoints and duel metadata are only needed by the authoritative integrator.
// The same public positions and velocities drive both compact and full clients.
export function publicBolt(b) {
  if (!b.reflections && b.duel == null) return b
  const { reflections, duel, parryable, ...visible } = b
  return visible
}

// Replicas are materialized only for rows that somebody can see. Do not
// copy or serialize all 1,000 private mages in a densely packed village.
// Only sanitized rows may enter the encoder, even for legacy receivers.
function encode(next, previous, row, shot = false) {
  const { id } = row
  return {
    id,
    row,
    shot,
    full: null,
    ready: false,
    prepare() {
      if (this.ready) return
      this.ready = true
      const { x, z, yaw, life, hp, combat, hurt, safe, rescue, frozen, respawn, windup, tx, tz, aggro } = row
      const old = previous?.get(id)
      const tuple = [id, round(x), round(z), round(shot ? life : yaw)]
      if (!shot) {
        tuple.push(round(hp), round(hurt || 0), round(frozen || 0))
        if (row.kind) tuple.push(round(windup), round(tx), round(tz), aggro)
        else {
          tuple.push(Number(combat > 0), Number(safe > 0), round(rescue || 0), round(respawn || 0))
          // Append a flight clock only while airborne. Existing readers ignore the tail.
          if (row.gust) tuple.push(round(row.gust))
        }
      }
      const motion = JSON.stringify(tuple)
      const shape = staticFields(row, shot)
      next.set(id, { shape, motion })
      this.replace = old?.shape !== shape
      this.delta = old?.motion === motion ? null : motion
    },
  }
}

function staticFields(row, shot) {
  if (!row.kind) {
    const { name, level, maxHp, weapon, armor, clan, school, appearance, echo, forged } = row
    return JSON.stringify([
      row.leap,
      name,
      level,
      maxHp,
      weapon,
      armor,
      clan,
      school,
      appearance,
      echo,
      forged.weapon[weapon],
      forged.armor[armor],
      row.sunMantle,
      row.darkElf,
      row.dwarf,
      row.starMantle,
    ])
  }
  if (shot) {
    const { id, x, z, life, ...fixed } = row
    return JSON.stringify(fixed)
  }
  const { id, x, z, yaw, hp, hurt, frozen, windup, tx, tz, aggro, ...fixed } = row
  return JSON.stringify(fixed)
}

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
  const { players, enemies, bolts, drops, lootSeed, ...base } = room.world
  const world = publicScope(base)
  const heroes = Object.values(players)
  const crowded = heroes.length > 64
  world.online = heroes.length
  world.worldNews = worldNews(enemies)
  world.clanRoster = Object.create(null)
  for (const { id, name, level, clan } of heroes) if (clan) world.clanRoster[id] = { id, name, level, clan }
  world.riftCounts = rifts.map((_, i) => heroes.reduce((n, p) => n + Number(inRift(p, i, world.rifts[i])), 0))
  const globals = globalState(room, world)
  const scopedFrame = regionFrames(room.world, world, globals)
  const next = new Map(),
    prior = room.spatialRows
  const continuous = beginBroadcast(room)
  const zones = worldZones(heroes, enemies, crowded && group)
  const lastVisible = room.visibleCells
  room.visibleCells = new Map()
  // The host sends synchronously before the next step. Keep source actors
  // inside the index and project each requested public row just once.
  const projected = new Map()
  function publicRow(actor, project) {
    let row = projected.get(actor)
    if (!row) {
      row = encode(next, prior, project(actor))
      projected.set(actor, row)
    }
    return row
  }
  const mageRow = p => publicRow(p, publicMage)
  const shots = new Map(),
    dangers = []
  for (const b of bolts) {
    const row = encode(next, prior, publicBolt(b), true)
    if (b.hostile || !withOwner(b, players[b.owner])) dangers.push(row)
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
    else if (!spatialEvents.has(e.type) && !globalEvents.has(e.type) && withOwner(e, players[e.id]))
      append(actions, e.id, e)
    else {
      effects.push(e)
      // The level-up flash stays on the road. Its owner also needs the
      // unlock notice if they crossed a door during this broadcast batch.
      if (e.type === 'level' && players[e.id]) append(personalEvents, e.id, e)
    }
  }
  function nearby(hero, zone) {
    const k = crowded ? group(hero) : 0
    if (zone.views.has(k)) return zone.views.get(k)
    const center = {
      x: (Math.floor(hero.x / tile) + 0.5) * tile,
      z: (Math.floor(hero.z / tile) + 0.5) * tile,
    }
    const inRange = (p) => !crowded || distance(p, center) <= localRange
    const near = (p) => sceneZone(p.x) === zone.key && inRange(p)
    let list
    if (crowded) {
      list = nearbyMages(zone.cells, k, center, lastVisible?.get(k)).map(mageRow)
      room.visibleCells.set(k, new Set(list.map(r => r.id)))
    } else list = Array.from(zone.mages.values(), mageRow)
    const visibleFoes = []
    for (const e of zone.foes) {
      // Keep every guardian on an interior map, including the far seals.
      if (zone.key || inRange(e) || e.kind === 'warden' || e.site >= 0)
        visibleFoes.push(publicRow(e, publicEnemy))
    }
    const scene = {
      list,
      region: zone.region,
      foes: visibleFoes,
      dangers: dangers.filter(s => near(s.row)),
      effects: effects.filter(e => visibleEffect(e, near)),
    }
    scene.delta = sceneDelta(scene, shots, actions)
    zone.views.set(k, scene)
    return scene
  }
  return (peer, legacy = false) => {
    const hero = players[peer.id]
    const zone = zones.get(sceneZone(hero.x))
    const scene = nearby(hero, zone)
    let extra
    const include = (id) => {
      if (id === peer.id && !legacy) return
      const actor = zone.mages.get(id)
      const row = actor && mageRow(actor)
      if (row && !scene.list.includes(row) && !extra?.includes(row)) (extra ??= []).push(row)
    }
    if (crowded) {
      // Outside the shared twelve only the owner's shots and effects need
      // its ID. Full legacy envelopes still require a sanitized public row.
      if (legacy) include(peer.id)
      else if ((shots.has(peer.id) || actions.has(peer.id)) && !scene.list.includes(projected.get(hero)))
        extra = [{ id: peer.id }]
      if (hero.duel) include(hero.duel.peer)
      include(tradePartner(room, peer.id))
      // The relay light is attached to its carrier, even in a dense party.
      if (scene.region?.key === 'norrveil' && scene.region.zone === 2) {
        const carrier = room.world.norrveil.lantern.carrier
        if (carrier) include(carrier)
      }
      for (const id of room.byId.get(peer.id).profile.friends)
        if (players[id] && distance(hero, players[id]) <= localRange) include(id)
      siegePriority(world.war, peer.id, include)
    }
    // A previous-generation tab may already be playing when the crowd
    // grows. Still bound its view, with the older full-frame envelope.
    if (legacy) {
      const selected = extra ? scene.list.concat(extra) : scene.list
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
          ...(scene.region ? { [scene.region.key]: regionState(room.world, scene.region) } : {}),
          players: nearbyPlayers,
          enemies: scene.foes.map((e) => e.row),
          bolts: nearbyBolts,
          drops: [],
        },
      })
    }
    if (!continuous(peer)) peer.rows = null
    if (!peer.rows) peer.cold = null
    const globalsJSON = scopedFrame(peer, scene.region)
    const drops = ownDrops.get(peer.id)
    const loot = drops ? JSON.stringify(drops) : '[]'
    const reuse = peer.packed && peer.rows && peer.lastLoot === loot
    if (peer.packed) peer.lastLoot = loot
    return (
      '{"type":"state","hero":' +
      JSON.stringify(personal(hero, peer)) +
      (peer.packed ? ',"packed":1' : '') +
      (reuse ? '' : ',"drops":' + loot) +
      scene.delta(peer, extra, personalEvents.get(peer.id), globalsJSON)
    )
  }
}
