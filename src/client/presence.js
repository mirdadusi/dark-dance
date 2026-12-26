import { t as tr } from '../i18n/index.js'
import { ROOMS, interiorAt, VILLAGES } from '../world/places.js'

function whereabouts(p) {
  const inside = ROOMS[interiorAt(p.x)]
  const village = VILLAGES.find((v) => Math.hypot(p.x - v.x, p.z - v.z) < 11)
  return inside?.name || village?.name || (Math.hypot(p.x, p.z) < 6 ? 'Sanctuary' : 'The Ashen Vale')
}

export function playerPresence(friend, live) {
  // Friends receive presence updates independently of actor visibility.
  // Only a current actor supplies a location, even during a room handoff.
  const online = friend?.online ?? !!live
  const label = !online ? tr('entry.offline') : live ? whereabouts(live) : tr('entry.online')
  return { online, label }
}

export function visibleCompany(players, me, blocked) {
  return Object.values(players).filter((p) => p.id !== me && !blocked.some((b) => b.id === p.id))
}
