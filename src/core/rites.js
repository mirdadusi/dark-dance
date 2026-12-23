import { expeditionBoss } from '../expeditions/expedition-combat.js'
import { riteOf, schoolLevel, signatureCost, signatureTime } from './disciplines.js'
import { clearShot } from '../world/land.js'
import { inRift } from '../expeditions/rifts/rifts.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const circle = (w, p, origin, radius) =>
  w.enemies.filter((e) => {
    if (e.hp <= 0 || distance(e, origin) > radius) return false
    if (e.rift != null && !inRift(p, e.rift, w.rifts[e.rift])) return false
    // A signature may freeze or interrupt its target before dealing damage.
    const expedition = expeditionBoss(e)
    return (!expedition || expedition.canHit(w, p)) && clearShot(p, e)
  })
const point = (e) => ({ x: e.x, z: e.z })
function emit(events, p, type, extra = {}) {
  events.push({ type, id: p.id, school: p.school, ...point(p), ...extra })
}
function freeze(e, seconds) {
  e.frozen = Math.max(e.frozen, e.kind === 'warden' ? seconds * 0.35 : seconds)
  e.windup = 0
}
export function signature(w, p, events, hit, notice) {
  const r = riteOf(p)
  if (!r || p.level < schoolLevel || p.signatureCd > 0 || p.frozen > 0 || w.won) return
  const [a, b] = p.branches[r.index]
  const key = p.school
  const radius = key === 'fire' || key === 'death' || key === 'storm' ? 18 : b === 1 ? 13 : 9
  const targets = circle(w, p, p, radius).sort((e, f) => distance(e, p) - distance(f, p))
  const price = key === 'blood' ? Math.ceil(p.maxHp * (a === 2 ? 0.06 : 0.12)) : 0
  if (p.mp < signatureCost) return notice('Requires 45 mana.')
  if (p.hp <= price) return notice('Too little life for the pact.')
  if (!targets.length && key !== 'time') return notice('Move closer to a visible enemy.')
  p.mp -= signatureCost
  p.hp -= price
  p.signatureCd = signatureTime
  p.combat = 5
  emit(events, p, 'signature', { radius, name: r.name })
  if (key === 'fire' || key === 'death') {
    p.echo = { remaining: key === 'fire' ? (a === 2 ? 5 : 3) : a === 2 ? 9 : 6, timer: 0 }
    return
  }
  if (key === 'storm') {
    let start = p
    for (let i = 0; i < (a === 2 ? 7 : 5); i++) {
      const next = targets
        .filter((e) => distance(e, start) <= (i ? 9 : 18) && clearShot(start, e))
        .sort((x, y) => distance(x, start) - distance(y, start))[0]
      if (!next) break
      targets.splice(targets.indexOf(next), 1)
      emit(events, p, 'chain', { fromX: start.x, fromZ: start.z, ...point(next) })
      if (b === 1) freeze(next, 2)
      hit(w, next, p.power * (b === 2 ? 7.5 : 5), events, p)
      start = next
    }
    return
  }
  if (key === 'time') {
    p.cd.fill(0)
    p.mp = b === 1 ? p.maxMp : Math.min(p.maxMp, p.mp + 40)
  }
  if ((key === 'time' || key === 'ice') && b === 2) p.safe = Math.max(p.safe, 3)
  let drain = 0
  for (const e of targets) {
    if (key !== 'blood') freeze(e, (key === 'time' ? 3 : 4) + (a === 2 ? 2 : 0))
    const hp = e.hp
    hit(w, e, p.power * (key === 'time' ? 2 : key === 'ice' ? 4 : b === 2 ? 7.5 : 5), events, p)
    if (key === 'blood') {
      drain += Math.max(0, hp - e.hp) * 0.4
      emit(events, p, 'chain', { fromX: e.x, fromZ: e.z })
    }
  }
  if (drain > 0) p.hp = Math.min(p.maxHp, p.hp + Math.min(p.maxHp * 0.45, drain))
}
export function pulseRite(w, p, dt, events, hit) {
  p.signatureCd = Math.max(0, p.signatureCd - dt)
  if (!p.echo) return
  const r = riteOf(p),
    chorus = p.school === 'fire'
  if (!p.hp || w.won || !r || (!chorus && p.school !== 'death')) {
    p.echo = null
    return
  }
  const q = p.echo
  q.timer -= dt
  if (q.timer > 0) return
  q.timer = chorus ? 0.46 : 1.28
  if (!--q.remaining) p.echo = null
  const b = p.branches[r.index][1]
  const enemies = circle(w, p, p, 18).sort((x, y) => distance(x, p) - distance(y, p))
  if (!enemies.length) return
  if (chorus) {
    const radius = b === 1 ? 7 : 5,
      center = enemies[0]
    emit(events, p, 'meteor', { ...point(center), radius })
    for (const e of circle(w, p, center, radius)) hit(w, e, p.power * (b === 2 ? 4.5 : 3), events, p)
  } else {
    for (const side of [-1, 1]) {
      const target = enemies.find((e) => e.hp > 0)
      if (!target) break
      emit(events, p, 'chain', { fromX: p.x + side * 1.65, fromZ: p.z, ...point(target), side })
      hit(w, target, p.power * (b === 2 ? 1.95 : 1.3), events, p)
    }
    if (b === 1) p.hp = Math.min(p.maxHp, p.hp + 0.04 * p.maxHp)
  }
}
