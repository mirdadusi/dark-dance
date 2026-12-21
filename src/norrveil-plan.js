// Append rooms in this order to preserve all previous interior indices.
export const NORTH = 3560
export const ABBEY = 3800
export const MERIDIAN = 4000
export const northCenters = [NORTH, ABBEY, MERIDIAN]
export const northWidths = [86, 39, 39]
export const northZone = x =>
  x < NORTH - 86 ? -1 : northCenters.findIndex((cx, i) => Math.abs(x - cx) < northWidths[i])
export const inNorth = x => northZone(x) !== -1
export const beacons = [
  [0, 0, 78, 'Icebreaker to Stormglass Ridge'],
  [0, 7, 54, 'Navigator Yrsa'],
  [0, -6, 2, 'Fallen star'],
  [0, 1, -48, 'Organist Torven'],
  [0, -26, -60, 'The Tilted Abbey'],
  [1, 0, 22, 'Return to Skallvik'],
  [1, -9, -17, 'Moon pipe'],
  [1, 0, -17, 'Star pipe'],
  [1, 9, -17, 'Sun pipe'],
  [1, 0, -36, 'Choir lectern'],
  [0, 26, -60, 'The Black Meridian'],
  [2, 0, 22, 'Return to Skallvik'],
  [2, -3, 14, 'Shore lantern'],
  [2, 5, -2, 'Drift lantern'],
  [2, -4, -19, 'North lantern'],
  [2, 0, -36, 'Star well'],
].map(([zone,u,z,name]) => ({ zone, x: northCenters[zone]+u,z,name }))
export const northRegion = p => [p.z>29 ? 'Hushwater' : p.z < -27 ? 'Skallvik' : 'The Starwake',beacons[4].name,beacons[10].name][northZone(p.x)]
