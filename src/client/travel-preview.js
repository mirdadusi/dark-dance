import { BUILDINGS } from '../world/houses.js'
import { CAVES } from '../world/caverns.js'
import { entrance, interiorAt, INTERIORS, ROOMS, WAYPOINTS } from '../world/places.js'
import { hiddenAt } from '../world/vigil.js'
import { floors } from '../expeditions/abyss/abyss-plan.js'
import { huntLanding, hunts } from '../core/almanac.js'

// These coordinates only predict the artwork needed at the destination.
// The simulation still checks proximity, combat, unlocks and inventory.
export function travelTarget(action, hero) {
  if (action === 'exit' && hero) return ROOMS[interiorAt(hero.x)]
  if (action === 'scroll:0') return WAYPOINTS[0]
  if (action === 'hidden:0' && hero) {
    const door = hiddenAt(hero)
    if (door) return entrance(ROOMS.indexOf(door.to))
  }
  const route = /^(travel|scroll:1|scroll:2|door|enter|abyss|grotto):(\d+)$/.exec(action)
  if (!route) return
  const i = Number(route[2])
  switch (route[1]) {
    case 'enter': if (INTERIORS[i]) return entrance(i)
      break
    case 'door': if (BUILDINGS[i]) return entrance(ROOMS.indexOf(BUILDINGS[i]))
      break
    case 'grotto': if (CAVES[i]) return entrance(ROOMS.indexOf(CAVES[i]))
      break
    case 'abyss': return floors[i]?.points[4]
    case 'scroll:2': if (hunts[i]) return huntLanding(i)
      break
    default: return WAYPOINTS[i]
  }
}

export function previewTravel(prime) {
  let last
  return (action, hero) => {
    const dest = action && travelTarget(action, hero)
    if (!dest || !Number.isFinite(dest.x) || !Number.isFinite(dest.z)) {
      last = undefined
      return
    }
    if (last?.x === dest.x && last.z === dest.z) return
    last = dest
    prime(dest)
  }
}
