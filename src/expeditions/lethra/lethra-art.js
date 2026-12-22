import * as T from 'three'
import { expeditionArt, expeditionWaymarks } from '../expedition-art.js'
import { lethraCenters, lethraZone, dials } from './lethra-plan.js'
import { lethraAction } from './lethra.js'
import { lethraHeight } from './lethra-terrain.js'
import { ice, gold, armillary } from './lethra-instruments.js'
import { reach } from './lethra-lake.js'
import { cities } from './lethra-cities.js'
import { originalChart } from '../othrys/connecting-ports.js'
import { kiteWharf } from './kite-wharf.js'
import { ferry } from '../avara/avara-plan.js'
import { hall } from './lethra-halls.js'

// Existing guild rosters. Signs address travelers through the instruments,
// independent of the position of a patrolling resident.
const roster = [
  ['armorer', null, 5.3, 654],
  ['innkeeper', null, -6, 639],
  ['scribe', null, 3, 617, 0.9, 6],
  ['mara', null, -5, 590, 1, 7],
  ['sister', null, 6, 600],
  ['chronicler', null, -12, 278],
  ['weaver', null, -5, -255, 1.9, 6],
  ['astronomer', null, 7, -261],
  ['innkeeper', null, -7, -281],
  ['elderTide', null, 4, -293],
  ['scribe', null, -6, -313, 1.5, 4],
  ['sister', null, 6, -325, 1, 7],
  ['elderCoal', null, -5, -636],
  ['astronomer', null, 9, -670],
]
function exterior(root, piece, surface, sky) {
  const ground = reach(root, piece, surface, sky)
  const wharf = kiteWharf(piece)
  const chart = originalChart(piece, lethraHeight)
  const groups = [...ground.groups, ...cities(piece), wharf.fixed, wharf.kite]
  const heliocentre = piece((b) => armillary(b, 0, 0, 0, 6.9), 0, -319)
  heliocentre.position.y = lethraHeight(lethraCenters[0], -319) + 19
  const pin = dials[9]
  const pointer = piece(
    (b) => {
      b.beam('glow', ice, 0, 0.2, 0, 0, 0.2, -2.36, 0.138)
      for (const s of [-1, 1]) b.beam('metal', gold, s * 0.4, 0.2, -1.86, 0, 0.2, -2.36, 0.137)
    },
    pin.x - lethraCenters[0],
    pin.z,
  )
  pointer.position.y = lethraHeight(pin.x, pin.z)
  // Group bounds avoid traversing distant domes and quays when the camera
  // moves along this long, narrow region.
  const cameraPlanes = new T.Frustum(),
    vp = new T.Matrix4()
  root.updateMatrixWorld(true)
  const boxes = groups.map((g) => new T.Box3().setFromObject(g).expandByScalar(2))
  return (w, p, t, dt, camera) => {
    cameraPlanes.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (let i = 0; i < groups.length; i++) groups[i].visible = cameraPlanes.intersectsBox(boxes[i])
    heliocentre.rotation.y = w.time * 0.068
    pointer.rotation.y = (-(p.lethraQuest >= 5 ? 7 : p.bearing || 0) * Math.PI) / 4
    chart(p, w.time)
    wharf.tick(w.time)
    ground.update(w.time)
  }
}
export function lethraArt(scene, sky, shade) {
  return expeditionArt(scene, shade, {
    zoneAt: lethraZone,
    centers: lethraCenters,
    height: lethraHeight,
    stops: [...dials, { ...ferry, zone: 0, i: dials.length }],
    roster,
    exterior: (root, piece, surface) => exterior(root, piece, surface, sky),
    interior: hall,
    waymarks: expeditionWaymarks,
    action: (w, p, i) => i === dials.length || lethraAction(w, p, i),
    tint: ice,
  })
}
