import { regionKeys } from '../expeditions/regions.js'
import { emptyFight } from '../expeditions/timed-ward.js'

// Simultaneous handoffs in the Far Shores. Never expose a participant ID, station
// token or deadline in another room. Preserve the two-slot UI schema.
const sleeping = Object.freeze(emptyFight())
const slots = {
  selka: ['mill', 'vault'],
  dhoram: ['choir', 'crucible'],
  lethra: ['parallax', 'crown'],
  mireth: ['grove', 'nursery'],
  avara: ['gaol', 'basilica'],
  othrys: ['forge', 'axis'],
}
export function regionState(world, region) {
  const state = world[region.key]
  const rooms = slots[region.key]
  if (!state || !rooms) return state
  const [first, second] = rooms
  return {
    [first]: region.zone === 1 ? state[first] : sleeping,
    [second]: region.zone === 2 ? state[second] : sleeping,
  }
}

// Only the current continent's encounter clocks belong in a public frame.
// A reset replaces the previous world, a delta must clear the old clock.
export function publicScope(world, region) {
  const view = { ...world }
  for (const key of regionKeys) if (key !== region?.key) delete view[key]
  if (region) view[region.key] = regionState(world, region)
  return view
}

export function regionFrames(source, shared, delta) {
  const rooms = new Map()
  let reset
  return (peer, region) => {
    const old = peer.region
    const full = !peer.rows
    const base = full ? (reset ??= JSON.stringify(shared)) : delta
    if (!region) {
      if (!old) return base
      peer.region = peer.regionJSON = null
      return full ? base : append(base, old.key, 'null')
    }

    // The catalog record identifies a room, including sibling zones with
    // identical clocks. Compare only the immutable, scoped wire value.
    let room = rooms.get(region)
    if (!room) {
      room = { field: JSON.stringify(regionState(source, region)) ?? 'null' }
      rooms.set(region, room)
    }
    if (!full && old === region && peer.regionJSON === room.field) return base
    peer.region = region
    peer.regionJSON = room.field
    if (full) return (room.full ??= append(base, region.key, room.field))
    const json = (room.update ??= append(base, region.key, room.field))
    return old && old.key !== region.key ? append(json, old.key, 'null') : json
  }
}
function append(json, key, encoded) {
  return json.slice(0, -1) + (json.length > 2 ? ',' : '') + JSON.stringify(key) + ':' + encoded + '}'
}
