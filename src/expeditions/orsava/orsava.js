// The same contracts drive the city prompts, solo simulation and authoritative realm.
import { ORSAVA, KILN, sunCenters, stops, orsavaZone } from './orsava-plan.js'
import { shadowRoute } from './orsava-obstacles.js'
import { WAYPOINTS } from '../../world/places.js'
import { questXP } from '../../core/ascent.js'

export const scar = WAYPOINTS.find((v) => v.name === 'The Red Scar')
export const atScar = (p) => Math.hypot(p.x - scar.x, p.z - scar.z) <= 5
export const nearStop = (p, i) => Math.hypot(p.x - stops[i].x, p.z - stops[i].z) <= (i === 0 ? 4 : 3.5)
export const sunRest = (p) => orsavaZone(p.x) === 0 && (nearStop(p, 1) || nearStop(p, 3))
export const sunSpeed = (p, time) =>
  orsavaZone(p.x) === 0 && Math.abs(p.z) < 24 && Math.abs(p.x - ORSAVA - shadowRoute(p.z, time)) > 4
    ? 4.15
    : 5.8
export const inArena = (p, zone) => Math.abs(p.x - sunCenters[zone]) <= 24 && p.z >= -65 && p.z <= -24
export const sunLord = (w, zone) => w.enemies.find((e) => e.sunBoss === zone && e.hp > 0)
export const guideSafe = (w) => !w.enemies.some((e) => e.mirrorHound && e.pack === 0 && e.hp > 0)
export const mirrorsAligned = (w) => w.orsava.mirrors.every((n) => n === 2)
export const ECHO = 2.4
export const TURN = 7
export const OPEN = 14
const titles = ['', 'The Many-Faced One', 'Azra of the Second Sun']
const fight = (w, zone) => (zone === 1 ? w.orsava.kiln : w.orsava.court)
const mark = (w, zone) => (zone === 1 ? w.orsava.kiln.run : -w.orsava.court.run)
const tell = (events, p, name, message) =>
  events.push({ type: 'quest', id: p.id, x: p.x, z: p.z, name, message })
const toll = (events, p) => events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
const base = (run) => ({ run, fighting: false, until: 0, alone: 0 })
export const createOrsava = (previous) => ({
  mirrors: [0, 0],
  renew: [0, 0, 0],
  kiln: { ...base(previous?.kiln.run ?? 0), lane: 1, spell: 0, echo: 0, next: 0, lastSpell: 0, lastLane: 1 },
  court: { ...base(previous?.court.run ?? 0), anchor: 0, turn: 0, open: 0, held: false, beat: 0 },
})

// Packs have durable IDs. Returning from a dungeon never duplicates live hounds.
function populate(w, zone, spawn) {
  if (w.orsava.renew[zone] > w.time) return
  const x = zone ? sunCenters[zone] : stops[2].x
  for (const side of [-1, 1]) {
    if (w.enemies.some((e) => e.pack === zone && e.side === side && e.mirrorHound)) continue
    const e = spawn(w, 'wraith', x + side * (zone ? 2 : 3), zone ? 0 : -1, 19 + zone)
    Object.assign(e, { name: 'Mirror Hound', mirrorHound: true, pack: zone, side })
  }
  w.orsava.renew[zone] = w.time + 180
}

export function barge(w, p, returning, events, { spawn, relocate, notice }) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearStop(p, 0)) return notice('Board at the southern quay of Cinder Steps.')
    return relocate(w, p, scar, scar.name, events)
  }
  if (!atScar(p)) return notice('Take the waystone to the Red Scar first.')
  populate(w, 0, spawn)
  relocate(w, p, stops[0], 'Orsava · Cinder Steps', events)
}

export function stopAction(w, p, i) {
  const stage = p.sunQuest
  if (i === 0) return 'Return to the Red Scar'
  if (i === 1) return stage === 0 ? 'Accept · Find Nima' : stage === 5 ? 'Return the second sun' : null
  if (i === 2 && stage === 1 && guideSafe(w)) return 'Rescue Nima'
  if (i === 3 && stage === 2) return 'Deliver the glass compass'
  if (i === 4 && stage >= 3) return 'Enter the Kiln of Mirrors'
  if (i === 9 && stage >= 4) return 'Enter the Inverted Court'
  if (i === 5 || i === 10) return 'Return to Veyra'
  if (i < 6 || stage < 3) return null
  const { mirrors, kiln, court } = w.orsava
  if (i === 6 || i === 7) {
    if (mirrors[i - 6] < 2) return 'Turn ' + stops[i].name.toLowerCase()
  } else if (i === 8 && mirrorsAligned(w) && !kiln.fighting && w.time >= kiln.until) {
    return 'Awaken the Many-Faced One'
  } else if (i === 11 && stage >= 4 && !court.fighting && w.time >= court.until) {
    return 'Awaken Azra'
  } else if (stage >= 4 && court.turn > 0 && i === 12 + court.anchor && !p.tether) {
    return 'Hold the ' + stops[i].name.toLowerCase()
  }
  return null
}

