import { reedPier } from './reed-pier.js'
import * as T from 'three'
import { expeditionArt, expeditionWaymarks } from '../expedition-art.js'
import { avaraCenters, avaraZone, lines, windAt } from './avara-plan.js'
import { avaraAction } from './avara.js'
import { avaraHeight, ramp } from './avara-terrain.js'
import { steppe } from './avara-steppe.js'
import { pennants, riders, turquoise } from './avara-sails.js'
import { cities } from './avara-cities.js'
import { halls } from './avara-halls.js'

// Only familiar villagers and craftspeople travel the open road.
const roster = [
  ['armorer', null, 5, 654],
  ['innkeeper', null, -5, 634],
  ['scribe', null, 5, 636],
  ['mara', null, -4.5, 606, 1.3, 5.7],
  ['sister', null, 5, 595],
  ['chronicler', null, -16, 249],
  ['weaver', null, 6, -289],
  ['elderTide', null, -6, -269, 1.2, 6],
  ['innkeeper', null, -5, -290],
  ['scribe', null, -6, -327],
  ['sister', null, 6, -334, 1.1, 5],
  ['elderCoal', null, -6, -638],
  ['astronomer', null, 10, -669],
]
function exterior(root, piece, surface, displayPosition) {
  const anchors = []
  const fields = steppe(root, surface)
  const town = cities(piece, anchors)
  const pier=reedPier(piece)
  const signal = pennants(root, anchors)
  const fly = riders(root, piece, displayPosition)
  const groups = [...fields.groups, ...town.groups]
  const planes = new T.Frustum(),
    vp = new T.Matrix4()
  root.updateMatrixWorld(true)
  const bounds = groups.map((group) => new T.Box3().setFromObject(group).expandByScalar(2))
  return (world, hero, t, dt, camera) => {
    planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (let i = 0; i < groups.length; i++) groups[i].visible = planes.intersectsBox(bounds[i])
    const wind = windAt(world.time)
    const strength = ramp(wind.t, 80, 92) * (1 - ramp(wind.t, 117, 120))
    fields.update(t, hero, strength)
    signal(t, wind)
    fly(world, t)
    pier(t)
    town.update(world, hero, t, strength)
  }
}
export function avaraArt(scene, _sky, shade, displayPosition) {
  return expeditionArt(scene, shade, {
    zoneAt: avaraZone,
    centers: avaraCenters,
    height: avaraHeight,
    stops: lines,
    roster,
    exterior: (root, piece, surface) => exterior(root, piece, surface, displayPosition),
    interior: halls,
    waymarks: expeditionWaymarks,
    action: avaraAction,
    tint: turquoise,
  })
}
