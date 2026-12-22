// Floor tiles are 24 m square. Precompute past the visible radius so crossing
// a tile boundary is only a visibility change. The queue lives in world space,
// independent of yaw, and drops abandoned jobs after fast travel.
export function terrainCache(makeTile, dispose, waystones = []) {
  // Town arrivals can be instantaneous. Spend spare slots only after
  // covering the full local view, under the same hard ceiling of 42.
  function patch(x, z, reach) {
    const tickets = []
    for (let i = Math.floor((x - reach) / 24); i <= Math.floor((x + reach) / 24); i++) {
      for (let j = Math.floor((z - reach) / 24); j <= Math.floor((z + reach) / 24); j++) {
        const dx = Math.max(0, Math.abs(x - (24 * i + 12)) - 12)
        const dz = Math.max(0, Math.abs(z - (24 * j + 12)) - 12)
        const distance = Math.hypot(dx, dz)
        if (distance < reach) tickets.push({ key: i + ',' + j, i, j, distance })
      }
    }
    return tickets.sort((a, b) => a.distance - b.distance)
  }
  const popular = waystones.flatMap(({ x, z }) => patch(x, z, 23)).sort((a, b) => a.distance - b.distance)
  let travel = []
  const tiles = new Map()
  let queue = []
  let previousX = Infinity
  let previousZ = Infinity
  let work

  function plan(x, z) {
    previousX = x
    previousZ = z
    const desired = new Map()
    if (Number.isFinite(x)) {
      for (const ticket of patch(x, z, 56)) desired.set(ticket.key, ticket)
    }
    // An explicit travel target has priority over speculative town preloads.
    // The local catchment stays reserved, even when retargeted mid-slice.
    for (const list of [travel, popular]) {
      for (const ticket of list) {
        if (desired.size >= 42) break
        if (!desired.has(ticket.key)) desired.set(ticket.key, { ...ticket, distance: Infinity })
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
    if (work && !desired.has(work.key)) work = undefined
  }

  function advance(index, urgent) {
    const next = queue[index]
    if (work?.key !== next.key) work = { key: next.key, iterator: makeTile(next.i, next.j) }
    let part = work.iterator.next()
    if (urgent) while (!part.done) part = work.iterator.next()
    if (!part.done) return false
    part.value.visible = next.distance < 46
    tiles.set(next.key, part.value)
    queue.splice(index, 1)
    work = undefined
    return true
  }

  function movePatch(x, z, staging = false) {
    if (Math.abs(x - previousX) > 2 || Math.abs(z - previousZ) > 2) plan(x, z)
    while (queue.length) {
      // Always cover what's underfoot after a teleport. Otherwise spend at
      // most one tile per frame, or a third of a tile for distant preloads.
      const close = queue[0].distance < 23
      const index = work && !close ? queue.findIndex((q) => q.key === work.key) : 0
      if (!advance(index, !staging && queue[index].distance < 38)) break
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
  movePatch.prime = function* (x, z) {
    const tickets = patch(x, z, 23)
    travel = tickets
    if (tickets.every(({ key }) => tiles.has(key))) return
    plan(previousX, previousZ)
    for (const ticket of tickets) {
      while (tickets === travel && !tiles.has(ticket.key)) {
        const index = queue.findIndex((q) => q.key === ticket.key)
        if (index < 0) break
        // Complete already-started tiles rather than spinning up a second
        // generator while a foreground frame is filling the visible patch.
        advance(work ? queue.findIndex((q) => q.key === work.key) : index, false)
        yield
      }
    }
  }
  return movePatch
}
