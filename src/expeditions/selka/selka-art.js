import { expeditionArt, expeditionWaymarks } from '../expedition-art.js'
import { surface } from '../../render/realm.js'
import { reeds, selkaZone, selkaCenters, waterLevel } from './selka-plan.js'
import { selkaHeight } from './selka-terrain.js'
import { selkaAction } from './selka.js'
import { valley } from './selka-valley.js'
import { riverCities } from './selka-cities.js'
import { hall } from './selka-halls.js'

// Existing trades and townsfolk only. Linn’s soundings and Yrsa’s chart
// are physical instruments at the end of the journey.
const roster = [
  ['armorer', null, 5.3, 143],
  ['weaver', null, -5.7, 140],
  ['scribe', null, 3.8, 130, 0.75, 9.3],
  ['mara', null, -4.7, 117, 1.3, 8],
  ['chronicler', null, 16, 123, 6, 1.3],
  ['innkeeper', null, -21, 128],
  ['elderTide', null, 5.3, -127, 0.74, 12],
  ['astronomer', null, -8, -131],
  ['elderCoal', null, -3, -111],
  ['sister', null, 21, -118, 7, 1],
  ['scribe', null, 1, -144, 1, 7],
  ['armorer', null, -15, -139, 6, 1],
]
export function selkaArt(scene, sky, shade) {
  return expeditionArt(scene, shade, {
    zoneAt: selkaZone,
    centers: selkaCenters,
    height: selkaHeight,
    stops: reeds,
    roster,
    exterior(root, piece) {
      const river = valley(root, piece, surface, sky),
        cities = riverCities(piece)
      return (w, hero, time, dt, camera) => {
        river(w.time, hero)
        cities(time, camera)
      }
    },
    interior: (zone, root, piece) => hall(zone, root, piece, surface, sky),
    waymarks: expeditionWaymarks,
    action: selkaAction,
    waterLevel,
    tint: 0x55ffe1,
  })
}
