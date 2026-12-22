// Append-only geographic catalog. The simulation owns mutable state. A region
// holds only static routing, encounter scope and map framing information.
import { rail, stations, othrysCenters, othrysWidths } from './othrys/othrys-plan.js'
import { barge, roots, mirethCenters, mirethWidths } from './mireth/mireth-plan.js'
import { ferry, lines, avaraCenters, avaraWidths } from './avara/avara-plan.js'
import { skiff, dials, lethraCenters, lethraWidths } from './lethra/lethra-plan.js'
import { cage, bells, dhoramCenters, dhoramWidths } from './dhoram/dhoram-plan.js'
import { cutter, reeds, selkaCenters, selkaWidths } from './selka/selka-plan.js'
import { reaches } from '../world/frontier.js'
import { EIRN, EIRN_RADIUS, ports } from './eirn/eirn-plan.js'
import { sunCenters, sunWidths, stops } from './orsava/orsava-plan.js'
import { northCenters, northWidths, beacons } from './norrveil/norrveil-plan.js'

function rooms(key, name, departure, centers, widths, stations, entries, zoom) {
  return entries.map((entry, zone) => {
    const gate = zone
      ? stations[entry - 1]
      : typeof departure === 'string'
      ? reaches.find((r) => r.name === departure)
      : departure
    return Object.freeze({
      ...gate,
      name: zone ? gate.name : name,
      cx: centers[zone],
      halfWidth: widths[zone],
      entryZ: stations[entry].z,
      key,
      zone,
      zoom: zoom[zone],
      chartZ: zone ? -20 : key === 'eirn' ? -9 : 0,
    })
  })
}

export const expeditions = Object.freeze([
  ...rooms('eirn', 'Eirn', 'Fen of Bells', [EIRN], [EIRN_RADIUS], ports, [0], [88]),
  ...rooms('orsava', 'Orsava', 'The Red Scar', sunCenters, sunWidths, stops, [0, 5, 10], [90, 53, 53]),
  ...rooms(
    'norrveil',
    'Norrveil',
    'Stormglass Ridge',
    northCenters,
    northWidths,
    beacons,
    [0, 5, 11],
    [98, 60, 60],
  ),
  ...rooms('selka', 'Selka', cutter, selkaCenters, selkaWidths, reeds, [0, 4, 11], [187, 57, 57]),
  ...rooms('dhoram', 'Dhoram', cage, dhoramCenters, dhoramWidths, bells, [0, 4, 11], [342, 57, 57]),
  ...rooms('lethra', 'Lethra', skiff, lethraCenters, lethraWidths, dials, [0, 4, 11], [727, 57, 57]),
  ...rooms('avara', 'Avara', ferry, avaraCenters, avaraWidths, lines, [0, 4, 11], [727, 57, 57]),
  ...rooms('mireth', 'Mireth', barge, mirethCenters, mirethWidths, roots, [0, 4, 11], [707, 57, 57]),
  ...rooms('othrys', 'Othrys', rail, othrysCenters, othrysWidths, stations, [0, 4, 11], [775, 57, 57]),
])
export const regionKeys = [...new Set(expeditions.map((r) => r.key))]
const first = expeditions[0].cx - expeditions[0].halfWidth
export function expeditionAt(x) {
  if (x > first) {
    for (const r of expeditions) if (Math.abs(x - r.cx) < r.halfWidth) return r
  }
  return null
}
