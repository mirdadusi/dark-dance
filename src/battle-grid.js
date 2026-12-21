// Fixed-width grid rebuilt between combat passes. Insert each actor into
// each square whose occupants could hit it. A projectile needs one lookup.
// Buckets retain simulation order, including ties on a cell boundary.
export function battleGrid(actors, radius) {
  const width = radius * 2
  const cells = new Map()
  const none = []
  for (const a of actors) {
    const x0 = Math.floor((a.x - radius) / width)
    const z0 = Math.floor((a.z - radius) / width)
    const x1 = Math.floor((a.x + radius) / width)
    const z1 = Math.floor((a.z + radius) / width)
    for (let i = x0; i <= x1; i++)
      for (let j = z0; j <= z1; j++) {
        const index = i * 8192 + j
        const cell = cells.get(index)
        if (cell) cell.push(a)
        else cells.set(index, [a])
      }
  }
  return (p) => cells.get(Math.floor(p.x / width) * 8192 + Math.floor(p.z / width)) ?? none
}

// A narrow-phase query may reuse a grid only while this group stands still.
// Build on first use (many substeps have no casts at all). A combat action
// can append summons or replace a dungeon's guards before the next query.
// Fall back to the live array in either case to retain exact targeting order.
export function stationaryTargets(actors, radius) {
  const count = actors.length
  let lookup
  return (current, point) => {
    if (actors !== current || current.length !== count) return current
    lookup ??= battleGrid(actors, radius)
    return lookup(point)
  }
}

// Mages move as one pass, then stay put during enemy decisions and shots.
// They have many different threat radii. Insert once per mage and vary the
// query extent instead of copying a dense crowd into every patrol bucket.
export function mageNeighborhood(players) {
  const size = 18
  const cells = new Map()
  for (let i = 0; i < players.length; i++) {
    const p = players[i]
    const key = Math.floor(p.x / size) * 8192 + Math.floor(p.z / size)
    const cell = cells.get(key)
    if (cell) cell.push(i)
    else cells.set(key, [i])
  }

  function search(point, reach, patrol) {
    const right = Math.floor((point.x + reach) / size)
    const bottom = Math.floor((point.z + reach) / size)
    const top = Math.floor((point.z - reach) / size)
    let best = -1
    let limit = reach * reach
    for (let i = Math.floor((point.x - reach) / size); i <= right; i++) {
      for (let j = top; j <= bottom; j++) {
        const cell = cells.get(i * 8192 + j)
        if (!cell) continue
        for (const index of cell) {
          const p = players[index]
          const d = (p.x - point.x) ** 2 + (p.z - point.z) ** 2
          // Patrols wake for fallen mages too. Aimed hits take the last
          // living mage at equal distance, regardless of sector order.
          if (patrol) {
            if (d < limit) return p
          } else if (p.hp > 0 && (d < limit || (d === limit && index > best))) {
            best = index
            limit = d
          }
        }
      }
    }
    return best === -1 ? undefined : players[best]
  }

  return {
    closest: (point, reach) => search(point, reach, false),
    awake: (point) => !!search(point, 36, true),
  }
}
