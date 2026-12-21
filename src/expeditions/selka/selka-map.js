import { reeds, selkaZone, selkaCenters, waterLevel } from './selka-plan.js'
import { selkaWidth, selkaLots } from './selka-obstacles.js'
import { selkaFight, selkaLord } from './selka.js'
import { riverTask } from './selka-ui.js'

export function drawSelka(ctx, w, zone, ox, oy, unit) {
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(unit, unit)
  const start = zone ? -64 : -175,
    end = zone ? 27 : 170
  const grad = ctx.createLinearGradient(0, start, 0, end)
  grad.addColorStop(0, zone === 1 ? '#5e4330' : '#355852')
  grad.addColorStop(0.54, zone ? '#243437' : '#193732')
  grad.addColorStop(1, '#13272c')
  ctx.beginPath()
  for (let z = start; z <= end; z += 1) ctx.lineTo(selkaWidth(zone, z), z)
  for (let z = end; z >= start; z -= 1) ctx.lineTo(-selkaWidth(zone, z), z)
  ctx.closePath()
  ctx.lineWidth = zone ? 0.52 : 1.55
  ctx.fillStyle = grad
  ctx.strokeStyle = '#a1ccae'
  ctx.fill()
  ctx.stroke()
  ctx.clip()
  if (!zone) {
    const depth = waterLevel(w.time)
    for (const s of [-1, 1]) {
      ctx.lineWidth = 7 + depth * 13
      ctx.strokeStyle = depth > 0.33 ? '#488b8e' : '#336774'
      ctx.beginPath()
      for (let z = -68; z < 100; z++) ctx.lineTo(s * (17 - depth * 3 + 1.6 * Math.cos(z * 0.13)), z)
      ctx.stroke()
    }
    ctx.lineWidth = 1.6
    ctx.strokeStyle = '#bba37d'
    for (const [x, z, b, d] of selkaLots) {
      ctx.fillStyle = '#102222'
      ctx.fillRect(x - b / 2, z - d / 2, b, d)
      ctx.strokeRect(x - b / 2, z - d / 2, b, d)
    }
    ctx.fillStyle = '#dfbf8090'
    ctx.fillRect(-2, -146, 4, 311)
    ctx.fillRect(-24, 40, 25, 4)
  } else {
    if (selkaFight(w, zone).phase === 'warning') {
      ctx.fillStyle = '#f3544490'
      if (zone === 1) ctx.fillRect(-5, -64, 10, 44)
      else for (const s of [-1, 1]) ctx.fillRect(s * 5, -64, s * 19, 44)
    }
    ctx.strokeStyle = '#ead69b7a'
    for (const r of [7, 15, 20]) {
      ctx.beginPath()
      ctx.arc(0, -42, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    for (const x of [-5, 5]) {
      ctx.fillStyle = '#f2d89b6e'
      ctx.fillRect(x, -64, 0.3, 44)
    }
  }
  ctx.restore()
}
const labels = [
  'Cutter',
  'Reedcross',
  'Winch',
  'Mill',
  'Exit',
  'Altar',
  'Inlet',
  'Drain',
  'Highweir',
  'Chart',
  'Vault',
  'Exit',
  'Shrine',
  'Ford',
  'Gate',
  'Lift',
  'Lift',
]
export function riverPlaces(w, p, big) {
  const zone = selkaZone(p.x),
    next = riverTask(w, p).i,
    spots = []
  for (const v of reeds) {
    const i = v.i
    if (v.zone !== zone || (!big && i !== next && Math.hypot(p.x - v.x, p.z - v.z) > 13)) continue
    if ((i === 15 || i === 16) && next !== i) continue
    const u = v.x - selkaCenters[zone]
    spots.push({
      ...v,
      name: labels[i],
      kind: [0, 4, 11].includes(i) ? 'exit' : i === 1 || i === 8 ? 'village' : 'seal',
      label: i === 5 || i === 12 ? [0, 1.8] : [u < 0 ? -3.2 : 3.2, 0],
      accent: i === next ? '#ffda79' : '#a8e7d6',
    })
  }
  const boss = zone && selkaLord(w, zone)
  if (boss)
    spots.push({
      ...boss,
      name: zone === 1 ? 'Vessa' : 'Hadrun',
      kind: 'boss',
      accent: '#ff8a75',
      label: [0, -1.7],
    })
  return spots
}
