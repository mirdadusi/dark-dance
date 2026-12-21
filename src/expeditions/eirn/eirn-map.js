import { EIRN, ports, shoreWidth, tideLevel } from './eirn-plan.js'
import { cottages, hulks, beacon } from './eirn-obstacles.js'
import { eirnTask } from './eirn-ui.js'
import { bride } from './eirn.js'

export function drawCoast(ctx, w, ox, oy, unit) {
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(unit, unit)
  const path = (color, points, weight = 0.36, fill) => {
    ctx.beginPath()
    for (const [x, z] of points) ctx.lineTo(x, z)
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.stroke()
  }
  const sea = tideLevel(w.time)
  for (const d of [14, 8, 4, 0]) {
    const points = []
    for (let i = 0; i < 148; i++) {
      const z = 65 - i,
        width = shoreWidth(z) + d
      points.push([width, z])
      points.unshift([-width, z])
    }
    path(d ? '#6599a643' : '#d7bc88', points, 0.28, d ? '#3a889229' : '#41463a')
  }
  for (const sign of [-1, 1]) {
    const shore = []
    for (let i = 0; i <= 55; i++) {
      const z = 25 - i
      const edge = sign * (6.5 + 2.5 * Math.sin(i / 6) + 1.8 * Math.sin(i / 3) + 2 * (0.6 - sea))
      shore.unshift([edge, z])
      shore.push([sign * shoreWidth(z), z])
    }
    path('#8dafaa80', shore, 0.19, sea > 0.2 ? '#235969' : '#536256')
  }
  ctx.fillStyle = '#13202a'
  ctx.strokeStyle = '#ccbc86'
  ctx.lineWidth = 0.47
  ctx.fillRect(-16, -81, 32, 37)
  ctx.strokeRect(-16, -81, 32, 37)
  if (w.eirn.fighting && w.eirn.surge <= 2.5) {
    ctx.fillStyle = w.eirn.surge > 0 ? '#ab663b' : '#298992'
    ctx.fillRect(-16 + w.eirn.lane * 10.67, -81, 10.67, 37)
  }
  for (const { x, z, w: width, d, facing } of cottages) {
    const [a, b] = facing % 2 ? [d, width] : [width, d]
    ctx.fillStyle = '#675346'
    ctx.fillRect(x - a / 2, z - b / 2, a, b)
    ctx.strokeRect(x - a / 2, z - b / 2, a, b)
  }
  for (const { x, z, width, length, yaw } of hulks) {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(yaw)
    const b = width * 0.47,
      k = length * 0.48
    path(
      '#d7ba82',
      [
        [0, -k],
        [-b, -k * 0.4],
        [-b, k],
        [b, k],
        [b, -k * 0.4],
      ],
      0.26,
      '#342b29',
    )
    path(
      '#d7ba82',
      [
        [0, -k * 0.75],
        [0, k * 0.73],
      ],
      0.26,
    )
    ctx.restore()
  }
  ctx.setLineDash([1.7, 0.85])
  path(
    '#d7b87f',
    [
      [0, 62],
      [0, -47],
    ],
    0.67,
  )
  for (const { x, z } of ports.slice(2, 7))
    path(
      '#c7af78',
      [
        [0, z],
        [x - EIRN, z],
      ],
      0.45,
    )
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(beacon.x, beacon.z, 2.4, 0, Math.PI * 2)
  ctx.fillStyle = '#e7c476'
  ctx.fill()
  ctx.restore()
}
import { cutter } from '../selka/selka-plan.js'
export function coastalPlaces(w, p, big) {
  const goal = eirnTask(w, p).i,
    boss = bride(w)
  const names = [
    'Ferry',
    'Linn',
    'Skiff',
    'Maera',
    'West winch',
    'Keel winch',
    'East winch',
    'Flagship',
    'Altar',
    'West',
    'North',
    'East',
  ]
  const result = []
  for (const v of ports) {
    const i = v.i
    if (!big && i !== goal && Math.hypot(p.x - v.x, p.z - v.z) > 13) continue
    const target = i === goal
    result.push({
      ...v,
      name: names[i],
      kind: i === 0 ? 'exit' : i === 1 || i === 3 ? 'village' : 'seal',
      label: i === 5 ? [-5, 0] : [v.x < EIRN ? -4.1 : v.x > EIRN ? 4.1 : 3.9, 0],
      done: i >= 4 && i <= 6 && w.eirn.mask & (1 << (i - 4)),
      accent: target ? '#ffda79' : '#a2dacc',
    })
  }
  if (big || Math.hypot(p.x-cutter.x,p.z-cutter.z)<16)
    result.push({...cutter,name:'Selka',kind:'exit',label:[3.8,0],accent:'#a9efc3'})
  if (boss) result.push({ ...boss, name: 'Vessa', kind: 'boss', accent: '#ff8a75', label: [0, 1.72] })
  return result
}
