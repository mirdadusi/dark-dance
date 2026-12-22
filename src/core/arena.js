import { arenaZone, inArena, ring } from '../world/arena.js'
import { walkable } from '../world/land.js'
import { LIMIT } from '../world/places.js'
import { jumpDelay, tickLeap } from './leap.js'

const originals = new WeakMap()
const nextOffer = new WeakMap()
const ended = new WeakMap()

// Account deletion stages a full world clone. Carry over server-only state
// for unaffected duels without persisting it in public player records.
export function copyArenaState(before, after) {
  for (const [id, mage] of Object.entries(after.players)) {
    const source = before.players[id]
    if (originals.has(source)) originals.set(mage, structuredClone(originals.get(source)))
    if (nextOffer.has(source)) nextOffer.set(mage, nextOffer.get(source))
  }
}

export const endedThisStep = (events, p) => ended.get(events)?.has(p)
const inVale = (p) => Math.max(Math.abs(p.x), Math.abs(p.z)) <= LIMIT
export const dueling = (p) => p?.duel?.phase === 'fight'
export const duelOpponent = (p, q) => dueling(p) && p.duel.peer === q?.id
export const validDuelAction = (action) =>
  /^duel:(?:enter|leave|ask:[a-zA-Z0-9_-]{1,48}|(?:accept|decline|yield):[1-9]\d{0,15})$/.test(action)

// Checkpoints and character switches must preserve real resources, even during practice.
export function persistArena(p) {
  if (!p?.duel) return p
  const hero = { ...p, ...originals.get(p) }
  delete hero.duel
  return hero
}

export function recoverArena(w, hero, saved) {
  if (Number.isFinite(saved.jumpReady) && saved.jumpReady > w.time)
    hero.jumpReady = Math.min(saved.jumpReady, w.time + jumpDelay)
  if (Number.isFinite(saved.leap) && saved.leap >= 0 && saved.leap <= w.time && hero.hp > 0) {
    hero.leap = saved.leap
    tickLeap(w, hero, false)
    if (hero.leap != null) hero.jumpReady = saved.leap + jumpDelay
  }
  if (Number.isFinite(saved.markUntil) && saved.markUntil > w.time)
    hero.markUntil = Math.min(saved.markUntil, w.time + 120)
  if (arenaZone(hero.x)) {
    const back = saved.arenaReturn
    hero.arenaReturn =
      back &&
      Number.isFinite(back.x) &&
      Number.isFinite(back.z) &&
      inVale(back) &&
      walkable(back.x, back.z) &&
      Number.isFinite(back.yaw)
        ? { x: back.x, z: back.z, yaw: back.yaw }
        : { x: 0, z: 0, yaw: Math.PI }
  }
}

const notice = (events, p, message) => events.push({ type: 'notice', id: p.id, x: p.x, z: p.z, message })
const position = (p) => ({ x: p.x, z: p.z, yaw: p.yaw })

// Only the two duellists' private state carries the clocks. Observers get
// the same transient combat cues, without a match identifier or a timer.
function cue(events, p, type, yaw = p.yaw) {
  events.push({ type, id: p.id, x: p.x, z: p.z, yaw })
}

export function frostWard(p, castAt, events) {
  if (!dueling(p)) return
  p.duel.guardUntil = castAt + 0.5
  cue(events, p, 'ward')
}

export function parryBolt(p, shot, impactAt, events) {
  if (
    !dueling(p) ||
    p.duel.id !== shot.duel ||
    p.duel.peer !== shot.owner ||
    !(impactAt < p.duel.guardUntil)
  ) return false
  delete p.duel.guardUntil
  p.duel.counterUntil = impactAt + 2
  cue(events, p, 'parry', Math.atan2(-shot.vx, -shot.vz))
  return true
}

