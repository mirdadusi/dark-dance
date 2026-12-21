// A room starts with paired sentries on each bank and refreshes after
// three minutes. A returning hero can wake a dormant timer, but a player
// next to a spawn point always gets the same clearance check.
export function sentries({ key, centers, zoneAt, packs, kinds }) {
  const field = key + 'Pack'
  const kind = (side) => kinds[side === 1 ? 1 : 0]
  function wake(w, p) {
    if (p.id === 'me') return
    const zone = zoneAt(p.x)
    if (zone >= 0 && !w[key].renew[zone]) w[key].renew[zone] = w.time + 0.1
  }
  function populate(w, zone, spawn) {
    if (w[key].renew[zone] > w.time) return
    for (const [z, level] of packs[zone])
      for (const side of [-1, 1]) {
        if (w.enemies.some((e) => e[field] === zone && e.bank === z && e.side === side)) continue
        const e = spawn(w, kind(side), centers[zone] + side * 4, z, level)
        Object.assign(e, { [field]: zone, bank: z, side })
      }
    w[key].renew[zone] = w.time + 180
  }
  function tick(w, players, spawn) {
    const { renew } = w[key]
    for (let zone = 0; zone < packs.length; zone++) {
      if (!renew[zone] || renew[zone] > w.time) continue
      const here = players.filter((p) => zoneAt(p.x) === zone)
      if (!here.length) renew[zone] = 0
      else if (here.some((p) => packs[zone].some(([z]) => Math.abs(p.z - z) < 12))) renew[zone] = w.time + 30
      else populate(w, zone, spawn)
    }
  }
  function valid(w) {
    const guards = w.enemies.filter((e) => e[field] != null)
    if (w[key] == null) return !guards.length
    const { renew } = w[key]
    if (
      !Array.isArray(renew) ||
      renew.length !== packs.length ||
      !renew.every((t) => Number.isFinite(t) && t >= 0)
    )
      return false
    const seen = new Set()
    for (const e of guards) {
      const zone = e[field]
      if (
        !Number.isInteger(zone) ||
        !packs[zone] ||
        zoneAt(e.x) !== zone ||
        zoneAt(e.home.x) !== zone ||
        ![-1, 1].includes(e.side) ||
        e.kind !== kind(e.side) ||
        !packs[zone].some(([z]) => z === e.bank)
      )
        return false
      const id = [zone, e.side, e.bank].join()
      if (seen.has(id)) return false
      seen.add(id)
    }
    return true
  }
  return { wake, populate, tick, valid }
}
