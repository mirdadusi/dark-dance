import { regionKeys } from './regions.js'

// Only the current continent's encounter clocks belong in a public frame.
// A reset replaces the previous world, a delta must clear the old clock.
export function publicScope(world, region) {
  const view = { ...world }
  for (const key of regionKeys) if (key !== region?.key) delete view[key]
  return view
}

export function regionFrames(source, shared, delta) {
  const full = new Map(),
    updates = new Map()
  function frame(cache, key, base) {
    if (!cache.has(key)) {
      const field = key && JSON.stringify(source[key])
      cache.set(key, field ? append(base, key, field) : base)
    }
    return cache.get(key)
  }
  let reset
  return (peer, region) => {
    const key = region?.key
    const old = peer.regionKey
    peer.regionKey = key
    if (!peer.rows) return frame(full, key, (reset ??= JSON.stringify(shared)))
    const json = frame(updates, key, delta)
    return old && key !== old ? append(json, old, 'null') : json
  }
}
function append(json, key, encoded) {
  return json.slice(0, -1) + (json.length > 2 ? ',' : '') + JSON.stringify(key) + ':' + encoded + '}'
}
