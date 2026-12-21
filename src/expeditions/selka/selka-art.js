import * as T from 'three'
import { expeditionArt } from '../expedition-art.js'
import { glyph, halo, surface } from '../../render/realm.js'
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
function waymarks(zone, root) {
  const targets = []
  const marker = new T.OctahedronGeometry(0.2)
  const gold = new T.MeshBasicMaterial({ color: 0xffe6a1, toneMapped: false })
  for (const p of reeds) {
    if (p.zone !== zone) continue
    const x = p.x - selkaCenters[zone],
      y = selkaHeight(p.x, p.z)
    const ring = glyph(0x55ffe1, 3.81, 0.83),
      gem = new T.Mesh(marker, gold),
      glow = halo(0xff982f, 2.25, 0.84)
    ring.position.set(x, y + 0.12, p.z)
    gem.position.set(x, y + 3.1, p.z)
    glow.position.copy(gem.position)
    root.add(ring, gem, glow)
    targets.push({ ring, gem, glow, p, y })
  }
  return (hero, w, camera, time, dt, label) => {
    for (const { ring, gem, glow, p, y } of targets) {
      const d = Math.hypot(p.x - hero.x, p.z - hero.z)
      const active = !!selkaAction(w, hero, p.i)
      const lever = [6, 7, 13, 14].includes(p.i)
      ring.position.y = zone ? 0.32 : Math.max(y, waterLevel(w.time)) + 0.135
      ring.visible = d < 31
      ring.rotation.y = 0.27 * time
      ring.material.color.setHex(active ? (lever ? 0xffc05e : 0x55ffe1) : 0x90aeab)
      ring.material.opacity = active ? 0.76 + 0.18 * Math.sin(time * 4) : 0.33
      gem.visible = glow.visible = active && d < 38 && d > 2.65
      gem.rotation.y = time * 2.39
      gem.scale.y = 1.84 + 0.37 * Math.sin(time * 3.1)
      if (d < (active ? 21 : 10)) label(p, 2.44, active ? '#ffe9a1' : '#a3c6b8')
    }
  }
}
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
    waymarks,
  })
}