export function sunReward(p, chapter) {
  if (chapter === 0) return [160, questXP(p, 330, 19)]
  if (chapter === 1) return [210, questXP(p, 420, 21)]
  return [400, questXP(p, 610, 23), 6]
}
function pay(p, chapter, events, gainXP) {
  const [gold, earned] = sunReward(p, chapter)
  if (earned) gainXP(p, earned, events)
  p.gold = Math.min(1e9, p.gold + gold)
  return gold + ' gold' + (earned ? ' · ' + earned + ' XP' : '')
}

function beginTurn(w, events, anchor) {
  const s = w.orsava.court
  Object.assign(s, { turn: TURN, open: 0, beat: ++w.serial, held: false, anchor })
  toll(events, stops[12 + anchor])
}

function summon(w, zone, p, events, spawn) {
  const s = fight(w, zone)
  const e = spawn(w, 'warden', sunCenters[zone], -43, zone === 1 ? 21 : 23)
  const hp = (zone === 1 ? 4850 : 6150) + w.cycle * 950
  Object.assign(e, { name: titles[zone], sunBoss: zone, hp, maxHp: hp, summoned: true, cd: 2, yaw: 0 })
  Object.assign(s, { fighting: true, run: s.run + 1, alone: 0 })
  if (zone === 1) {
    Object.assign(s, { echo: 0, lane: 1, lastLane: 1, lastSpell: 0, spell: 0, next: 2.2 })
    tell(events, p, e.name, 'Step out of the lit lane before your spell returns.')
  } else {
    beginTurn(w, events, 0)
    tell(events, p, e.name, 'Take the west anchor. Stand by it until the court turns.')
  }
  toll(events, e)
}

export function sunAction(w, p, i, events, api) {
  const { spawn, relocate, notice, gainXP, stats } = api
  if (!nearStop(p, i)) return notice('Move closer to ' + stops[i].name + '.')
  if (!stopAction(w, p, i)) return notice('Check the current task on your Orsava chart.')
  if (i === 1 && p.sunQuest === 0) {
    p.sunQuest = 1
    return tell(events, p, 'Find Nima', 'Clear the mirror hounds on the Glass Road and speak with Nima.')
  }
  if (i === 1) {
    p.sunQuest = 6
    stats(p)
    const reward = pay(p, 2, events, gainXP)
    return tell(events, p, 'A Furnace for the Sun', reward + ' · Sun-etched mantle, +6 spell power')
  }
  if (i === 2) {
    p.sunQuest = 2
    return tell(events, p, 'The glass compass', 'Deliver Nima’s compass to Lenskeeper Sada in Veyra.')
  }
  if (i === 3) {
    p.sunQuest = 3
    return tell(
      events,
      p,
      'Find Nima · complete',
      pay(p, 0, events, gainXP) + ' · Open the Kiln of Mirrors.',
    )
  }
  if (i === 4 || i === 5 || i === 9 || i === 10) {
    if (p.combat > 0) return notice('Wait five seconds after combat to pass the gate.')
    const entering = i === 4 || i === 9
    const dest = stops[entering ? i + 1 : i - 1]
    populate(w, dest.zone, spawn)
    return relocate(w, p, dest, entering ? stops[i].name : 'Veyra', events)
  }
  if (i === 6 || i === 7) {
    const n = ++w.orsava.mirrors[i - 6]
    toll(events, p)
    return tell(
      events,
      p,
      stops[i].name,
      mirrorsAligned(w)
        ? 'The copper lock melts. Approach it to call the Many-Faced One.'
        : n === 1
        ? 'One more turn to catch the sun.'
        : 'The beam holds. Align the other mirror.',
    )
  }
  if (i === 8 || i === 11) return summon(w, i === 8 ? 1 : 2, p, events, spawn)
  p.tether = true
  p.tetherBeat = w.orsava.court.beat
  tell(events, p, 'Copper tether', 'Stay within the ring until inversion.')
}

// An echo takes a snapshot at the start of its warning. Later casts may change
// the following target but never redirect a strike after players see it.
export function recordSpell(w, p, spell) {
  const s = w.orsava.kiln
  if (s.fighting && spell !== 3 && inArena(p, 1)) {
    s.lastSpell = spell
    s.lastLane = p.x < KILN - 5 ? 0 : p.x > KILN + 5 ? 2 : 1
  }
}

