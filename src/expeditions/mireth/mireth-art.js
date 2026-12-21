import * as T from 'three'
import { surface } from '../../render/realm.js'
import { expeditionArt, expeditionWaymarks } from '../expedition-art.js'
import { mirethZone, mirethCenters, roots } from './mireth-plan.js'
import { mirethAction } from './mireth.js'
import { mirethHeight } from './mireth-terrain.js'
import { cities } from './mireth-cities.js'
import { halls } from './mireth-halls.js'
import { submergedForest } from './mireth-cypress.js'
import { canals } from './mireth-canals.js'
import { mint } from './mireth-lanterns.js'
const roster = [
  ['elderTide', null, 4, 647],
  ['armorer', null, -5, 645],
  ['scribe', null, 4, 620],
  ['mara', null, -3.3, 614, 1.1, 7],
  ['innkeeper', null, 5.4, 602],
  ['chronicler', null, -9, 580],
  ['sister', null, -8, 300],
  ['weaver', null, 5.8, -153],
  ['innkeeper', null, -5.7, -178],
  ['armorer', null, 4, -177],
  ['scribe', null, 4, -186, 1, 7],
  ['elderCoal', null, -9, -220],
  ['sister', null, -4, -635, 1, 4],
  ['astronomer', null, 7, -650],
]
export function mirethArt(scene, sky, shade) {
  return expeditionArt(scene, shade, {
    zoneAt: mirethZone,
    centers: mirethCenters,
    height: mirethHeight,
    stops: roots,
    roster,
    exterior(root, piece, surface) {
      const river = canals(root, piece, surface, sky)
      const woods = submergedForest(root, surface)
      const towns = cities(root, piece)
      const pieces = [...river.groups, ...woods.pieces, ...towns.groups]
      root.updateMatrixWorld(true)
      const boxes = pieces.map((p) => new T.Box3().setFromObject(p).expandByScalar(1.7))
      const frustum = new T.Frustum(),
        vp = new T.Matrix4()
      return (w, p, t, dt, camera) => {
        frustum.setFromProjectionMatrix(
          vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        )
        for (let i = 0; i < pieces.length; i++)
          pieces[i].visible =
            boxes[i].distanceToPoint(camera.position) < 145 && frustum.intersectsBox(boxes[i])
        river.flow(t)
        woods.tick(t, p)
        towns.tick(w, p, t)
      }
    },
    interior: (zone, root, piece) => halls(zone, root, piece, surface),
    waymarks: expeditionWaymarks,
    action: mirethAction,
    tint: mint,
  })
}
