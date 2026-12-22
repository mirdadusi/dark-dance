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
  const full = new Map(),
    updates = new Map()
  function frame(cache, region, base) {
    // Rooms are stable records from the geographic catalog. Cache each
    // scoped projection once per broadcast, including its initial reset.
    if (!cache.has(region)) {
      const field = region && JSON.stringify(regionState(source, region))
      cache.set(region, field ? append(base, region.key, field) : base)
    }
    return cache.get(region)
  }
  let reset
  return (peer, region) => {
    const key = region?.key
    const old = peer.regionKey
    peer.regionKey = key
    if (!peer.rows) return frame(full, region, (reset ??= JSON.stringify(shared)))
    const json = frame(updates, region, delta)
    return old && key !== old ? append(json, old, 'null') : json
  }
}
function append(json, key, encoded) {
  return json.slice(0, -1) + (json.length > 2 ? ',' : '') + JSON.stringify(key) + ':' + encoded + '}'
}
