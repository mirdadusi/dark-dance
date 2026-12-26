import { partyFrames, partyView } from './hero-snapshot.js'
import { beginBroadcast } from './continuity.js'

// Invitation parties share the entire map and party roster. Unlike a public
// cell they must keep distant objects, all drops and exact simulation values.
// Compare wire values, never references to objects mutated by the simulation.
function fields(row, prior, next) {
  const set = Object.create(null)
  const remove = []
  for (const [key, value] of Object.entries(row)) {
    const json = JSON.stringify(value)
    if (json === undefined) continue
    next.set(key, json)
    // Always replace a duellist's public clock before attaching the private
    // one. This also clears expired owner-only fields on an otherwise idle tick.
    if (prior?.get(key) !== json || (key === 'duel' && value)) set[key] = value
  }
  if (prior) for (const key of prior.keys()) if (!next.has(key)) remove.push(key)
  return { set, remove }
}

function delta(view, prior) {
  const { players, enemies, ...world } = view
  const next = { players: new Map(), enemies: [], world: new Map() }
  const patch = {
    v: 3,
    world: fields(world, prior?.world, next.world),
    players: Object.create(null),
    enemies: [],
    count: enemies.length,
  }
  for (const [id, player] of Object.entries(players)) {
    const record = new Map()
    patch.players[id] = fields(player, prior?.players.get(id), record)
    next.players.set(id, record)
  }
  // Index replacements preserve exact simulation order even on mass despawn.
  for (let i = 0; i < enemies.length; i++) {
    const json = JSON.stringify(enemies[i])
    next.enemies.push(json)
    if (prior?.enemies[i] !== json) patch.enemies.push([i, enemies[i]])
  }
  return { next, patch }
}

export function partyBroadcast(room, events) {
  const continuous = beginBroadcast(room)
  const { world } = room
  if (![...room.members].some(p => p.partyStream === 3)) {
    room.partyRows = null
    const full = partyFrames(world, events)
    return peer => full(peer.id)
  }
  const view = partyView(world)
  const { next, patch } = delta(view, room.partyRows)
  const packet = room.partyRows && JSON.stringify({ type: 'state', events, patch })
  room.partyRows = next
  let full
  return peer => {
    if (peer.partyStream !== 3 || !continuous(peer) || !peer.synced || !packet) {
      peer.synced = peer.partyStream === 3
      return (full ??= partyFrames(world, events))(peer.id)
    }
    if (world.players[peer.id] === view.players[peer.id]) return packet
    const duel = JSON.stringify(world.players[peer.id].duel)
    return packet.slice(0, -1) + ',"ownDuel":' + duel + '}'
  }
}
