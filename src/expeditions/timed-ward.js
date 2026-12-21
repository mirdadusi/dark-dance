// Two-room expeditions share a timed pattern. Each room declares its own
// sequence, attack window and hazard. Mutable state stays in the world so
// a solo save, a dedicated server and a late join see the same cue.
const recovery = { warning: 2, rest: 3 }
const toll = (events, { id }, { x, z }) => events.push({ type: 'toll', id, x, z })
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

export function timedWard({ key, verb, centers, points, zoneAt, rooms, hazard, wave }) {
  const bossField = key + 'Boss'
  const runField = key + 'Run'
  const stage = key + 'Quest'
  const mechanisms = new Set(rooms.flatMap((room) => room?.steps.map((s) => s.at) ?? []))
  const fight = (w, zone) => w[key][rooms[zone].slot]
  const lord = (w, zone) => w.enemies.find((e) => e[bossField] === zone && e.hp > 0)
  const contains = (p, zone) => Math.abs(p.x - centers[zone]) <= 24 && p.z >= -64 && p.z <= -20
  const present = (p, zone) => p?.hp > 0 && p[stage] >= (zone === 1 ? 2 : 5) && contains(p, zone)
  // Quest steps persist but contribution belongs to only one room and run.
  // Use the sign to preserve Selka's existing numeric save representation.
  const mark = (w, zone) => fight(w, zone).run * (zone === 1 ? 1 : -1)
  const active = (w, p, zone) => present(p, zone) && p[runField] === mark(w, zone)
  const paused = (w, zone) => fight(w, zone).phase !== 'strike'
  const canHit = (w, p, zone) => present(p, zone) && !paused(w, zone)
  function hit(w, p, zone) {
    if (!canHit(w, p, zone)) return false
    p[runField] = mark(w, zone)
    return true
  }
  function restore(w, p, prior) {
    const zone = zoneAt(p.x)
    if (zone > 0 && present(p, zone) && fight(w, zone).fighting && prior[runField] === mark(w, zone))
      p[runField] = prior[runField]
  }

  // Odd-indexed controls answer the previous station. A score can contain
  // two complete handoffs (Crown), or end on an unpaired accent (Choir).
  const isAnswer = (zone, phase) => rooms[zone].steps.findIndex((s) => s.phase === phase) % 2 === 1
  function duration(zone, phase) {
    if (Object.hasOwn(recovery, phase)) return recovery[phase]
    if (phase === 'strike') return rooms[zone].strike
    return rooms[zone].steps.find((s) => s.phase === phase)?.seconds
  }
  function advance(w, s, zone, phase) {
    s.phase = phase
    s.remaining = duration(zone, phase)
    // Each cue gets a fresh number so a delayed click or double tap
    // cannot activate the next cue, even on the same station.
    s.nonce = ++w.serial
    if (!isAnswer(zone, phase)) s.first = ''
  }
  function begin(w, s, zone, players) {
    let count = 0
    for (const p of players) if (present(p, zone) && ++count === 2) break
    // An unanswered handoff grants one retry with a local lever. An idle
    // spectator cannot force a lone mage to wait indefinitely.
    s.duo = count === 2 && !s.unassisted
    s.unassisted = false
    advance(w, s, zone, rooms[zone].steps[0].phase)
  }
  function awaken(w, zone, events, spawn) {
    const s = fight(w, zone)
    const spec = rooms[zone]
    const e = spawn(w, 'warden', centers[zone], -42, spec.level)
    const hp = spec.hp + w.cycle * 1050
    Object.assign(e, { name: spec.name, [bossField]: zone, hp, maxHp: hp, summoned: true, cd: 0.65, yaw: 0 })
    s.fighting = true
    s.run++
    s.until = 0
    begin(w, s, zone, Object.values(w.players))
    toll(events, e, e)
    return e
  }
  function cueLabel(w, p, i) {
    const zone = points[i].zone
    const s = fight(w, zone)
    if (s.duo && s.first === p.id) return null
    const steps = rooms[zone].steps
    const index = steps.findIndex((step) => step.phase === s.phase)
    const cue = steps[index]
    if (!cue) return null
    if (i === cue.at) return cue.label
    if (!s.duo && index % 2 === 1 && i === steps[index - 1].at) return cue.label + ' · solo lever'
    return null
  }
  function command(w, i) {
    return verb + ':' + i + (mechanisms.has(i) ? ':' + fight(w, points[i].zone).nonce : '')
  }
  function operate(w, p, i, nonce, events) {
    const zone = points[i].zone
    const s = fight(w, zone)
    if (!present(p, zone) || s.nonce !== nonce || !cueLabel(w, p, i)) return false
    const steps = rooms[zone].steps
    const index = steps.findIndex((step) => step.phase === s.phase)
    if (index % 2 === 0) s.first = p.id
    p[runField] = mark(w, zone)
    advance(w, s, zone, steps[index + 1]?.phase ?? 'strike')
    toll(events, p, points[i])
    return true
  }
  function finish(w, e, victory) {
    const zone = e[bossField]
    const s = fight(w, zone)
    Object.assign(s, emptyFight(s.run))
    if (victory) s.until = w.time + (zone === 1 ? 60 : 90)
    for (const b of w.bolts) if (b.owner === e.id) b.life = 0
  }
  const danger = (p, zone) => contains(p, zone) && hazard(p.x - centers[zone], zone, p.z)
  function tick(w, zone, players, dt, events, damage) {
    const s = fight(w, zone)
    if (!players.some((p) => present(p, zone))) {
      s.alone += dt
      if (s.alone >= 45) {
        const boss = lord(w, zone)
        finish(w, boss, false)
        w.enemies = w.enemies.filter((e) => e !== boss)
      }
      return
    }
    s.alone = 0
    s.remaining -= dt
    if (s.remaining > 1e-8) return
    const boss = lord(w, zone)
    boss.windup = 0
    if (s.phase === 'warning') {
      wave(zone, boss, events)
      for (const p of players)
        if (p.hp > 0 && danger(p, zone)) damage(w, p, Math.ceil(p.maxHp * 0.28) + 12, events)
      advance(w, s, zone, 'rest')
    } else if (s.phase === 'rest' || s.phase === 'strike') {
      begin(w, s, zone, players)
    } else {
      s.unassisted = s.duo && isAnswer(zone, s.phase)
      advance(w, s, zone, 'warning')
      toll(events, boss, boss)
    }
  }

  function valid(w, zone, bosses) {
    const s = fight(w, zone)
    if (
      !s ||
      typeof s.phase !== 'string' ||
      typeof s.first !== 'string' ||
      typeof s.duo !== 'boolean' ||
      typeof s.fighting !== 'boolean' ||
      typeof s.unassisted !== 'boolean' ||
      (s.unassisted && (!s.duo || !Object.hasOwn(recovery, s.phase))) ||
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
    const live = bosses.filter((e) => e[bossField] === zone)
    if (!s.fighting)
      return !live.length && s.phase === 'idle' && !s.remaining && !s.alone && !s.first && !s.duo && !s.nonce
    const [e] = live
    return (
      s.run > 0 &&
      s.nonce > 0 &&
      !s.until &&
      isAnswer(zone, s.phase) === Boolean(s.first) &&
      s.remaining > 0 &&
      s.remaining <= duration(zone, s.phase) &&
      live.length === 1 &&
      e.kind === 'warden' &&
      e.hp > 0 &&
      e.summoned === true &&
      !e.vessa &&
      !e.sunBoss &&
      !e.northBoss &&
      e.abyss == null &&
      e.dungeon == null &&
      e.hunt == null &&
      contains(e, zone) &&
      contains(e.home, zone)
    )
  }
  return {
    fight,
    lord,
    contains,
    active,
    paused,
    canHit,
    hit,
    restore,
    awaken,
    cueLabel,
    command,
    operate,
    finish,
    danger,
    tick,
    valid,
  }
}
