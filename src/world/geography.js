// Rooms retain their original ordering but move outside the expanded overworld.
// This offset is applied exactly once, including dormant accounts and live shots.
export const roomShift = 360
export const LIMIT = 344
export function moveOldPosition(p) {
  if (p?.x > 172) p.x += roomShift
}
const formerGates = [
  [-78, -49],
  [81, -58],
  [-78, 62],
  [59, 83],
]
export function migrateHero(p, gates) {
  if (!p) return
  if (p.x > 172) return moveOldPosition(p)
  if (p.combat > 0 || !(p.hp > 0)) return
  const i = formerGates.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) <= 5)
  if (i >= 0) {
    p.x = gates[i].x
    p.z = gates[i].z
  }
}
export function upgradeMap(w, gates) {
  if (!w || w.expanse || !Array.isArray(w.enemies) || !Array.isArray(w.drops) || !Array.isArray(w.bolts))
    return w
  const next = structuredClone(w)
  for (const p of Object.values(next.players ?? {})) migrateHero(p, gates)
  for (const p of next.drops) moveOldPosition(p)
  for (const p of next.bolts) moveOldPosition(p)
  for (const e of next.enemies) {
    moveOldPosition(e)
    moveOldPosition(e?.home)
    moveOldPosition(e?.patrol)
    if (e?.tx > 172) e.tx += roomShift
  }
  return next
}
