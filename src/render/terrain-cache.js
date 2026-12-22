// Floor tiles are 24 m square. Precompute past the visible radius so crossing
// a tile boundary is only a visibility change. The queue lives in world space,
// independent of yaw, and drops abandoned jobs after fast travel.
export function terrainCache(makeTile, dispose, waystones = []) {
  // Town arrivals can be instantaneous. Spend spare slots only after
  // covering the full local view, under the same hard ceiling of 42.
  const popular = []
  for (const { x, z } of waystones) {
    for (let i = Math.floor((x - 23) / 24); i <= Math.floor((x + 23) / 24); i++) {
      for (let j = Math.floor((z - 23) / 24); j <= Math.floor((z + 23) / 24); j++) {
        const d = Math.hypot(
          Math.max(0, Math.abs(24 * i + 12 - x) - 12),
          Math.max(0, Math.abs(24 * j + 12 - z) - 12),
        )
        if (d < 23) popular.push({ key: i + ',' + j, i, j, distance: Infinity, priority: d })
      }
    }
  }
  popular.sort((a, b) => a.priority - b.priority)
  const tiles = new Map()
  let queue = []
  let previousX = Infinity
  let previousZ = Infinity
  let work

  function plan(x, z) {
    previousX = x
    previousZ = z
    const desired = new Map()
    const reach = 56
    for (let i = Math.floor((x - reach) / 24); i <= Math.floor((x + reach) / 24); i++) {
      for (let j = Math.floor((z - reach) / 24); j <= Math.floor((z + reach) / 24); j++) {
        const dx = Math.max(0, Math.abs(x - (24 * i + 12)) - 12)
        const dz = Math.max(0, Math.abs(z - (24 * j + 12)) - 12)
        const distance = Math.hypot(dx, dz)
        if (distance > reach) continue
        const key = i + ',' + j
        desired.set(key, { key, i, j, distance })
      }
    }
    queue = []
    for (const ticket of desired.values()) {
      const tile = tiles.get(ticket.key)
      if (!tile) queue.push(ticket)
      else {
        tile.visible = ticket.distance < 46
        // Oldest unused tiles leave first, even after turning back on a trail.
        tiles.delete(ticket.key)
        tiles.set(ticket.key, tile)
      }
    }
    queue.sort((a, b) => a.distance - b.distance)
    const unused = []
    for (const [key, tile] of tiles) {
      if (desired.has(key)) continue
      tile.visible = false
      unused.push(key)
    }
    // Reserve room for the incoming tiles. Release both banks and river
    // geometry together. Never evict a tile in the current catchment.
    for (const key of unused) {
      if (tiles.size + queue.length <= 42) break
      dispose(tiles.get(key))
      tiles.delete(key)
    }
    for (const ticket of popular) {
      if (tiles.size + queue.length >= 42) break
      if (desired.has(ticket.key) || tiles.has(ticket.key)) continue
      desired.set(ticket.key, ticket)
      queue.push(ticket)
    }
    if (work && !desired.has(work.key)) work = undefined
  }

  function movePatch(x, z, staging = false) {
    if (Math.abs(x - previousX) > 2 || Math.abs(z - previousZ) > 2) plan(x, z)
    while (queue.length) {
      // Always cover what's underfoot after a teleport. Otherwise spend at
      // most one tile per frame, or a third of a tile for distant preloads.
      const close = queue[0].distance < 23
      const index = work && !close ? queue.findIndex((q) => q.key === work.key) : 0
      const next = queue[index]
      if (work?.key !== next.key) work = { key: next.key, iterator: makeTile(next.i, next.j) }
      let part = work.iterator.next()
      if (!staging && next.distance < 38) while (!part.done) part = work.iterator.next()
      if (!part.done) break
      part.value.visible = next.distance < 46
      tiles.set(next.key, part.value)
      queue.splice(index, 1)
      work = undefined
      if (staging || !close) break
    }
  }
  movePatch.prepare = function* (x, z) {
    if (previousX !== Infinity) return
    plan(x, z)
    while (previousX === x && previousZ === z && queue[0]?.distance < 23) {
      movePatch(x, z, true)
      yield
    }
  }
  return movePatch
}
