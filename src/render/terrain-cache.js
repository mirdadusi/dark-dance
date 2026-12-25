// Floor tiles are 24 m square. Precompute past the visible radius so crossing
// a tile boundary is only a visibility change. The queue lives in world space,
// independent of yaw, and drops abandoned jobs after fast travel.
export function terrainCache(makeTile, dispose, waystones = [], prepareTile) {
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
  const staged = new Map()
  // Four raw tiles take ~347 KiB plus at most 166 KiB of compact indices.
  // Only an entry still owned by this plan can supply a future mesh.
  function prefetch(tickets = queue, lookahead = false) {
    if (!prepareTile) return
    for (const { key, i, j } of tickets) {
      if (staged.size >= 4) break
      if (tiles.has(key) || staged.has(key) || work?.key === key) continue
      const entry = { frames: 4, lookahead }
      staged.set(key, entry)
      const job = prepareTile({ kind: 'tile', i, j }, () => staged.get(key) === entry)
      if (!job) {
        staged.delete(key)
        prepareTile = undefined
        break
      }
      entry.pending = job.then(data => {
        entry.pending = undefined
        if (staged.get(key) === entry) entry.data = data
      }, () => { entry.pending = undefined })
    }
  }

  function plan(x, z, cancelPreview = false) {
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
    // A cancelled waystone may still appear among popular destinations.
    // Keep its reservation but stop computing it until there is a new frame.
    const retired = key => !desired.has(key) || (cancelPreview && desired.get(key).distance === Infinity)
    if (work && retired(work.key)) {
      work.iterator.return()
      work = undefined
    }
    // A speculative outer tile belongs to the live catchment on arrival.
    // Retargeting must not leave it pinned merely because a town shares it.
    for (const [key, entry] of staged)
      if (retired(key) || (entry.lookahead && desired.get(key).distance === Infinity)) staged.delete(key)
  }

  function advance(index, urgent) {
    const next = queue[index]
    let build = work
    if (build?.key !== next.key) {
      const prepared = staged.get(next.key)?.data
      staged.delete(next.key)
      build = { key: next.key, iterator: makeTile(next.i, next.j, prepared) }
    }
    let part = build.iterator.next()
    // A live arrival can overtake a different sliced tile. Keep its iterator
    // intact, including when both tiles are needed in this same frame.
    if (urgent) while (!part.done) part = build.iterator.next()
    if (!part.done) {
      work = build
      return false
    }
    part.value.visible = next.distance < 46
    tiles.set(next.key, part.value)
    queue.splice(index, 1)
    if (build === work) work = undefined
    return true
  }

  function movePatch(x, z) {
    // Once the live patch owns the whole landing, its old preview must
    // stop reserving slots at the next town. This also covers a return
    // hint for the doorway the player just walked through.
    if (travel.length && travel.every(ticket => tiles.get(ticket.key)?.visible)) travel = []
    if (Math.abs(x - previousX) > 2 || Math.abs(z - previousZ) > 2) plan(x, z)
    while (queue.length) {
      // Cover every tile underfoot, then one more tile or distant slice.
      // Only a hidden preload can defer a frame for the worker.
      const close = queue[0].distance < 23
      const index = work && queue[0].distance >= 38 ? queue.findIndex(q => q.key === work.key) : 0
      const next = queue[index]
      const entry = staged.get(next.key)
      if (next.distance >= 46 && entry?.pending && entry.frames-- > 0) break
      if (!advance(index, next.distance < 38) || !close) break
    }
    // A cold cut may need several immediate builds. Submit only the jobs
    // left over once the foreground has taken all its required tiles.
    prefetch()
  }

  // Share one wait budget across the landing, even when the worker never
  // answers. A synchronous drain ignores each wait and takes the fallback.
  function* warm(tickets, current, landing) {
    let deadline
    for (const { key } of tickets) {
      if (!current()) return
      if (tiles.has(key)) continue
      // Give a new destination one slot even when all four were occupied by
      // earlier preloads. Preserve the nearest local jobs for the live view.
      if (staged.size === 4 && !staged.has(key) && work?.key !== key) {
        const spare = queue.findLast(q => q.distance >= 23 && staged.has(q.key))
        if (spare) staged.delete(spare.key)
      }
      prefetch(tickets)
      const entry = staged.get(key)
      if (entry?.pending) {
        deadline ??= performance.now() + 32
        const pending = () => entry.pending && performance.now() < deadline
        if (pending()) yield { wait: entry.pending, deadline, pending }
      }
      while (current() && !tiles.has(key)) {
        const index = queue.findIndex(q => q.key === (work?.key ?? key))
        if (index < 0) break
        advance(index, false)
        prefetch(tickets)
        yield
      }
    }
    if (!current() || !prepareTile) return
    if (landing && tickets.some(q => !tiles.get(q.key)?.visible)) {
      // The first live frame also drains one tile past the 23 m landing.
      // Keep local jobs first, then spend free slots on raw buffers only.
      // No extra waiting, mesh reservations or changes to the draw order.
      prefetch(queue.filter(q => q.distance < Infinity))
      prefetch(landing, true)
    }
    prefetch()
  }

  movePatch.prefetch = (x, z) => {
    if (prepareTile && previousX === Infinity) {
      plan(x, z)
      prefetch()
    }
  }
  movePatch.prepare = function* (x, z) {
    if (previousX === Infinity) plan(x, z)
    yield* warm(patch(x, z, 23), () => previousX === x && previousZ === z)
  }
  movePatch.cancelPreview = () => {
    if (!travel.length) return
    travel = []
    plan(previousX, previousZ, true)
  }
  movePatch.prime = function* (x, z) {
    const landing = patch(x, z, 38)
    const tickets = landing.filter(q => q.distance < 23)
    travel = tickets
    // Replan even for a cached target so a previous preview loses ownership.
    plan(previousX, previousZ)
    let complete = false
    try {
      yield* warm(tickets, () => travel === tickets, landing)
      complete = true
    } finally {
      if (!complete && travel === tickets) movePatch.cancelPreview()
    }
  }
  return movePatch
}
