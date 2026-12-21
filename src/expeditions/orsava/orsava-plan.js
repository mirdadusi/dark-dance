// Fixed coordinates and IDs are shared by the client, the authority and saved campaigns.
export const ORSAVA = 2860
export const KILN = 3100
export const COURT = 3300
export const sunCenters = [ORSAVA, KILN, COURT]
export const sunWidths = [72, 39, 39]
export const orsavaZone = (x) =>
  x < ORSAVA - 72 ? -1 : sunCenters.findIndex((cx, i) => Math.abs(x - cx) < sunWidths[i])
export const inOrsava = (x) => orsavaZone(x) !== -1
export const stops = [
  [0, 0, 73, 'Barge to the Red Scar'],
  [0, -6, 51, 'Glassmaker Iven'],
  [0, 8, 1, 'Guide Nima'],
  [0, 0, -40, 'Lenskeeper Sada'],
  [0, -24, -57, 'Kiln of Mirrors'],
  [1, 0, 22, 'Return to Veyra'],
  [1, -9, -19, 'West mirror'],
  [1, 9, -19, 'East mirror'],
  [1, 0, -34, 'Copper lock'],
  [0, 24, -57, 'The Inverted Court'],
  [2, 0, 22, 'Return to Veyra'],
  [2, 0, -34, 'Solar cage'],
  [2, -10, -41, 'West anchor'],
  [2, 10, -41, 'East anchor'],
].map(([zone, u, z, name]) => ({ zone, x: sunCenters[zone] + u, z, name }))
export const sunRegion = (p) =>
  !inOrsava(p.x)
    ? undefined
    : [p.z > 25 ? 'Cinder Steps' : p.z < -25 ? 'Veyra' : 'The Glass Road', stops[4].name, stops[9].name][
        orsavaZone(p.x)
      ]
