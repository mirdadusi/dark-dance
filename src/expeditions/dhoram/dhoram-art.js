import { expeditionArt, expeditionWaymarks } from '../expedition-art.js'
import { bells, dhoramCenters, dhoramZone } from './dhoram-plan.js'
import { dhoramHeight } from './dhoram-terrain.js'
import { dhoramAction } from './dhoram.js'
import { gorge } from './dhoram-gorge.js'
import { bridges } from './dhoram-bridges.js'
import { cities } from './dhoram-cities.js'
import { prismMount, stationOffset } from './prism.js'
import { hall } from './dhoram-halls.js'

// Use the existing guild members. The bell, prism and tuning frame
// are machines, so quest state is independent of the residents' walks.
const roster = [
  ['armorer', null, 5.3, 287],
  ['weaver', null, -5.7, 274],
  ['scribe', null, 4.8, 253, 0.7, 9],
  ['mara', null, -4.7, 235, 1.3, 8],
  ['chronicler', null, -7, 111, 4, 1.3],
  ['innkeeper', null, -4.4, -156],
  ['elderTide', null, 4.2, -173, 0.74, 8],
  ['astronomer', null, 8, -180],
  ['elderCoal', null, -3, -199],
  ['sister', null, 3, -211, 1.3, 7],
  ['scribe', null, 12, -274, 5, 1],
  ['armorer', null, -3, -280],
]

export function dhoramArt(scene, _sky, shade) {
  return expeditionArt(scene, shade, {
    zoneAt: dhoramZone,
    centers: dhoramCenters,
    height: dhoramHeight,
    stops: bells,
    roster,
    exterior(root, piece, surface) {
      const clock = gorge(root, piece, surface),
        spans = bridges(root, piece)
      cities(piece)
      const collar = prismMount(undefined, 1, stationOffset())
      return (w) => {
        collar.update(root, w.time)
        clock(w.time)
        spans(w.time)
      }
    },
    interior: hall,
    waymarks: expeditionWaymarks,
    action: dhoramAction,
    tint: 0x78edff,
  })
}