function reflection(w, s, boss, party, dt, events, damage) {
  if (!s.echo) {
    s.next = Math.max(0, s.next - dt)
    if (!s.next) {
      Object.assign(s, { echo: ECHO, spell: s.lastSpell, lane: s.lastLane })
      toll(events, boss)
    }
    return
  }
  s.echo = Math.max(0, s.echo - dt)
  if (s.echo) return
  const x = KILN + (s.lane - 1) * 10
  // Reflected magic is a trap, never a player cast or a loot-bearing summon.
  const type = ['slam', 'fire', 'nova', null, 'storm'][s.spell]
  for (const z of [-55, -46, -37, -28]) events.push({ type, id: boss.id, x, z, radius: 4.5 })
  for (const p of party) {
    if (p.z < -60 || Math.abs(p.x - x) > 5) continue
    const scale = [0.18, 0.26, 0.15, 0, 0.28][s.spell]
    if (s.spell === 2 && !p.safe) p.frozen = Math.max(p.frozen || 0, 1)
    damage(w, p, Math.round(p.maxHp * scale) + 10, events)
  }
  s.next = boss.hp < boss.maxHp / 2 ? 1.65 : 2.8
}

function attached(p, s) {
  return p.hp > 0 && p.tether && p.tetherBeat === s.beat && s.turn > 0 && nearStop(p, 12 + s.anchor)
}

function inversion(w, s, boss, party, dt, events, damage) {
  if (s.open > 0) {
    s.open = Math.max(0, s.open - dt)
    if (!s.open) {
      boss.windup = 0
      beginTurn(w, events, 1 - s.anchor)
    }
    return
  }
  s.held = party.some((p) => p.tether)
  s.turn = Math.max(0, s.turn - dt)
  if (s.turn) return
  if (s.held) {
    for (const p of party) {
      if (!p.tether) continue
      p.sunRun = -s.run
      p.tether = false
      tell(events, p, 'The cage breaks', 'Fourteen seconds to strike Azra.')
    }
    s.held = false
    s.open = OPEN
    toll(events, boss)
  } else {
    events.push({ type: 'slam', id: boss.id, x: boss.x, z: boss.z, radius: 20 })
    for (const p of party) damage(w, p, Math.ceil(p.maxHp * 0.28) + 12, events)
    beginTurn(w, events, 1 - s.anchor)
  }
}

// Never restore a contribution to a different encounter or an anchor that
// has since rotated back to the same side.
export function restoreSun(w, p, player) {
  const zone = orsavaZone(p.x)
  if (zone < 1 || !fight(w, zone).fighting || !inArena(p, zone)) return
  if (player.sunRun === mark(w, zone)) p.sunRun = player.sunRun
  if (zone === 2 && attached(player, w.orsava.court) && p.hp > 0 && nearStop(p, 12 + w.orsava.court.anchor)) {
    p.tether = true
    p.tetherBeat = player.tetherBeat
  }
}

export function canHitSun(w, source, zone) {
  return source?.hp > 0 && inArena(source, zone) && (zone === 1 || w.orsava.court.open > 0)
}
export function sunHit(w, p, zone) {
  if (!canHitSun(w, p, zone)) return false
  p.sunRun = mark(w, zone)
  return true
}
export function contributed(w, p, zone) {
  return p.hp > 0 && p.sunRun === mark(w, zone) && inArena(p, zone)
}

function finish(w, boss) {
  const s = fight(w, boss.sunBoss)
  Object.assign(s, { fighting: false, alone: 0 })
  if (boss.sunBoss === 1) Object.assign(s, { next: 0, echo: 0 })
  else Object.assign(s, { turn: 0, open: 0, held: false })
  for (const b of w.bolts) if (b.owner === boss.id) b.life = 0
}

export function sunDefeat(w, boss, events, award, gainXP) {
  const zone = boss.sunBoss
  finish(w, boss)
  fight(w, zone).until = w.time + (zone === 1 ? 60 : 90)
  for (const p of Object.values(w.players)) {
    if (!contributed(w, p, zone)) continue
    award(w, p, boss, events)
    if (zone === 1 && p.sunQuest === 3) {
      p.sunQuest = 4
      tell(
        events,
        p,
        'Kiln of Mirrors · complete',
        pay(p, 1, events, gainXP) + ' · Enter the Inverted Court.',
      )
    } else if (zone === 2 && p.sunQuest === 4) {
      p.sunQuest = 5
      tell(events, p, 'The second sun', 'Carry the ember to Glassmaker Iven at Cinder Steps.')
    } else tell(events, p, boss.name, 'Victory · the chamber falls silent.')
  }
}

