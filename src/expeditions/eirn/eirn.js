import { EIRN, ports, onEirn, inNave, laneAt } from './eirn-plan.js'
import { questXP } from '../../core/ascent.js'
import { WAYPOINTS } from '../../world/places.js'

export const fen = WAYPOINTS.find((v) => v.name === 'Fen of Bells')
export const atFen = (p) => Math.hypot(p.x - fen.x, p.z - fen.z) <= 5
export const nearPort = (p, i) => Math.hypot(p.x - ports[i].x, p.z - ports[i].z) <= (i === 0 ? 4 : 3.25)
export const bride = (w) => w.enemies.find((e) => e.vessa && e.hp > 0)
export const title = 'Vessa, the Brine Bride'
export const bellName = (i) => ports[9 + i].name
export const VEIL = 14
export const createCoast = () => ({
  mask: 0,
  run: 0,
  fighting: false,
  bell: 0,
  lane: 1,
  surge: 0,
  until: 0,
  renew: 0,
  alone: 0,
  exposed: 0,
})

const tell = (events, p, name, message) =>
  events.push({ type: 'quest', id: p.id, x: p.x, z: p.z, name, message })
const music = (events, p) => events.push({ type: 'toll', id: p.id, x: p.x, z: p.z })
const sailors = [
  ['archer', -16, 3, 16, 'Salt Bowman'],
  ['wraith', 16, -9, 16, 'Keel Wraith'],
  ['knight', -7, -22, 18, 'The First Mate'],
]
function populate(w, spawn) {
  if (w.eirn.renew > w.time) return
  sailors.forEach(([kind, x, z, level, name], i) => {
    if (w.enemies.some((e) => e.sailor === i)) return
    const e = spawn(w, kind, EIRN + x, z, level)
    e.sailor = i
    e.name = name
  })
  w.eirn.renew = w.time + 180
}
export function boarding(w, p, returning, events, spawn, relocate, notice) {
  if (p.combat > 0) return notice('Wait five seconds after combat to board.')
  if (returning) {
    if (!nearPort(p, 0)) return notice('Find the boat south of Widow’s Sound.')
    return relocate(w, p, fen, fen.name, events)
  }
  if (!atFen(p)) return notice('Take the waystone to the Fen of Bells first.')
  populate(w, spawn)
  relocate(w, p, ports[0], 'Eirn · Widow’s Sound', events)
}

export function portAction(w, p, i) {
  const stage = p.eirnQuest,
    s = w.eirn
  if (i === 1) return stage === 0 ? 'Accept · The Bell Rope' : stage === 5 ? 'Return Linn’s ring' : null
  if (i === 2 && stage === 1) return 'Recover the bell rope'
  if (i === 3 && stage === 2) return 'Deliver the rope'
  if (i >= 4 && i <= 6 && stage === 3 && !(s.mask & (1 << (i - 4))))
    return 'Turn ' + ports[i].name.toLowerCase()
  if (i === 7 && stage === 3 && s.mask === 7) return 'Read the ship’s log'
  if (i === 8 && (stage === 4 || stage === 6) && !s.fighting && w.time >= s.until) return 'Awaken Vessa'
  if (i >= 9 && i <= 11 && s.fighting && s.exposed <= 0) return 'Ring ' + bellName(i - 9).toLowerCase()
  return null
}

export function coastReward(p, chapter) {
  if (chapter === 0) return [120, questXP(p, 260, 16)]
  if (chapter === 1) return [80, questXP(p, 210, 18)]
  return [300, questXP(p, 450, 20)]
}

export function coastAction(w, p, i, events, api) {
  const { spawn, notice, gainXP, stats } = api
  if (!nearPort(p, i)) return notice('Move closer to ' + ports[i].name + '.')
  if (!portAction(w, p, i)) return notice('Check the current task on your Eirn chart.')
  const s = w.eirn
  const pay = (chapter) => {
    const [gold, earned] = coastReward(p, chapter)
    p.gold = Math.min(1e9, p.gold + gold)
    if (earned) gainXP(p, earned, events)
    return gold + ' gold' + (earned ? ' · ' + earned + ' XP' : '')
  }
  if (i === 1 && p.eirnQuest === 5) {
    p.eirnQuest = 6
    const earned = pay(2)
    stats(p)
    return tell(events, p, 'The Names Below', earned + ' · Salt blessing, +12 max mana')
  }
  if (i === 1) {
    p.eirnQuest = 1
    return tell(events, p, 'The Bell Rope', 'Search the skiff west of the lighthouse.')
  }
  if (i === 2) {
    p.eirnQuest = 2
    return tell(events, p, 'A tarred length of rope', 'Bring it to Maera in Gullwatch.')
  }
  if (i === 3) {
    p.eirnQuest = 3
    const earned = pay(0)
    return tell(events, p, 'The Bell Rope · complete', earned + ' · Find the flagship’s three capstans.')
  }
  if (i <= 6) {
    s.mask |= 1 << (i - 4)
    music(events, p)
    return tell(
      events,
      p,
      'Orchard of Masts',
      s.mask === 7 ? 'The flagship rises. Recover her log.' : 'The ratchet holds. Find the next winch.',
    )
  }
  if (i === 7) {
    p.eirnQuest = 4
    const earned = pay(1)
    return tell(
      events,
      p,
      'The ship’s log · ' + earned,
      'The ' + bellName(s.bell).toLowerCase() + ' is missing. Ring it to break the veil.',
    )
  }
  if (i === 8) {
    const e = spawn(w, 'warden', EIRN, -63, 20)
    const hp = 4200 + 900 * w.cycle
    Object.assign(e, { name: title, hp, maxHp: hp, vessa: true, unveiled: 0, summoned: true, cd: 2, yaw: 0 })
    Object.assign(s, { fighting: true, run: s.run + 1, surge: 7, lane: 1, alone: 0, exposed: 0 })
    music(events, p)
    return tell(events, p, title, 'Ring the ' + bellName(s.bell).toLowerCase() + ' to pierce her veil.')
  }
  if (i - 9 !== s.bell) return notice('A false note. Seek the ' + bellName(s.bell).toLowerCase() + '.')
  s.exposed = VEIL
  p.bridalRun = s.run
  bride(w).unveiled = VEIL
  music(events, p)
  tell(events, p, 'The veil parts', 'Fourteen seconds to strike.')
}

