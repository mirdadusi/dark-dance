// Diffs are computed once on the sanitized public view, never on a save or a private hero.
// WebSockets keep message order. After backpressure the sender restarts with a full frame.
export function streamFrame(view, prior) {
  const { players, enemies, ...world } = view
  const next = new Map()
  const changed = []
  const catalog = (list) => {
    const ids = []
    for (const entry of list) {
      const json = JSON.stringify(entry)
      next.set(entry.id, json)
      ids.push(entry.id)
      if (prior?.get(entry.id) !== json) changed.push(json)
    }
    return ids
  }
  const index = { players: catalog(Object.values(players)), enemies: catalog(enemies), world }
  return { next, patch: JSON.stringify(index).slice(0, -1) + ',"changed":[' + changed.join(',') + ']}' }
}
export function readFrame(before, patch) {
  const rows = new Map(before.enemies.map((e) => [e.id, e]))
  for (const p of Object.values(before.players)) rows.set(p.id, p)
  for (const entry of patch.changed) rows.set(entry.id, entry)
  return {
    ...patch.world,
    players: Object.fromEntries(patch.players.map((id) => [id, rows.get(id)])),
    enemies: patch.enemies.map((id) => rows.get(id)),
  }
}
