import { bells, dhoramCenters, dhoramZone, stormAt, stormSpans } from './dhoram-plan.js'
import { dhoramWidth, dhoramLots } from './dhoram-obstacles.js'
import { dhoramFight, dhoramLord } from './dhoram.js'
import { ironTask } from './dhoram-ui.js'

export function drawDhoram(ctx, w, zone, ox, oy, unit) {
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(unit, unit)
  const start = zone ? -64 : -320,
    end = zone ? 27 : 320
  const shade = ctx.createLinearGradient(0, start, 0, end)
  shade.addColorStop(0, zone === 1 ? '#465468' : '#793621')
  shade.addColorStop(0.47, '#382e30')
  shade.addColorStop(1, '#222b31')
  ctx.beginPath()
  for (let z = start; z <= end; z++) ctx.lineTo(dhoramWidth(zone, z), z)
  for (let z = end; z >= start; z--) ctx.lineTo(-dhoramWidth(zone, z), z)
  ctx.closePath()
  ctx.fillStyle = shade
  ctx.lineWidth = zone ? 0.46 : 1.75
  ctx.strokeStyle = '#e3b078'
  ctx.fill()
  ctx.stroke()
  ctx.clip()
  if (!zone) {
    ctx.fillStyle = '#191920'
    ctx.strokeStyle = '#bf986f'
    for (const [x, z, b, d] of dhoramLots) {
      ctx.fillRect(x - b / 2, z - d / 2, b, d)
      ctx.strokeRect(x - b / 2, z - d / 2, b, d)
    }
    ctx.fillStyle = '#dfa36799'
    ctx.fillRect(-2, -277, 4, 577)
    ctx.fillRect(-23, 101, 25, 4)
    ctx.fillRect(0, -278, 24, 4)
    const storm = stormAt(w.time)
    for (const z of stormSpans) {
      const next = z === storm.z
      ctx.fillStyle = next && storm.warning ? '#ff6745' : next ? '#ffcd81' : '#90745e'
      ctx.fillRect(-5, z - 15, 10, 30)
      ctx.fillStyle = '#81beb1'
      for (const x of [-8, 5]) ctx.fillRect(x, z - 15, 3, 30)
      ctx.fillStyle = '#291e1a'
      for (let d = -14; d < 15; d += 3) ctx.fillRect(-5, z + d, 10, 0.57)
    }
  } else {
    const f = dhoramFight(w, zone)
    ctx.fillStyle = f.phase === 'warning' ? '#ff341597' : '#db80552b'
    if (zone === 1) ctx.fillRect(-3, -64, 27, 44)
    else for (const x of [-14, 0, 14]) ctx.fillRect(x - 3, -64, 6, 44)
    ctx.strokeStyle = '#d5b69086'
    for (const r of [7, 15, 20]) {
      ctx.beginPath()
      ctx.arc(0, -42, r, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  ctx.restore()
}

const names = [
  'Veyra',
  'Karstwatch',
  'Cable',
  'Choir',
  'Exit',
  'Organ',
  'Low',
  'High',
  'Garn Hold',
  'Fork',
  'Crucible',
  'Exit',
  'Mould',
  'Quench',
  'Vent',
  'Lift',
  'Lift',
]
export function ironPlaces(w, p, big) {
  const z = dhoramZone(p.x),
    next = ironTask(w, p).i
  const spots = []
  for (const v of bells) {
    const i = v.i
    if (v.zone !== z || (!big && i !== next && Math.hypot(p.x - v.x, p.z - v.z) > 13)) continue
    if ((i === 15 || i === 16) && next !== i) continue
    const u = v.x - dhoramCenters[z]
    spots.push({
      ...v,
      name: names[i],
      kind: [0, 4, 11].includes(i) ? 'exit' : i === 1 || i === 8 ? 'village' : 'seal',
      label: i === 5 || i === 12 ? [0, 1.8] : [u < 0 ? -3.7 : 3.7, 0],
      accent: i === next ? '#ffda79' : '#e6b9a2',
    })
  }
  const boss = z && dhoramLord(w, z)
  if (boss)
    spots.push({
      ...boss,
      name: z === 1 ? 'Cantor' : 'Inara',
      kind: 'boss',
      accent: '#ff8a75',
      label: [0, -1.7],
    })
  return spots
}
