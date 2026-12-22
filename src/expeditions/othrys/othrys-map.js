import {
  OTHRYS,
  othrysZone,
  othrysCenters,
  stations,
  ribs,
  gap,
  impactsAt,
  starfallAt,
} from './othrys-plan.js'
import { markets, galleries, othrysLots, othrysWidth } from './othrys-obstacles.js'
import { othrysLord, othrysFight } from './othrys.js'
import { ridgeTask } from './othrys-ui.js'

function circle(c, x, z, r, fill = false) {
  c.beginPath()
  c.arc(x, z, r, 0, Math.PI * 2)
  if (fill) c.fill()
  else c.stroke()
}
function faultLines(c, time) {
  // Fixed contour lines flank the chart. The fractures follow the chalk
  // shelf so the two towns can still be found during starfall.
  const falling = starfallAt(time).falling
  c.lineWidth = 2.2
  for (const s of [-1, 1]) {
    for (let n = 0; n < 11; n++) {
      c.strokeStyle = n % 4 === 0 ? '#cfa98355' : '#fcb38327'
      c.beginPath()
      for (let z = -745; z <= 745; z += 13) {
        const x =
          67 +
          n * 32 +
          29 * Math.sin(z * 0.018 + n * 0.24) +
          11 * Math.cos(z * 0.051) +
          8 * Math.sin(0.165 * z + n * 0.43)
        c.lineTo(s * x, z)
      }
      c.stroke()
    }
  }
  c.strokeStyle = falling ? '#ff8b5a8c' : '#d6834e69'
  for (const r of [98, 132, 174, 223]) circle(c, 0, -682, r)
}

function outside(c, w, big) {
  if (big) faultLines(c, w.time)
  c.fillStyle = '#755b51'
  c.fillRect(-16, -750, 32, 1500)
  for (const [a, b, x] of markets) {
    c.fillStyle = '#a07a53'
    c.fillRect(-x, a, x * 2, b - a)
  }
  c.fillStyle = '#30222a'
  for (const [x, z, width, depth] of othrysLots) c.fillRect(x - width / 2, z - depth / 2, width, depth)
  c.fillStyle = '#e7c89c'
  c.fillRect(-1.3, -750, 2.6, 1500)
  c.fillStyle = '#76b5af'
  for (const span of galleries) c.fillRect(-15.5, span[0], 7, span.at(-1) - span[0])
  if (!big) {
    c.fillStyle = '#ff5a344d'
    c.strokeStyle = '#ff9661'
    c.lineWidth = 0.27
    for (const hit of impactsAt(w.time)) {
      circle(c, hit.x - OTHRYS, hit.z, hit.r, true)
      circle(c, hit.x - OTHRYS, hit.z, (hit.r * hit.remaining) / 3)
    }
  }
}
function chamber(c, w, z) {
  c.beginPath()
  for (let k = -64; k <= 27; k++) c.lineTo(othrysWidth(z, k), k)
  for (let k = 27; k >= -64; k--) c.lineTo(-othrysWidth(z, k), k)
  c.closePath()
  c.fillStyle = z === 1 ? '#572d27' : '#2a2a3d'
  c.fill()
  c.lineWidth = 0.28
  c.strokeStyle = '#cc9872'
  c.stroke()
  const warning = othrysFight(w, z).phase === 'warning'
  if (warning) {
    c.fillStyle = '#b63225'
    c.fillRect(-24, -64, 48, 44)
  }
  c.fillStyle = warning ? '#8affde' : '#3e897f'
  if (z === 1) {
    for (const b of ribs) c.fillRect(b.u - b.halfX, b.z - b.halfZ, b.halfX * 2, b.halfZ * 2)
  } else {
    for (const r of [7, 14, 21]) circle(c, 0, -42, r)
    circle(c, gap.u, gap.z, gap.r, true)
  }
}
export function drawOthrys(c, w, z, ox, oy, unit, big) {
  c.save()
  c.translate(ox, oy)
  c.scale(unit, unit)
  if (z) chamber(c, w, z)
  else outside(c, w, big)
  c.restore()
}
const titles = [
  'Railway',
  'Scale',
  'Stones',
  'Forge',
  'Exit',
  'Anvil',
  'Stamp',
  'Turn',
  'Gauge',
  'Tracing',
  'Axis',
  'Exit',
  'Axle',
  'Wind',
  'Lock',
  'Express',
  'Express',
  'Chart',
  'Gallery',
  'Yrsa',
  'Press',
  'Die',
  'Winch',
  'Lock',
]
const districts = [
  [[0, 1, 2, 15], 'Chalkhaven'],
  [[3], 'Falling Forge'],
  [[18], 'Gallery'],
  [[8, 9, 16], 'Redwatch'],
  [[10, 17], 'Broken Axis'],
]
export function ridgePlaces(w, p, big) {
  const z = othrysZone(p.x),
    macro = big && !z,
    next = ridgeTask(w, p).i
  const stops = macro
    ? districts.map(([ids]) => stations[ids.includes(next) ? next : ids[0]])
    : stations.filter((r) => r.zone === z && (big || r.i === next || Math.hypot(p.x - r.x, p.z - r.z) < 18))
  const pins = stops.map((r, j) => {
    const { i } = r
    const side = macro ? (j % 2 ? 1 : -1) : r.x < othrysCenters[z] ? -1 : 1
    return {
      ...r,
      name: macro && next !== i ? districts[j][1] : titles[i],
      kind: [0, 4, 11, 15, 16].includes(i) ? 'exit' : i === 1 || i === 8 ? 'village' : 'seal',
      labelSize: macro ? 0.033 : undefined,
      label: macro ? [side * 9, 0] : [5, 12].includes(i) ? [0, 2.4] : [side * 3.2, 0],
      accent: i === next ? '#ffde81' : i === 18 ? '#8ff5d7' : '#ffc694',
    }
  })
  const boss = z && othrysLord(w, z)
  if (boss)
    pins.push({
      ...boss,
      name: z === 1 ? 'Inara' : 'Kharon',
      kind: 'boss',
      accent: '#ff8a75',
      label: [0, -1.7],
    })
  return pins
}
