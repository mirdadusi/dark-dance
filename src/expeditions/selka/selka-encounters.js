import { reeds, selkaCenters, selkaZone } from './selka-plan.js'

// World-owned seconds. Any client may join a pattern in progress. Never
// advance the score from wall time while an empty realm is asleep.
const encounters = [
  null,
  {
    name: 'Vessa, the Brine Bride',
    level: 27,
    hp: 7050,
    opener: 'inlet',
    score: { inlet: 6, drain: 4, strike: 5 },
  },
  {
    name: 'Hadrun, Eater of Stars',
    level: 31,
    hp: 8300,
    opener: 'ford',
    score: { ford: 5, gate: 4, back: 4, strike: 6 },
  },
]
const recovery = { warning: 2, rest: 3 }
const next = { inlet: 'drain', drain: 'strike', ford: 'gate', gate: 'back', back: 'strike' }
const station = { inlet: 6, drain: 7, ford: 13, gate: 14, back: 13 }
const action = {
  inlet: 'Open the inlet',
  drain: 'Drain the pit',
  ford: 'Cross the ford',
  gate: 'Drop the root gate',
  back: 'Cross back over the ford',
}
const second = (phase) => phase === 'drain' || phase === 'gate'
export const selkaFight = (w, zone) => (zone === 1 ? w.selka.mill : w.selka.vault)
export const selkaLord = (w, zone) => w.enemies.find((e) => e.selkaBoss === zone && e.hp > 0)
export const inSelkaArena = (p, zone) => Math.abs(p.x - selkaCenters[zone]) <= 24 && p.z >= -64 && p.z <= -20
const present = (p, zone) => p?.hp > 0 && p.selkaQuest >= (zone === 1 ? 2 : 5) && inSelkaArena(p, zone)
const runOf = (w, zone) => (zone === 1 ? w.selka.mill.run : -w.selka.vault.run)
export const helpedSelka = (w, p, zone) => present(p, zone) && p.selkaRun === runOf(w, zone)
export const pausedSelka = (w, zone) => selkaFight(w, zone).phase !== 'strike'
export const canHitSelka = (w, p, zone) => present(p, zone) && !pausedSelka(w, zone)
export function hitSelka(w, p, zone) {
  if (!canHitSelka(w, p, zone)) return false
  p.selkaRun = runOf(w, zone)
  return true
}
export function restoreSelkaRun(w, p, prior) {
  const zone = selkaZone(p.x)
  if (zone > 0 && present(p, zone) && selkaFight(w, zone).fighting && prior.selkaRun === runOf(w, zone))
    p.selkaRun = prior.selkaRun
}

export const emptyFight = (run = 0) => ({
  run,
  phase: 'idle',
  remaining: 0,
  alone: 0,
  until: 0,
  nonce: 0,
  first: '',
  duo: false,
  unassisted: false,
  fighting: false,
})
function advance(w, s, zone, phase) {
  s.phase = phase
  s.remaining = encounters[zone].score[phase] ?? recovery[phase]
  // Tag every accepted station. A queued double tap cannot operate the
  // solo bypass, nor can a delayed click move the next cycle forward.
  s.nonce = ++w.serial
  if (!second(phase)) s.first = ''
}
function begin(w, s, zone, players) {
  let count = 0
  for (const p of players) if (present(p, zone) && ++count === 2) break
  // One retry with the west lever after an unanswered east cue. This
  // lets a party recover if a bystander stays in the room indefinitely.
  s.duo = count === 2 && !s.unassisted
  s.unassisted = false
  advance(w, s, zone, encounters[zone].opener)
}
const toll = (events, { id }, { x, z }) => events.push({ type: 'toll', id, x, z })
export function awakenSelka(w, zone, events, spawn) {
  const s = selkaFight(w, zone)
  const spec = encounters[zone]
  const e = spawn(w, 'warden', selkaCenters[zone], -42, spec.level)
  const hp = spec.hp + w.cycle * 1050
  Object.assign(e, { name: spec.name, selkaBoss: zone, hp, maxHp: hp, summoned: true, cd: 0.65, yaw: 0 })
  s.fighting = true
  s.run++
  s.until = 0
  begin(w, s, zone, Object.values(w.players))
  toll(events, e, e)
  return e
}

export function selkaCommand(w, i) {
  if (i === 0) return 'river:1'
  const timed = i === 6 || i === 7 || i === 13 || i === 14
  return 'reed:' + i + (timed ? ':' + selkaFight(w, reeds[i].zone).nonce : '')
}