export function tickOrsava(w, players, dt, events, damage, spawn) {
  const { renew, court } = w.orsava
  for (let zone = 0; zone < 3; zone++) {
    if (!renew[zone] || w.time < renew[zone]) continue
    const present = players.filter((p) => orsavaZone(p.x) === zone)
    if (!present.length) renew[zone] = 0
    // Do not refill an occupied ambush while a player is speaking to Nima.
    else if (present.some((p) => Math.abs(p.z) < 12)) renew[zone] = w.time + 30
    else populate(w, zone, spawn)
  }
  if (w.won) return
  for (let zone = 1; zone <= 2; zone++) {
    const s = fight(w, zone)
    if (!s.fighting) continue
    if (zone === 2) {
      for (const p of players) if (p.tether && !attached(p, court)) p.tether = false
      court.held = false
    }
    const party = players.filter((p) => p.hp > 0 && inArena(p, zone))
    const boss = sunLord(w, zone)
    if (!party.length) {
      s.alone += dt
      if (s.alone >= 45) {
        finish(w, boss)
        w.enemies = w.enemies.filter((e) => e !== boss)
      }
      continue
    }
    s.alone = 0
    if (zone === 1) reflection(w, s, boss, party, dt, events, damage)
    else inversion(w, s, boss, party, dt, events, damage)
  }
}

export function sunVolley(w, e, power, shoot) {
  const count = e.hp < e.maxHp / 2 ? 10 : 7
  const mirror = e.sunBoss === 1
  for (let i = 0; i < count; i++) {
    const a = e.yaw + (mirror ? i - (count - 1) / 2 : i) * (mirror ? 0.29 : (2 * Math.PI) / count)
    shoot(
      w,
      e,
      'shadow',
      { x: Math.sin(a), z: Math.cos(a) },
      mirror ? 9 : 7,
      20,
      power * 0.56,
      mirror ? 3 : 1,
      1,
    )
  }
}

const timer = (n, maximum = Infinity) => Number.isFinite(n) && n >= 0 && n <= maximum
const count = (n) => Number.isSafeInteger(n) && n >= 0
const lane = (n) => [0, 1, 2].includes(n)
const spell = (n) => [0, 1, 2, 4].includes(n)
const triple = (array, predicate) => Array.isArray(array) && array.length === 3 && array.every(predicate)

export function validOrsava(w) {
  const s = w.orsava
  const bosses = w.enemies.filter((e) => e.sunBoss != null)
  const hounds = w.enemies.filter((e) => e.mirrorHound)
  if (s == null) return !bosses.length && !hounds.length
  if (
    !Array.isArray(s.mirrors) ||
    s.mirrors.length !== 2 ||
    !s.mirrors.every(lane) ||
    !triple(s.renew, (n) => timer(n))
  )
    return false
  if (
    bosses.some(
      (e) =>
        ![1, 2].includes(e.sunBoss) ||
        e.kind !== 'warden' ||
        !e.summoned ||
        e.hp <= 0 ||
        !inArena(e, e.sunBoss) ||
        !inArena(e.home, e.sunBoss),
    )
  )
    return false
  const dens = new Set()
  for (const e of hounds) {
    if (
      e.kind !== 'wraith' ||
      !lane(e.pack) ||
      ![-1, 1].includes(e.side) ||
      orsavaZone(e.x) !== e.pack ||
      orsavaZone(e.home.x) !== e.pack
    )
      return false
    const slot = 2 * e.pack + (e.side === 1 ? 1 : 0)
    if (dens.has(slot)) return false
    dens.add(slot)
  }
  for (const zone of [1, 2]) {
    const f = fight(w, zone)
    if (
      !count(f?.run) ||
      !timer(f.alone, 45) ||
      !timer(f.until) ||
      typeof f.fighting !== 'boolean' ||
      (f.fighting && !f.run) ||
      bosses.filter((e) => e.sunBoss === zone).length !== Number(f.fighting)
    )
      return false
  }
  const { kiln: k, court: c } = s
  return (
    lane(k.lane) &&
    lane(k.lastLane) &&
    spell(k.spell) &&
    spell(k.lastSpell) &&
    timer(k.echo, ECHO) &&
    timer(k.next, 2.8) &&
    !(k.next && k.echo) &&
    (k.fighting ? mirrorsAligned(w) : !k.next && !k.echo) &&
    count(c.beat) &&
    [0, 1].includes(c.anchor) &&
    timer(c.turn, TURN) &&
    timer(c.open, OPEN) &&
    typeof c.held === 'boolean' &&
    (!c.held || c.turn > 0) &&
    (c.fighting ? c.beat > 0 && c.turn > 0 !== c.open > 0 : !c.turn && !c.open)
  )
}