export function hitVessa(w, source) {
  if (!source || !inNave(source) || w.eirn.exposed <= 0) return false
  source.bridalRun = w.eirn.run
  return true
}

function clearNave(w, e) {
  Object.assign(w.eirn, { fighting: false, surge: 0, alone: 0, exposed: 0 })
  w.bolts = w.bolts.filter((b) => b.owner !== e.id)
}
export function endVessa(w, e, events, award) {
  const s = w.eirn
  clearNave(w, e)
  s.until = w.time + 90
  s.bell = (s.bell + 1) % 3
  for (const p of Object.values(w.players)) {
    if (p.bridalRun !== s.run || !inNave(p) || p.hp <= 0) continue
    award(w, p, e, events)
    if (p.eirnQuest === 4) {
      p.eirnQuest = 5
      tell(events, p, 'The wedding ring', 'Bring it to Linn in Widow’s Sound.')
    } else tell(events, p, 'Vessa falls', 'The Salt Cathedral falls quiet.')
  }
}

// Sudden floods resolve once at the zero crossing. A late arrival cannot
// take damage from a wave that has already crested.
export function tickCoast(w, players, dt, events, damage, spawn) {
  const s = w.eirn
  if (s.renew && w.time >= s.renew) {
    if (players.some((p) => onEirn(p.x))) populate(w, spawn)
    else s.renew = 0
  }
  if (!s.fighting || w.won) return
  const e = bride(w)
  const choir = players.filter((p) => p.hp > 0 && inNave(p))
  if (!choir.length) {
    s.alone += dt
    if (s.alone >= 45) {
      clearNave(w, e)
      w.enemies = w.enemies.filter((a) => a !== e)
    }
    return
  }
  s.alone = 0
  if (s.exposed > 0) {
    s.exposed = Math.max(0, s.exposed - dt)
    e.unveiled = Math.ceil(s.exposed)
    if (!s.exposed) s.bell = (s.bell + 1) % 3
  }
  const last = s.surge
  s.surge -= dt
  if (last > 2.5 && s.surge <= 2.5) music(events, ports[s.lane + 9])
  if (last > 0 && s.surge <= 0) {
    for (const p of choir) if (laneAt(p.x) === s.lane) damage(w, p, Math.ceil(p.maxHp * 0.24) + 12, events)
  }
  if (s.surge < -1.2) {
    s.lane = (s.lane + (e.hp < e.maxHp / 2 ? 2 : 1)) % 3
    s.surge = e.hp < e.maxHp / 2 ? 4.8 : 6.5
  }
}

export function validCoast(w) {
  const s = w.eirn,
    bosses = w.enemies.filter((e) => e.vessa)
  if (s == null) return !bosses.length
  const int = (k, max) => Number.isSafeInteger(s[k]) && s[k] >= 0 && s[k] <= max
  return (
    int('mask', 7) &&
    int('lane', 2) &&
    int('bell', 2) &&
    int('run', Number.MAX_SAFE_INTEGER) &&
    ['exposed', 'surge', 'alone', 'until', 'renew'].every((k) => Number.isFinite(s[k])) &&
    s.exposed >= 0 &&
    s.exposed <= VEIL &&
    s.surge >= -1.2 &&
    s.surge <= 7 &&
    s.alone >= 0 &&
    s.alone <= 45 &&
    s.until >= 0 &&
    s.renew >= 0 &&
    typeof s.fighting === 'boolean' &&
    bosses.length === Number(s.fighting) &&
    (!s.fighting || (s.run > 0 && bosses[0].kind === 'warden' && bosses[0].hp > 0 && inNave(bosses[0])))
  )
}
