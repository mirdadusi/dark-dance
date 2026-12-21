import { cage } from '../dhoram/dhoram-plan.js'
import { stops, sunCenters, orsavaZone } from './orsava-plan.js'
import { desertWidth, hallWidth, market, terraces, shadowRoute } from './orsava-obstacles.js'
import { sunTask } from './orsava-ui.js'
import { sunLord } from './orsava.js'

export function drawSun(ctx, w, zone, ox, oy, unit) {
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(unit, unit)
  const { kiln, court } = w.orsava
  const outline = (points, color, width, fill) => {
    ctx.beginPath()
    for (const [x, z] of points) ctx.lineTo(x, z)
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  const gold = '#e3b574'
  const glass = '#8ededd'
  for (const d of [6, 3, 0]) {
    const points = []
    for (let z = zone ? -65 : -79; z <= (zone ? 26 : 79); z++) {
      const width = (zone ? hallWidth(zone, z) : desertWidth(z)) + d
      points.push([width, z])
      points.unshift([-width, z])
    }
    outline(points, d ? '#c2976238' : gold, 0.42, d ? '#af865312' : ['#67452f', '#173440', '#41242d'][zone])
  }
  if (!zone) {
    for (const [x, z, width, depth] of [...market, ...terraces]) {
      ctx.lineWidth = 0.4
      ctx.fillStyle = z > 0 ? '#281d19' : '#102e36'
      ctx.strokeStyle = z > 0 ? gold : glass
      ctx.fillRect(x - width / 2, z - depth / 2, width, depth)
      ctx.strokeRect(x - width / 2, z - depth / 2, width, depth)
    }
    const shade = Array.from({ length: 49 }, (_, i) => [shadowRoute(i - 24, w.time), i - 24])
    outline(shade, '#1d303bc2', 8)
    outline(shade, glass, 0.44)
    ctx.setLineDash([2.1, 1.3])
    outline([[0, 73], [0, 51], [-6, 51], [0, 51], [0, 24], ...shade.reverse(), [0, -54]], gold, 0.74)
    outline(
      [
        [-24, -57],
        [24, -57],
      ],
      gold,
      0.74,
    )
  } else {
    ctx.beginPath()
    ctx.arc(0, -43, 18, 0, Math.PI * 2)
    ctx.strokeStyle = zone === 1 ? glass : gold
    ctx.lineWidth = 0.48
    ctx.stroke()
    ctx.setLineDash([1.5, 1.25])
    outline(
      [
        [0, 22],
        [0, -34],
      ],
      gold,
      0.4,
    )
    if (zone === 1) {
      for (let i = 0; i < 2; i++)
        outline(
          [
            [i === 0 ? -9 : 9, -19],
            [0, -34],
          ],
          w.orsava.mirrors[i] === 2 ? glass : '#998979',
          0.66,
        )
      if (kiln.echo > 0) {
        ctx.fillStyle = '#ff74647a'
        ctx.fillRect((kiln.lane - 1) * 10 - 5, -60, 10, 36)
      }
    } else if (court.turn > 0) {
      outline(
        [
          [court.anchor ? 10 : -10, -41],
          [0, -43],
        ],
        court.held ? glass : gold,
        1.15,
      )
    }
  }
  ctx.restore()
}

const names = [
  'Barge',
  'Iven',
  'Nima',
  'Sada',
  'Kiln',
  'Exit',
  'West',
  'East',
  'Lock',
  'Court',
  'Exit',
  'Cage',
  'West',
  'East',
]
export function sunPlaces(w, p, big) {
  const zone = orsavaZone(p.x),
    next = sunTask(w, p).i
  const spots = []
  stops.forEach((v, i) => {
    if (v.zone !== zone || (!big && i !== next && Math.hypot(p.x - v.x, p.z - v.z) > 13)) return
    const u = v.x - sunCenters[zone]
    const done = (i === 6 || i === 7) && w.orsava.mirrors[i - 6] === 2
    spots.push({
      ...v,
      name: names[i],
      kind: [0, 5, 10].includes(i) ? 'exit' : i <= 3 ? 'village' : 'seal',
      label: [u < 0 ? -3.2 : 3.2, 0],
      done,
      accent: next === i ? '#ffda79' : '#abded7',
    })
  })
  if(!zone && (big || Math.hypot(p.x-cage.x,p.z-cage.z)<14))
    spots.push({...cage, name:'Dhoram',kind:'exit',label:[3.65,0],accent:'#ffc47b'})
  const boss = zone && sunLord(w, zone)
  if (boss)
    spots.push({
      ...boss,
      name: zone === 1 ? 'Many-Faced' : 'Azra',
      kind: 'boss',
      accent: '#ff8a75',
      label: [0, -1.72],
    })
  return spots
}
