import { chart } from '../othrys/othrys-plan.js'
import { ferry } from '../avara/avara-plan.js'
import { LETHRA, dials, lethraZone, lethraCenters, eclipseAt } from './lethra-plan.js'
import { lethraWidth, lethraLots, stairGap, bridgeCenters } from './lethra-obstacles.js'
import { lethraFight, lethraLord } from './lethra.js'
import { lunarTask } from './lethra-ui.js'

const tau = 2 * Math.PI
function ring(ctx, x, z, r, color, width) {
  ctx.beginPath()
  ctx.arc(x, z, r, 0, tau)
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke()
}
function orbit(ctx, time) {
  // An astrolabe around the route. The bright arc marks the final forty seconds.
  const e = eclipseAt(time)
  ring(ctx, 0, 0, 584, '#708ba536', 2)
  ring(ctx, 0, 0, 557, '#d7c7a048', 2)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * tau,
      r = i % 5 ? 568 : 546
    const x = Math.sin(a),
      z = -Math.cos(a)
    ctx.beginPath()
    ctx.moveTo(x * r, z * r)
    ctx.lineTo(x * 584, z * 584)
    ctx.lineWidth = i % 5 ? 2 : 4
    ctx.strokeStyle = i % 5 ? '#b4d7f44d' : '#edce958a'
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 584, (140 / 180 - 0.25) * tau, -tau / 4)
  ctx.strokeStyle = '#e2b875'
  ctx.lineWidth = 6
  ctx.stroke()
  const a = (tau * e.t) / 180
  ring(ctx, 584 * Math.sin(a), -584 * Math.cos(a), 20, '#fff2c6', 8)
}

export function drawLethra(ctx, w, zone, ox, oy, unit, big) {
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(unit, unit)
  if (!zone && big) orbit(ctx, w.time)
  // On the radar only sample the part of the plateau inside the viewport.
  const reach = 20
  const first = zone
    ? -64
    : big
    ? -700
    : Math.max(-700, Math.floor((ctx.canvas.height / 2 - oy) / unit - reach))
  const last = zone ? 27 : big ? 700 : Math.min(700, Math.ceil((ctx.canvas.height / 2 - oy) / unit + reach))
  const stride = big && !zone ? 4 : 1
  ctx.beginPath()
  for (let z = first; z <= last; z += stride) ctx.lineTo(lethraWidth(zone, z), z)
  for (let z = last; z >= first; z -= stride) ctx.lineTo(-lethraWidth(zone, z), z)
  ctx.closePath()
  const ground = ctx.createLinearGradient(-34, 0, 34, 0)
  ground.addColorStop(0, '#2c4156')
  ground.addColorStop(0.55, zone === 2 ? '#69534d' : '#657c8b')
  ground.addColorStop(1, '#24374b')
  ctx.fillStyle = ground
  ctx.fill()
  ctx.strokeStyle = '#c9d6c6'
  ctx.lineWidth = big && !zone ? 3 : 0.34
  ctx.stroke()
  ctx.clip()
  if (!zone) {
    ctx.fillStyle = '#edd294'
    ctx.fillRect(-1.3, -671, 2.6, 1343)
    for (const z of bridgeCenters) {
      for (const s of [-1, 1]) ctx.fillRect(s * 7 - 0.45, z - 41, 0.9, 82)
    }
    ctx.fillStyle = '#152438'
    for (const [x, z, width, depth] of lethraLots) ctx.fillRect(x - width / 2, z - depth / 2, width, depth)
    for (const i of [1, 2, 3, 8, 9, 10, 17]) {
      const { x, z } = dials[i]
      ctx.fillStyle = '#edd294'
      ctx.fillRect(Math.min(0, x - LETHRA), z - 0.75, Math.abs(x - LETHRA), 1.5)
    }
  } else {
    const fight = lethraFight(w, zone)
    if (zone === 1) {
      ctx.fillStyle = '#101b23'
      ctx.beginPath()
      for (let z = -12; z <= 12; z++) ctx.lineTo(stairGap(z), z)
      for (let z = 12; z >= -12; z--) ctx.lineTo(-stairGap(z), z)
      ctx.fill()
    } else {
      for (let i = 0; i < 6; i++)
        ring(ctx, 8 * Math.sin((i * tau) / 6), -42 + 8 * Math.cos((i * tau) / 6), 9, '#ffdea955', 0.24)
    }
    for (const r of [7, 18]) ring(ctx, 0, -42, r, '#e1cc9d', 0.25)
    if (fight.phase === 'warning') {
      ctx.fillStyle = '#ee504575'
      ctx.fillRect(zone === 1 ? -3 : -24, -64, 27, 44)
      ctx.fillStyle = '#65f1d41f'
      ctx.fillRect(zone === 1 ? -24 : 3, -64, 21, 44)
    }
  }
  ctx.restore()
}

const names = [
  'Skiff',
  'Dial',
  'Belfry',
  'Parallax',
  'Exit',
  'Lens',
  'Sun',
  'Moon',
  'Zenith',
  'Ring',
  'Crown',
  'Exit',
  'Dais',
  'West',
  'East',
  'Gate',
  'Gate',
  'Sundial',
]
const chapters = [[0, 1, 2, 15], [3], [8, 9, 16], [10, 17]]
export function lunarPlaces(w, p, big) {
  const z = lethraZone(p.x),
    next = lunarTask(w, p).i
  const spots = []
  // At full scale, draw one landmark per district. Keep the actual next stop
  // for the active district. The radar always uses individual coordinates.
  const district = big && !z ? chapters.map((ids) => (ids.includes(next) ? next : ids[0])) : null
  for (const pt of dials) {
    const i = pt.i
    if (pt.zone !== z || (district && !district.includes(i))) continue
    if (!big && i !== next && Math.hypot(p.x - pt.x, p.z - pt.z) > 14) continue
    const west = pt.x < lethraCenters[z]
    const short =
      district && i !== next ? { 0: 'Stillglass', 3: 'Parallax', 8: 'Halion', 10: 'Crown' }[i] : names[i]
    spots.push({
      ...pt,
      name: short,
      kind: [0, 4, 11, 15, 16].includes(i) ? 'exit' : i === 1 || i === 8 ? 'village' : 'seal',
      accent: i === next ? '#ffda79' : '#bddcff',
      labelSize: district ? 0.033 : undefined,
      label: district ? [west ? -5.9 : 5.9, 0] : [5, 12].includes(i) ? [0, 1.9] : [west ? -3.2 : 3.2, 0],
    })
  }
  if (!z && (big || Math.hypot(p.x - ferry.x, p.z - ferry.z) < 18))
    spots.push({
      ...ferry,
      name: 'Avara',
      kind: 'exit',
      label: big ? [-5.9, 1.35] : [-2.8, 0],
      labelSize: big ? 0.032 : undefined,
      accent: '#f2cd88',
    })
  if (!z && p.othrysQuest === 7 && (big || Math.hypot(p.x - chart.x, p.z - chart.z) < 18))
    spots.push({
      ...chart,
      name: 'Yrsa',
      kind: 'seal',
      label: big ? [7.5, 1.3] : [3, 0],
      labelSize: big ? 0.032 : undefined,
      accent: '#ffd889',
    })
  const boss = z && lethraLord(w, z)
  if (boss)
    spots.push({
      ...boss,
      name: z === 1 ? 'Mask' : 'Azra',
      kind: 'boss',
      accent: '#ff8a75',
      label: [0, -1.7],
    })
  return spots
}
