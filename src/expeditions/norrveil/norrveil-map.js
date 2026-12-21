import { skiff } from '../lethra/lethra-plan.js'
import { beacons, northZone, northCenters } from './norrveil-plan.js'
import { fjordWidth, abbeyWidth, northLots, hummocks } from './norrveil-obstacles.js'
import { northLord, GLYPHS } from './norrveil.js'
import { encounter } from './norrveil-encounters.js'
import { northTask } from './norrveil-ui.js'

export function drawNorth(ctx, w, zone, ox, oy, unit) {
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(unit, unit)
  const start = zone ? -65 : -86,
    end = zone ? 26 : 83
  const width = (z) => (zone ? abbeyWidth(zone, z) : fjordWidth(z))
  const colors = ctx.createLinearGradient(0, start, 0, end)
  colors.addColorStop(0, zone === 2 ? '#191f44' : '#1b3853')
  colors.addColorStop(0.5, zone ? '#25354c' : '#3c697f')
  colors.addColorStop(1, '#0e2938')
  for (const d of [6, 3, 0]) {
    ctx.beginPath()
    for (let z = start; z <= end; z++) ctx.lineTo(width(z) + d, z)
    for (let z = end; z >= start; z--) ctx.lineTo(-width(z) - d, z)
    ctx.closePath()
    ctx.fillStyle = d ? '#aacff318' : colors
    ctx.strokeStyle = d ? '#b4e6ff35' : '#9bcad9'
    ctx.lineWidth = 0.36
    ctx.fill()
    ctx.stroke()
  }
  ctx.clip()
  if (zone) {
    const fight = encounter(w, zone)
    const danger = ['chord', 'wake', 'dive'].includes(fight.phase)
    if (danger) {
      ctx.fillStyle = fight.phase === 'dive' ? '#0c1029' : '#e6635d73'
      ctx.fillRect(fight.lane * 16 - 24, start, 16, 41)
    }
    ctx.lineWidth = 0.25
    ctx.fillStyle = '#cee1ff50'
    for (const x of [-8, 8]) ctx.fillRect(x - 0.1, start, 0.2, 41)
    for (const [x, z, r] of [
      [0, -45, 15],
      [0, -45, 12],
      [0, -45, 4],
      [0, -17, 12],
    ]) {
      ctx.beginPath()
      ctx.arc(x, z, r, 0, Math.PI * 2)
      ctx.strokeStyle = '#c8e8ff68'
      ctx.stroke()
    }
    if (zone === 2) {
      ctx.beginPath()
      for (const pt of beacons.slice(12, 16)) ctx.lineTo(pt.x - northCenters[2], pt.z)
      ctx.setLineDash([1.2, 1.3])
      ctx.strokeStyle = '#ffdc90'
      ctx.stroke()
    }
  } else {
    for (const [x, z, a, b] of northLots) {
      ctx.fillStyle = '#102236'
      ctx.strokeStyle = z > 0 ? '#d7c299' : '#8bd2ef'
      ctx.fillRect(x - a / 2, z - b / 2, a, b)
      ctx.strokeRect(x - a / 2, z - b / 2, a, b)
    }
    for (const [x, z] of hummocks) {
      ctx.fillStyle = '#c6f7ff44'
      ctx.beginPath()
      ctx.moveTo(x - 3, z)
      ctx.lineTo(x, z - 3)
      ctx.lineTo(x + 2, z + 2)
      ctx.lineTo(x - 2, z + 1)
      ctx.fill()
    }
  }
  ctx.restore()
}
const labels = [
  'Pier',
  'Yrsa',
  'Star',
  'Torven',
  'Abbey',
  'Exit',
  'Moon',
  'Star',
  'Sun',
  'Choir',
  'Meridian',
  'Exit',
  'Shore',
  'Drift',
  'North',
  'Well',
]
export function northPlaces(w, p, big) {
  const zone = northZone(p.x),
    next = northTask(w, p).i
  const spots = []
  beacons.forEach((v, i) => {
    if (v.zone !== zone || (!big && i !== next && Math.hypot(p.x - v.x, p.z - v.z) > 13)) return
    const u = v.x - northCenters[zone]
    const done = GLYPHS.includes(i) && GLYPHS.indexOf(i) < w.norrveil.organ
    spots.push({
      ...v,
      name: labels[i],
      kind: [0, 5, 11].includes(i) ? 'exit' : i === 1 || i === 3 ? 'village' : 'seal',
      label: i === 7 ? [0, 1.9] : [u < 0 ? -3.2 : 3.2, 0],
      done,
      accent: i === next ? '#ffda79' : '#abdefe',
    })
  })
  if (!zone && (big || Math.hypot(p.x-skiff.x, p.z-skiff.z)<15))
    spots.push({...skiff, name:'Lethra',kind:'exit',label:[0,-2.5],accent:'#f2cd88'})
  const lord = zone && northLord(w, zone)
  if (lord)
    spots.push({
      ...lord,
      name: zone === 1 ? 'Cantor' : 'Hadrun',
      kind: 'boss',
      accent: '#ff8a75',
      label: [0, -1.72],
    })
  return spots
}
