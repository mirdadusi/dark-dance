import { rail } from '../othrys/othrys-plan.js'
import { mirethZone, mirethCenters, roots, beds, rooted, falsePool, fogAt } from './mireth-plan.js'
import { cityCuts, cityPiers, crosslinks, mirethLots, mirethWidth } from './mireth-obstacles.js'
import { mirethLord, mirethFight } from './mireth.js'
import { orchardTask } from './mireth-ui.js'

function canopy(c, time) {
  // An inverted crown on the full chart. Long veins run down towards the
  // submerged streets. Use fixed positions so the map never swims under a tap.
  c.save()
  const f = fogAt(time)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    for (let i = 0; i < 15; i++) {
      const h = -598 + i * 84,
        x = 72 + 40 * (i % 4)
      c.strokeStyle = f.fog ? '#79ba9a5c' : '#588b7848'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(6, h - 117)
      c.bezierCurveTo(51, h - 6, x + 28, h - 183, x + 113, h + 163)
      c.stroke()
      for (let j = 0; j < 4; j++) {
        c.beginPath()
        const u = x + 53 + j * 14,
          z = h + 10 + j * 35
        c.moveTo(u, z)
        c.bezierCurveTo(u + 15, z - 21, u + 81, z + 1, u + 108, z + 31)
        c.quadraticCurveTo(u + 65, z + 48, u, z)
        c.fillStyle = j % 2 ? '#37655843' : '#5f91502d'
        c.fill()
        c.stroke()
      }
    }
    c.restore()
  }
  c.restore()
}
export function drawMireth(c, w, z, ox, oy, unit, big) {
  c.save()
  c.translate(ox, oy)
  c.scale(unit, unit)
  if (!z) {
    if (big) canopy(c, w.time)
    c.fillStyle = '#164447'
    c.fillRect(-21, -680, 42, 1360)
    c.fillStyle = '#956b40'
    c.fillRect(-14.35, -680, 4.7, 1360)
    c.fillStyle = '#54805b'
    c.fillRect(9.65, -680, 4.7, 1360)
    c.fillStyle = '#96764c'
    c.fillRect(-4.65, -680, 9.3, 1360)
    for (const a of crosslinks) c.fillRect(-14, a - 3.55, 28, 7.1)
    for (const [a, b, width] of cityPiers) {
      c.fillStyle = '#5e755b'
      c.fillRect(-width, a, width * 2, b - a)
      c.lineWidth = big ? 2 : 0.3
      c.strokeStyle = '#c9bb83'
      c.strokeRect(-width, a, width * 2, b - a)
    }
    c.fillStyle = '#164447'
    for (const [x, v, a, b] of cityCuts) c.fillRect(x - a, v - b, 2 * a, 2 * b)
    c.fillStyle = '#142d31'
    for (const [x, v, a, b] of mirethLots) c.fillRect(x - a / 2, v - b / 2, a, b)
    c.fillStyle = '#edcf8b'
    c.fillRect(-0.73, -663, 1.46, 1326)
    for (let a = -640; a <= 640; a += 20) c.fillRect(-12.6, a, 1.2, 1.5)
  } else {
    c.beginPath()
    for (let k = -64; k <= 27; k++) c.lineTo(mirethWidth(z, k), k)
    for (let k = 27; k >= -64; k--) c.lineTo(-mirethWidth(z, k), k)
    c.closePath()
    c.fillStyle = '#29534d'
    c.fill()
    c.strokeStyle = '#a5d9bb'
    c.lineWidth = 0.25
    c.stroke()
    const warning = mirethFight(w, z).phase === 'warning'
    c.fillStyle = warning ? '#a63536' : '#1a3238'
    c.fillRect(-24, -64, 48, 44)
    c.fillStyle = warning ? '#8bffcc' : '#45846b'
    if (z === 1) {
      for (const pool of [rooted, falsePool]) {
        c.beginPath()
        c.arc(pool.u, pool.z, pool.r, 0, Math.PI * 2)
        if (pool === rooted) c.fill()
        c.stroke()
      }
    } else for (const b of beds) c.fillRect(b.u - b.halfX, b.z - b.halfZ, b.halfX * 2, b.halfZ * 2)
  }
  c.restore()
}
const titles = [
  'Barge',
  'Register',
  'Mill',
  'Grove',
  'Exit',
  'Pool',
  'Lamp',
  'Veil',
  'Bench',
  'Scar',
  'Nursery',
  'Exit',
  'Throne',
  'Cut',
  'Bind',
  'Ferry',
  'Ferry',
  'Seed',
  'Steps',
  'Switch',
  'Lamp',
  'Veil',
  'Cut',
  'Bind',
  'Canopy',
  'Canal',
]
const groups = [
  [0, 1, 2, 18, 15],
  [3, 24, 25],
  [8, 9, 16, 19],
  [10, 17],
]
const towns = ['Iverfen', 'Inverted Grove', 'Yewbridge', 'Royal Nursery']
export function orchardPlaces(w, p, big) {
  const z = mirethZone(p.x),
    macro = big && !z,
    next = orchardTask(w, p).i
  const stops = macro
    ? groups.map((ids) => roots[ids.includes(next) ? next : ids[0]])
    : roots.filter((r) => r.zone === z && (big || r.i === next || Math.hypot(p.x - r.x, p.z - r.z) < 18))
  const pins = stops.map((r, j) => {
    const { i } = r
    const side = macro ? (j % 2 ? 1 : -1) : r.x < mirethCenters[z] ? -1 : 1
    const lit = (i === 2 && p.lamps & 1) || (i === 18 && p.lamps & 2)
    return {
      ...r,
      name: macro && next !== i ? towns[j] : titles[i],
      kind: [0, 4, 11, 15, 16].includes(i) ? 'exit' : i === 1 || i === 8 ? 'village' : 'seal',
      labelSize: macro ? 0.033 : undefined,
      label: macro ? [side * 9, 0] : [5, 12].includes(i) ? [0, 2.4] : [side * 3.2, 0],
      accent: i === next ? '#ffda80' : lit ? '#ffecc0' : '#a4edd3',
    }
  })
  if (!z && (big || Math.hypot(p.x - rail.x, p.z - rail.z) < 20))
    pins.push({
      ...rail,
      kind: 'exit',
      name: big ? 'Othrys' : 'Railway',
      labelSize: big ? 0.032 : undefined,
      label: big ? [8, 0] : [3, 0],
      accent: '#ffc289',
    })
  const boss = z && mirethLord(w, z)
  if (boss)
    pins.push({
      ...boss,
      name: z === 1 ? 'Liora' : 'Orren',
      kind: 'boss',
      accent: '#ff8a75',
      label: [0, -1.7],
    })
  return pins
}
