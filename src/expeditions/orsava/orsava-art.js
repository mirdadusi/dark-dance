import * as T from 'three'
import { expeditionArt } from '../expedition-art.js'
import { sunCenters, stops, orsavaZone } from './orsava-plan.js'
import { desertHeight } from './orsava-obstacles.js'
import { stopAction, guideSafe } from './orsava.js'
import { glassRoad } from './orsava-glass.js'
import { cage } from '../dhoram/dhoram-plan.js'
import { freightCage } from '../dhoram/dhoram-works.js'
import { cities } from './orsava-cities.js'
import { temples } from './orsava-temples.js'
import { halo, glyph } from '../../render/realm.js'

const { hypot, sin } = Math
const roster = [
  ['iven', 1],
  ['nima', 2],
  ['sada', 3],
  ['innkeeper', null, -7, 54],
  ['weaver', null, 6.6, 53],
  ['armorer', null, 7, 45],
  ['mara', null, -2.8, 53, 1.1, 10],
  ['sister', null, 4, 50, 1, 7],
  ['chronicler', null, -6, -52],
  ['astronomer', null, 3.8, -44, 1, 7],
  ['elderTide', null, 17, -53, 7, 1.4],
  ['scribe', null, -17, -53, 6, 1.7],
  ['elderCoal', null, -5, -60],
  ['armorer', null, 5, -58],
]

function waymarks(zone, root) {
  const marks = []
  const gem = new T.OctahedronGeometry(0.183)
  const gold = new T.MeshBasicMaterial({ color: 0xffdd8f, toneMapped: false })
  stops.forEach((p, i) => {
    if (p.zone !== zone) return
    const x = p.x - sunCenters[zone],
      y = zone ? 0.1 : desertHeight(p.x, p.z)
    const ring = glyph(0xffcc79, 3.25)
    const beacon = new T.Mesh(gem, gold)
    const light = halo(0xffad48, 1.73, 0.75)
    const rise = i === 12 || i === 13 ? 4.26 : i === 6 || i === 7 ? 4.45 : 3.35
    root.add(beacon, light, ring)
    ring.position.set(x, y + 0.122, p.z)
    light.position.set(x, y + rise, p.z)
    beacon.position.copy(light.position)
    marks.push({ p, i, ring, beacon, light })
  })
  return (hero, world, camera, t, dt, label) => {
    if (!zone && hypot(cage.x - hero.x, cage.z - hero.z) < 19) label(cage, 3.2, '#ffc780')
    for (const { p, i, ring, beacon, light } of marks) {
      const d = hypot(p.x - hero.x, p.z - hero.z)
      const active = !!stopAction(world, hero, i) || (i === 2 && !guideSafe(world) && hero.sunQuest === 1)
      const anchor = i >= 12
      const keeper = i >= 1 && i <= 3
      const portal = i === 4 || i === 9
      const door = portal || i === 5 || i === 10 || i === 0
      ring.visible = !anchor && d < 26 && (active || door)
      ring.material.opacity = active ? 0.7 + 0.11 * sin(t * 3) : 0.24
      ring.rotation.y = t * 0.15
      light.visible = beacon.visible = active && d > 3 && d < 35 && (!door || portal)
      beacon.rotation.y = t * 1.72
      beacon.scale.set(1, 1.9 + 0.3 * sin(t * 4.4), 1)
      if (!keeper && d < (portal ? 21 : anchor ? 25 : 14) && (active || door || i === 6 || i === 7)) {
        label(p, door ? 2.45 : i === 6 || i === 7 ? 3.72 : anchor ? 3.5 : 2.6, active ? '#ffe9b7' : '#9db6c6')
      }
    }
  }
}

function exterior(root, piece, surface) {
  const ground = glassRoad(root, piece, surface)
  cities(piece)
  piece((b) => freightCage(b, cage.x - sunCenters[0], desertHeight(cage.x, cage.z), cage.z, true))
  return (world, hero, t, dt, camera) => ground(world.time, camera)
}
export function orsavaArt(scene, sky, shade) {
  return expeditionArt(scene, shade, {
    zoneAt: orsavaZone,
    centers: sunCenters,
    height: desertHeight,
    stops,
    roster,
    exterior,
    interior: temples,
    waymarks,
  })
}
