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
