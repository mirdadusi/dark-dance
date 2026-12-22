import * as T from 'three'
import { expeditionArt, expeditionWaymarks } from '../expedition-art.js'
import { othrysZone, othrysCenters, stations } from './othrys-plan.js'
import { othrysAction } from './othrys.js'
import { othrysHeight } from './othrys-terrain.js'
import { highlands } from './othrys-highlands.js'
import { cities } from './othrys-cities.js'
import { chambers } from './othrys-halls.js'
import { starfall } from './othrys-starfall.js'
import { gold } from './othrys-ironwork.js'

// No new character identities or dialogue skins. Road positions are in
// metres relative to the plateau and are shared across camera settings.
const roster = [
  ['elderTide', null, 4, 718],
  ['scribe', null, 3.8, 700],
  ['mara', null, -4, 712, 1.22, 7],
  ['armorer', null, -3.3, 679],
  ['weaver', null, 7, 688, 1, 6],
  ['innkeeper', null, -5.7, 661],
  ['elderCoal', null, -4.8, 250],
  ['innkeeper', null, -5.5, -279],
  ['astronomer', null, 4, -301],
  ['chronicler', null, -3.3, -327],
  ['sister', null, 5.6, -324, 1.18, 7],
  ['mara', null, -2.67, -313, 1.57, 9],
  ['scribe', null, 3, -699],
  ['astronomer', null, 4, -719],
]
export function othrysArt(scene, sky, shade) {
  return expeditionArt(scene, shade, {
    zoneAt: othrysZone,
    centers: othrysCenters,
    height: othrysHeight,
    stops: stations,
    roster,
    exterior(root, piece, surface) {
      const land = highlands(root, surface)
      const towns = cities(root, piece)
      const fall = starfall(root, surface)
      const groups = [...land.groups, ...towns.groups]
      root.updateMatrixWorld(true)
      const boxes = groups.map((group) => new T.Box3().setFromObject(group).expandByScalar(2))
      const frustum = new T.Frustum(),
        vp = new T.Matrix4()
      return (w, p, t, dt, camera) => {
        frustum.setFromProjectionMatrix(
          vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        )
        for (let i = 0; i < groups.length; i++) {
          const box = boxes[i]
          groups[i].visible = box.distanceToPoint(camera.position) < 202 && frustum.intersectsBox(box)
        }
        land.clock.value = t
        towns.tick(w, p)
        fall(w, p)
      }
    },
    interior: chambers,
    waymarks: expeditionWaymarks,
    action: othrysAction,
    tint: gold,
  })
}