export function cueLabel(w, p, i) {
  const s = selkaFight(w, reeds[i].zone)
  if (s.duo && s.first === p.id) return null
  const required = station[s.phase]
  if (i === required) return action[s.phase]
  if (!s.duo && second(s.phase) && i === required - 1) return action[s.phase] + ' · solo lever'
  return null
}
export function operate(w, p, i, nonce, events) {
  const zone = reeds[i].zone
  const s = selkaFight(w, zone)
  if (!present(p, zone) || s.nonce !== nonce || !cueLabel(w, p, i)) return false
  if (s.phase === encounters[zone].opener) s.first = p.id
  p.selkaRun = runOf(w, zone)
  const before = s.phase
  advance(w, s, zone, next[before])
  toll(events, p, reeds[i])
  return true
}

export function finishSelka(w, e, victory) {
  const s = selkaFight(w, e.selkaBoss)
  Object.assign(s, emptyFight(s.run))
  if (victory) s.until = w.time + (e.selkaBoss === 1 ? 60 : 90)
  for (const b of w.bolts) if (b.owner === e.id) b.life = 0
}

export function selkaHazard(p, zone) {
  const offset = Math.abs(p.x - selkaCenters[zone])
  return inSelkaArena(p, zone) && (zone === 1 ? offset < 5 : offset > 5)
}
function wave(w, zone, boss, players, events, damage) {
  for (const u of zone === 1 ? [0] : [-14, 14])
    for (const z of [-55, -42, -29])
      events.push({ type: 'slam', id: boss.id, x: selkaCenters[zone] + u, z, radius: zone === 1 ? 5 : 8 })
  for (const p of players)
    if (p.hp > 0 && selkaHazard(p, zone)) damage(w, p, Math.ceil(p.maxHp * 0.28) + 12, events)
}

export function tickSelkaFight(w, zone, players, dt, events, damage) {
  const s = selkaFight(w, zone)
  if (!players.some((p) => present(p, zone))) {
    s.alone += dt
    if (s.alone >= 45) {
      const boss = selkaLord(w, zone)
      finishSelka(w, boss, false)
      w.enemies = w.enemies.filter((e) => e !== boss)
    }
    return
  }
  s.alone = 0
  s.remaining -= dt
  if (s.remaining > 1e-8) return
  const boss = selkaLord(w, zone)
  boss.windup = 0
  if (s.phase === 'warning') {
    wave(w, zone, boss, players, events, damage)
    advance(w, s, zone, 'rest')
  } else if (s.phase === 'rest' || s.phase === 'strike') {
    begin(w, s, zone, players)
  } else {
    s.unassisted = s.duo && second(s.phase)
    advance(w, s, zone, 'warning')
    toll(events, boss, boss)
  }
}
export function selkaVolley(w, e, power, shoot) {
  const mill = e.selkaBoss === 1
  const n = e.hp < e.maxHp / 2 ? 9 : 5
  for (let i = 0; i < n; i++) {
    const yaw = e.yaw + (i - (n - 1) / 2) * (mill ? 0.36 : 0.25)
    shoot(
      w,
      e,
      'shadow',
      { x: Math.sin(yaw), z: Math.cos(yaw) },
      mill ? 8 : 11,
      20,
      power * 0.52,
      5,
      mill ? 1 : 0,
    )
  }
}

export function validSelkaFight(w, zone, bosses) {
  const s = selkaFight(w, zone)
  if (
    !s ||
    typeof s.phase !== 'string' ||
    typeof s.first !== 'string' ||
    typeof s.duo !== 'boolean' ||
    typeof s.unassisted !== 'boolean' ||
    (s.unassisted && (!s.duo || !['warning', 'rest'].includes(s.phase))) ||
    typeof s.fighting !== 'boolean' ||
    !Number.isSafeInteger(s.run) ||
    s.run < 0 ||
    !Number.isSafeInteger(s.nonce) ||
    s.nonce < 0 ||
    s.nonce > w.serial ||
    !Number.isFinite(s.until) ||
    s.until < 0 ||
    !Number.isFinite(s.alone) ||
    s.alone < 0 ||
    s.alone >= 45 ||
    !Number.isFinite(s.remaining)
  )
    return false
  const live = bosses.filter((e) => e.selkaBoss === zone)
  if (!s.fighting)
    return !live.length && s.phase === 'idle' && !s.remaining && !s.alone && !s.first && !s.duo && !s.nonce
  const [e] = live
  const limit = encounters[zone].score[s.phase] ?? recovery[s.phase]
  return (
    s.run > 0 &&
    s.nonce > 0 &&
    !s.until &&
    second(s.phase) === Boolean(s.first) &&
    s.remaining > 0 &&
    s.remaining <= limit &&
    live.length === 1 &&
    e.kind === 'warden' &&
    e.hp > 0 &&
    e.summoned === true &&
    !e.vessa &&
    !e.sunBoss &&
    !e.northBoss &&
    inSelkaArena(e, zone) &&
    inSelkaArena(e.home, zone)
  )
}