export function counterPower(p, power, castAt, events) {
  if (!dueling(p) || !(castAt < p.duel.counterUntil)) return power
  delete p.duel.counterUntil
  cue(events, p, 'riposte')
  return power * 1.5
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const modeAt = (p) => (inArena(p) ? 'ring' : inVale(p) ? 'field' : null)
const available = (w, p) =>
  p &&
  p.hp > 0 &&
  !w.won &&
  !p.combat &&
  !p.gust &&
  !p.frozen &&
  !p.echo &&
  p.leap == null &&
  !(w.war?.phase === 'siege' && w.war.roster.includes(p.id))

function visit(w, p, enter, events, landing) {
  if (enter ? !inVale(p) : !inArena(p)) return notice(events, p, 'Visit the ring from the open Vale.')
  if (!available(w, p) || dueling(p)) return notice(events, p, 'Finish fighting and land before travelling.')
  if (p.duel) endDuel(w, p, events, 'Challenge withdrawn.')
  const from = position(p)
  if (enter) p.arenaReturn = from
  const to = enter ? { x: ring.x, z: ring.entryZ, yaw: Math.PI } : p.arenaReturn
  if (!to) return
  Object.assign(p, landing(w, p, to), { yaw: to.yaw, leap: null, weaveUntil: 0 })
  if (!enter) delete p.arenaReturn
  w.bolts = w.bolts.filter((b) => b.owner !== p.id)
  events.push({
    type: 'travel',
    id: p.id,
    x: p.x,
    z: p.z,
    fromX: from.x,
    fromZ: from.z,
    name: enter ? ring.name : 'The Vale',
  })
}

function begin(w, p, z) {
  const { hp, mp, cd, safe, hurt, combat, frozen, jumpReady, weaveUntil, potionCd, signatureCd } = p
  originals.set(p, {
    ...position(p),
    hp,
    mp,
    cd,
    safe,
    hurt,
    combat,
    frozen,
    jumpReady,
    weaveUntil,
    potionCd,
    signatureCd,
    leap: null,
  })
  const starts = w.time + 3
  Object.assign(p.duel, { phase: 'fight', starts, until: starts + 90 })
  Object.assign(p, {
    hp: p.maxHp,
    mp: p.maxMp,
    cd: cd.map(() => 0),
    safe: 0,
    hurt: 0,
    combat: 0,
    frozen: 0,
    jumpReady: null,
    weaveUntil: 0,
    potionCd: 0,
    signatureCd: 0,
  })
  if (p.duel.mode === 'ring') Object.assign(p, { x: ring.x, z, yaw: z > 0 ? Math.PI : 0 })
}

export function endDuel(w, p, events, message, winner) {
  const duel = p.duel
  if (!duel) return
  const q = w.players[duel.peer]
  const pair = q?.duel?.id === duel.id && q.duel.peer === p.id ? [p, q] : [p]
  const mark = winner && duel.mode === 'field'
  if (mark) winner.markUntil = w.time + 120
  if (duel.phase === 'fight') {
    // A single input can span several physics ticks. Do not recast a duel
    // finisher into the overworld on the remaining ticks of the same step.
    if (!ended.has(events)) ended.set(events, new Set())
    for (const mage of pair) ended.get(events).add(mage)
  }
  for (const mage of pair) {
    if (dueling(mage)) {
      Object.assign(mage, originals.get(mage))
      originals.delete(mage)
    }
    const result =
      mage === winner
        ? 'Victory over ' + mage.duel.name + (mark ? '. Cinder mark • −25% damage for 120s.' : '.')
        : winner
        ? winner.name + ' won the duel.'
        : message
    delete mage.duel
    if (result) notice(events, mage, result)
  }
  // Also tag each shot with the match serial. Any shots still in a simulation
  // pass on the winning frame will then expire before their next impact.
  if (duel.phase === 'fight') w.bolts = w.bolts.filter((b) => b.duel !== duel.id)
}

export function tickDuel(w, p, events, stepStart = w.time) {
  if (p.markUntil <= w.time) delete p.markUntil
  const duel = p.duel
  if (!duel) return
  const q = w.players[duel.peer]
  if (
    q?.duel?.id !== duel.id ||
    q.duel.peer !== p.id ||
    !p.hp ||
    !q.hp ||
    w.won ||
    modeAt(p) !== duel.mode ||
    modeAt(q) !== duel.mode
  )
    return endDuel(w, p, events, 'Duel cancelled.')
  if (w.time >= duel.until)
    return endDuel(w, p, events, dueling(p) ? 'Time expired. Draw.' : 'Challenge expired.')
  if (dueling(p)) {
    // Keep windows that expire part-way through the swept step alive
    // until we know the exact contact time.
    if (duel.guardUntil <= stepStart) delete duel.guardUntil
    if (duel.counterUntil <= stepStart) delete duel.counterUntil
    if (duel.mode === 'field' && distance(p, q) > 26) endDuel(w, p, events, 'Duel ended. Too far apart.')
  } else if (p.combat || q.combat) endDuel(w, p, events, 'Combat interrupted the challenge.')
}

export function duelAction(w, p, action, events, landing) {
  const [, verb, arg] = action.split(':')
  const warn = (message) => notice(events, p, message)
  if (verb === 'enter' || verb === 'leave') return visit(w, p, verb === 'enter', events, landing)
  if (verb === 'ask') {
    const q = Object.hasOwn(w.players, arg) && w.players[arg]
    const mode = modeAt(p)
    if (p.duel || nextOffer.get(p) > w.time) return warn('Wait before another challenge.')
    if (
      !mode ||
      !available(w, p) ||
      !available(w, q) ||
      p === q ||
      q.duel ||
      modeAt(q) !== mode ||
      distance(p, q) > 15
    )
      return warn('Choose an available mage within 15 m in the Vale or the ring.')
    nextOffer.set(p, w.time + 8)
    const terms = { id: ++w.serial, mode, until: w.time + 30, starts: 0 }
    p.duel = { ...terms, peer: q.id, name: q.name, phase: 'sent' }
    q.duel = { ...terms, peer: p.id, name: p.name, phase: 'received' }
    return notice(
      events,
      q,
      p.name +
        ' challenges you to a ' +
        (mode === 'ring' ? 'practice duel.' : 'field duel. Victory carries a mark.'),
    )
  }
  if (!p.duel || p.duel.id !== Number(arg)) return
  if (verb === 'decline' && !dueling(p)) return endDuel(w, p, events, 'Challenge dismissed.')
  if (verb === 'yield' && dueling(p)) return endDuel(w, p, events, p.name + ' yielded the duel.')
  if (verb !== 'accept' || p.duel.phase !== 'received') return
  tickDuel(w, p, events)
  if (!p.duel) return
  const q = w.players[p.duel.peer]
  if (q.duel.phase !== 'sent' || !available(w, p) || !available(w, q) || distance(p, q) > 15)
    return endDuel(w, p, events, 'Mages must be free and within 15 m.')
  w.bolts = w.bolts.filter((b) => b.owner !== p.id && b.owner !== q.id)
  begin(w, p, 5.5)
  begin(w, q, -5.5)
  for (const mage of [p, q]) notice(events, mage, 'Duel begins in 3 seconds.')
}
