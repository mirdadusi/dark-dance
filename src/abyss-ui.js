import { floorTask, floorBoss, gateAt, checkpoint } from './abyss.js'
import { floorAt, floors } from './abyss-plan.js'

export function stairChoices(w, p) {
  const gate = gateAt(p)
  if (gate < 0) return ''
  const local = floors.slice(gate * 3, gate * 3 + 3)
  const choices = local
    .filter((f) => checkpoint(p, f))
    .reverse()
    .map(
      (f) => `<button data-do="abyss:${f.i}" class="wayRoute" style="--way:${f.color}">
 <span>${['I', 'II', 'III'][f.depth]}</span><b>${f.name}<small>Lv. ${f.level + w.cycle * 4} · ${f.boss}</small></b></button>`,
    )
    .join('')
  return `<section class="vaultRoutes"><h3>Lower floors</h3>${choices}<small>Each lord opens a shortcut to the next floor.</small></section>`
}
export function floorRoutes(w, p) {
  const f = floorAt(p.x),
    s = w.abyss[f.i],
    task = floorTask(w, p)
  const order = [task.slot, ...[0, 1, 2, 3, 4].filter((i) => i !== task.slot)]
  const links = order
    .map((i) => {
      const done = i < 2 ? s.mask & (1 << i) : i === 2 && s.done
      const subtitle =
        i === task.slot
          ? 'Current objective'
          : done
            ? 'Complete'
            : i === 4
              ? 'Leave the dungeon'
              : i === 3 && !s.done
                ? 'Locked'
                : ''
      return `<button data-do="guide:abyss${i}" class="wayRoute" style="--way:${i === task.slot ? f.color : '#ae956a'}"><span>${done ? '✓' : i === task.slot ? '✧' : '◇'}</span><b>${f.points[i].name}${subtitle ? '<small>' + subtitle + '</small>' : ''}</b></button>`
    })
    .join('')
  const perk = f.fire ? '+2 spell power' : '+5 max mana'
  const reward = f.depth === 2 ? ' and ' + (f.fire ? 'Dawnspike' : 'Tideweave') : ''
  return `<h3>${f.group} · ${f.depth + 1} / 3</h3>
 <p style="color:${f.color}">${task.text}</p>${links}
 <p><b>${f.boss}</b> · Lv. ${f.level + 1 + w.cycle * 4}<br><small>${p.depths & (1 << f.i) ? 'Earned' : 'First victory'} · ${perk}${reward}</small></p>
 <small>Break both seals to restore mana and summon the lord. Finish alive near the boss to earn rewards. Cleared floors renew after two minutes once everyone has left.</small>
 <p><button class="framed" data-do="scrolls">Travel scrolls</button></p>`
}
export function floorDestination(p, j) {
  const a = floorAt(p.x)?.points[j]
  return a && { ...a, range: 1.55 }
}
export function floorPlaces(w, p, big) {
  const f = floorAt(p.x)
  const s = w.abyss[f.i],
    boss = floorBoss(w, f),
    active = floorTask(w, p)?.slot
  const places = []
  for (const [i, a] of f.points.entries()) {
    if (!big && active !== i && Math.hypot(a.x - p.x, a.z - p.z) > 17) continue
    const target = i === 2 && boss
    places.push({
      ...a,
      ...(target || {}),
      kind: i < 2 ? 'seal' : i === 2 && !s.done ? 'boss' : 'exit',
      accent: i === active ? f.color : '#d8ba88',
      done: i < 2 ? s.mask & (1 << i) : i === 2 && s.done,
      label: i === 4 ? [0, -2.36] : i === 3 ? [0, -1.7] : i < 2 ? [Math.sign(a.x - f.cx) * 4.6, 0] : [6.1, 0],
    })
  }
  return places
}
export function drawAbyss(ctx, f, ox, oz, u) {
  ctx.save()
  ctx.translate(ox, oz)
  ctx.scale(u, u)
  ctx.fillStyle = f.fire ? '#51312a' : '#253e47'
  for (const [x, z, w, d] of f.halls) ctx.fillRect(x - w / 2, z - d / 2, w, d)
  ctx.lineWidth = 0.46
  ctx.strokeStyle = f.color
  ctx.beginPath()
  for (const [x, z, X, Z] of f.edges) {
    ctx.moveTo(x, z)
    ctx.lineTo(X, Z)
  }
  ctx.stroke()
  ctx.fillStyle = '#141823'
  for (const [x, z] of f.columns) {
    ctx.beginPath()
    ctx.arc(x, z, 1.08, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 0.46
  ctx.beginPath()
  ctx.arc(0, -138, 15, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}
