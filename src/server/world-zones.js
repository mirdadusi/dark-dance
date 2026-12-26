import { expeditions } from '../expeditions/regions.js'
import { interiorAt, ROOMS } from '../world/places.js'

// Reuse the simulation's doorway boundaries and catalog identities. The
// mainland is the only outdoor space without a catalog entry. Separate
// worlds share this immutable geography, never the buckets themselves.
const regions = new Set(expeditions)
export const sceneZone = x => ROOMS[interiorAt(x)] ?? null
export const encounter = zone => regions.has(zone) ? zone : null

// Built once per broadcast, from the committed simulation. Only occupied
// zones need an index. Keep source order within each zone for targeting.
export function worldZones(heroes, enemies, cell) {
  const zones = new Map()
  for (const p of heroes) {
    const key = sceneZone(p.x)
    let zone = zones.get(key)
    if (!zone) {
      zone = {
        key, region: encounter(key), mages: new Map(), foes: [],
        cells: new Map(), views: new Map(),
      }
      zones.set(key, zone)
    }
    zone.mages.set(p.id, p)
    if (!cell) continue
    const k = cell(p)
    let list = zone.cells.get(k)
    if (!list) zone.cells.set(k, (list = []))
    list.push(p)
  }
  for (const e of enemies) zones.get(sceneZone(e.x))?.foes.push(e)
  return zones
}

// A crowded siege may overflow the twelve neighbours. Give the roster
// priority only inside its own space. The war bulletin stays realm-wide.
export function siegePriority(war, viewer, include) {
  if (war?.roster?.includes(viewer)) for (const id of war.roster) include(id)
}
