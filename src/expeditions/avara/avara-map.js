import { barge } from '../mireth/mireth-plan.js'
import { AVARA, avaraCenters, avaraZone, lines, alarmBounds, windAt } from './avara-plan.js'
import { avaraWidth, avaraLots, wrecks, shelters } from './avara-obstacles.js'
import { avaraFight, avaraLord } from './avara.js'
import { windTask } from './avara-ui.js'

// A chart of a long, narrow route has spare space at either side.
// Use it for wind streamlines that meet above the lift, like the pennants.
function streamlines(ctx, time) {
  const wind = windAt(time)
  ctx.save()
  ctx.lineWidth = 2
  for (let k = -8; k <= 8; k++) {
    const x = k * 43
    if (!k) continue
    ctx.beginPath()
    ctx.moveTo(x * 1.6, -735)
    ctx.bezierCurveTo(x * 2 + 160, -510, x - 210, -272, x * 0.55, -20)
    ctx.bezierCurveTo(x + 215, 155, x * 2 - 195, 431, x * 1.7, 735)
    ctx.strokeStyle = wind.gust ? '#aaf4dd44' : '#d7aa593b'
    ctx.stroke()
  }
  ctx.strokeStyle = wind.warning ? '#fff' : wind.gust ? '#92ffe5' : '#eec582'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-145, -20)
  ctx.lineTo(0, -95)
  ctx.lineTo(145, -20)
  ctx.lineTo(0, 55)
  ctx.closePath()
  ctx.stroke()
  ctx.restore()
}

export function drawAvara(c, w, z, ox, oy, unit, big) {
  c.save()
  c.translate(ox, oy)
  c.scale(unit, unit)
  if (big && !z) streamlines(c, w.time)
  const middle = (c.canvas.height / 2 - oy) / unit
  const start = z ? -64 : big ? -700 : Math.max(-700, Math.floor(middle - 28))
  const end = z ? 27 : big ? 700 : Math.min(700, Math.ceil(middle + 28))
  const stride = big && !z ? 4 : 1
  c.beginPath()
  for (let v = start; v <= end; v += stride) c.lineTo(avaraWidth(z, v), v)
  for (let v = end; v >= start; v -= stride) c.lineTo(-avaraWidth(z, v), v)
  c.closePath()
  const ground = c.createLinearGradient(-34, 0, 34, 0)
  ground.addColorStop(0, z ? '#28242a' : '#50422b')
  ground.addColorStop(0.52, z === 1 ? '#5e6462' : z === 2 ? '#885744' : '#997243')
  ground.addColorStop(1, z ? '#3e2d22' : '#716735')
  c.fillStyle = ground
  c.fill()
  c.lineWidth = big && !z ? 3 : 0.33
  c.strokeStyle = '#e7c889'
  c.stroke()
  c.clip()
  if (!z) {
    c.fillStyle = '#efe0a5'
    c.fillRect(-1.5, -672, 3, 1345)
    for (const p of lines) {
      if (p.zone || p.z < start || p.z > end) continue
      c.fillRect(Math.min(0, p.x - AVARA), p.z - 0.8, Math.abs(p.x - AVARA), 1.6)
    }
    for (const v of shelters) {
      c.fillStyle = '#4b2c21'
      for (const s of [-1, 1]) c.fillRect(s * 5 - 0.75, v - 12, 1.5, 24)
    }
    c.fillStyle = '#30251f'
    for (const [x, v, a, b] of avaraLots)
      if (v > start - b && v < end + b) c.fillRect(x - a / 2, v - b / 2, a, b)
    for (const [x, v] of wrecks) {
      c.beginPath()
      c.ellipse(x, v, 3.8, 10, 0, 0, Math.PI * 2)
      c.fill()
    }
    if (windAt(w.time).gust) {
      c.fillStyle = '#ace6da'
      for (let v = -84; v <= 44; v += 7) c.fillRect(-1, v, 2, 3)
    }
  } else {
    c.fillStyle = '#241b20'
    c.fillRect(-0.9, -15, 1.8, 24)
    for (const x of [-4, 4]) {
      c.fillStyle = '#e5c27b'
      c.fillRect(x - 1, -35, 2, 57)
    }
    const f = avaraFight(w, z)
    c.fillStyle = '#77e8ca45'
    c.fillRect(-24, -64, 48, 44)
    c.fillStyle = f.phase === 'warning' ? '#ff3e42d4' : '#31191ba9'
    for (const [u, width] of alarmBounds(z)) c.fillRect(u - width / 2, -64, width, 44)
    c.strokeStyle = '#ffe5af'
    c.lineWidth = 0.21
    c.beginPath()
    c.arc(0, -42, 15, 0, Math.PI * 2)
    c.stroke()
  }
  c.restore()
}

const names = [
  'Ferry',
  'Chart',
  'Winch',
  'Sky Gaol',
  'Exit',
  'Deck',
  'Lower',
  'Brake',
  'Loom',
  'Lines',
  'Basilica',
  'Exit',
  'Choir',
  'Port',
  'Starboard',
  'Car',
  'Car',
  'Tracing',
  'North',
  'South',
  'Cage',
  'Brake',
  'Port',
  'Starboard',
]
const groups = [[0, 1, 2, 15], [3], [18, 19], [8, 9, 16], [10, 17]]
const districts = ['Kestrel Rise', 'Sky Gaol', 'The Ravine', 'Tarnholt', 'Basilica']
export function windPlaces(w, p, big) {
  const z = avaraZone(p.x),
    next = windTask(w, p).i
  const stops =
    big && !z
      ? groups.map((ids) => lines[ids.includes(next) ? next : ids[0]])
      : lines.filter((v) => v.zone === z && (big || v.i === next || Math.hypot(p.x - v.x, p.z - v.z) < 17))
  const spots = stops.map((v, k) => {
    const i = v.i,
      macro = big && !z
    const sign = macro ? (k % 2 ? 1 : -1) : v.x < avaraCenters[z] ? -1 : 1
    const name = macro && i !== next ? districts[k] : names[i]
    return {
      ...v,
      name,
      kind: [0, 4, 11, 15, 16, 18, 19].includes(i) ? 'exit' : i === 1 || i === 8 ? 'village' : 'seal',
      accent: i === next ? '#ffdc76' : '#bde4da',
      labelSize: macro ? 0.033 : undefined,
      label: macro ? [sign * 6, 0] : [5, 12].includes(i) ? [0, 2.4] : [sign * 3.2, 0],
    }
  })
  if (!z && (!big || p.z < 0))
    spots.push({
      ...barge,
      name: big ? 'Mireth' : 'Reed pier',
      kind: 'exit',
      label: big ? [-9, 0] : [-3, 0],
      labelSize: big ? 0.032 : undefined,
      accent: '#8deec2',
    })
  const boss = z && avaraLord(w, z)
  if (boss)
    spots.push({
      ...boss,
      name: z === 1 ? 'Varro' : 'Vesper',
      kind: 'boss',
      accent: '#ff8a75',
      label: [0, -1.7],
    })
  return spots
}
