// One consensual siege per world. Announcements and user actions carry a siege
// id so an answer delayed in transit cannot join the next battle.
import { CASTLES, interiorAt } from '../world/places.js'
import { walkable } from '../world/land.js'
import { arenaZone } from '../world/arena.js'
import { dueling, duelOpponent, endDuel } from './arena.js'

const invitation = 60
const preparation = 4
const defense = 120
const grace = 25
const aligned = (war, clan) => !!war && (war.attack === clan || war.defend === clan)

export const validWarAction = (action) =>
  /^war:(challenge:[01]:c[a-f0-9]{12}|(accept|cancel|rally):[1-9]\d{0,15})$/.test(action)

export function clanLocked(w, hero, data) {
  return aligned(w.war, data.action === 'join' ? data.id : hero.clan)
}

export function isFighter(w, p) {
  return !!p && w.war?.phase === 'siege' && w.war.roster.includes(p.id)
}

export function opponent(w, p, q) {
  if (duelOpponent(p, q)) return true
  return (
    isFighter(w, p) &&
    isFighter(w, q) &&
    p.clan !== q.clan &&
    interiorAt(p.x) === w.war.castle &&
    interiorAt(q.x) === w.war.castle
  )
}

export function siegeTarget(war) {
  const x = CASTLES[war.castle].cx
  return war.breached
    ? { x, z: -6, radius: 2.7, seconds: 5, name: 'Throne' }
    : { x, z: 2, radius: 2.7, seconds: 4, name: 'Gate' }
}

function announce(w, events, stage, message, winner) {
  const { castle, caller } = w.war
  events.push({ type: 'war', stage, message, castle, winner, id: caller, ...siegeTarget(w.war) })
}

function cancel(w, events, message) {
  announce(w, events, 'cancel', message)
  w.war = null
}

function spawn(w, p) {
  const { war } = w
  const attacking = p.clan === war.attack
  const blockers = Object.values(w.players).filter((q) => p !== q && q.hp > 0)
  const rows = attacking ? [10, 11.3, 8.7, 7.4, 6.1] : [-7, -5.7, -4.4, -3.1, -1.8]
  const cx = CASTLES[war.castle].cx
  // The first row is the original private party formation. Extra ranks
  // let even a 31-to-one public siege start without stacking mages.
  let x = cx,
    z = rows[0]
  for (const row of rows) {
    const dx = [0, -1.45, 1.45, -2.9, 2.9, -4.35, 4.35, -5.8, 5.8].find(
      (s) => walkable(cx + s, row) && blockers.every((q) => Math.hypot(q.x - cx - s, q.z - row) > 1),
    )
    if (dx == null) continue
    x = cx + dx
    z = row
    break
  }
  Object.assign(p, {
    x,
    z,
    yaw: attacking ? Math.PI : 0,
    hp: p.maxHp,
    mp: p.maxMp,
    frozen: 0,
    respawn: 0,
    combat: 0,
    hurt: 0,
    safe: 1.5,
    rescue: 0,
  })
  p.cd.fill(0)
}

function deploy(w, p, events) {
  // Receiving a duel invitation cannot prevent a defender from rallying.
  if (p.duel) endDuel(w, p, events, 'Challenge withdrawn for a siege.')
  const { x: fromX, z: fromZ } = p
  w.war.roster.push(p.id)
  w.bolts = w.bolts.filter((b) => b.owner !== p.id)
  spawn(w, p)
  events.push({
    type: 'travel',
    id: p.id,
    fromX,
    fromZ,
    x: p.x,
    z: p.z,
    name: CASTLES[w.war.castle].name,
  })
}

// The stored roster, never a client flag, determines who can rejoin. A fighter
// still down when the battle ended offline comes back alive in the quiet hall.
export function resumeSiege(w, hero, player) {
  if (isFighter(w, hero)) {
    if (interiorAt(hero.x) !== w.war.castle) {
      hero.clan = player.clan
      spawn(w, hero)
    }
    hero.frozen = player.frozen > 0 ? Math.min(player.frozen, 1.2) : 0
    hero.respawn = hero.hp > 0 ? 0 : player.respawn > 0 ? Math.min(player.respawn, 8) : 8
  } else if (player.respawn > 0 && !hero.hp) {
    hero.hp = hero.maxHp
    hero.rescue = 0
  }
}

function canDeploy(p) {
  return p?.hp > 0 && !p.combat && !p.gust && !dueling(p) && !arenaZone(p.x)
}

export function warAction(w, p, action, events, notice) {
  const { war, clans, players, crowns } = w
  const [, verb, n, rival] = action.split(':')
  const index = Number(n)
  if (!clans[p.clan] || p.id === 'me') return notice('Join a clan in multiplayer to wage war.')
  if (verb === 'challenge') {
    if (war) return notice('A challenge or siege is already underway.')
    if (w.won || !canDeploy(p)) return notice('Challenge a rival outside combat.')
    if (rival === p.clan || !clans[rival]) return notice('Choose a rival clan.')
    if (!Object.values(players).some((q) => q.clan === rival))
      return notice('The defending clan needs an online mage.')
    if (crowns[index] && crowns[index].clan !== rival)
      return notice('Challenge the current ruler or choose a free castle.')
    w.war = {
      id: ++w.serial,
      phase: 'challenge',
      castle: index,
      attack: p.clan,
      defend: rival,
      caller: p.id,
      remaining: invitation,
      prep: 0,
      paused: null,
      grace,
      roster: [],
      breached: false,
      progress: 0,
      contested: false,
      kills: [0, 0],
    }
    return announce(
      w,
      events,
      'challenge',
      clans[p.clan].name + ' challenges ' + clans[rival].name + ' at ' + CASTLES[index].name + '.',
    )
  }
  if (!war || war.id !== index || !aligned(war, p.clan)) return notice('No matching siege for your clan.')
  if (war.phase === 'challenge' && verb === 'cancel') {
    if (war.caller !== p.id && p.clan !== war.defend)
      return notice('Only the challenger or a defender can cancel.')
    return cancel(w, events, p.name + ' called off the challenge.')
  }
  if (w.won || !canDeploy(p)) return notice('Join the siege outside combat.')
  if (war.phase === 'siege' && verb === 'rally') {
    if (isFighter(w, p)) return notice('You are already fighting.')
    deploy(w, p, events)
    return announce(w, events, 'rally', p.name + ' joined the siege for ' + clans[p.clan].name + '.')
  }
  if (war.phase !== 'challenge' || verb !== 'accept' || p.clan !== war.defend)
    return notice('Only defenders can accept a challenge.')
  const caller = players[war.caller]
  if (!canDeploy(caller)) return notice('The challenger must be online and outside combat.')
  const i = war.castle
  if (crowns[i] && crowns[i].clan !== war.defend) return cancel(w, events, 'Another clan claimed the castle.')
  if (Object.values(players).some((q) => q !== p && q !== caller && interiorAt(q.x) === i))
    return notice('Wait for the other visitors to leave the castle.')
  // Defenders replace the garrison. No XP or PvE loot for the dismissed guards.
  w.enemies = w.enemies.filter((e) => e.castle !== i)
  w.bolts = w.bolts.filter((b) => interiorAt(b.x) !== i)
  w.entered[i] = true
  war.phase = 'siege'
  war.remaining = defense
  war.prep = preparation
  deploy(w, caller, events)
  deploy(w, p, events)
  announce(w, events, 'siege', 'Battle for ' + CASTLES[i].name + ' begins.')
}

// Scale by the target's health and compress equipment differences, so friends
// can fight across levels. Armor and offensive upgrades still tip the balance.
export function siegeDamage(target, strength) {
  const ward = 1 + target.defense / 90
  const baseHealth = 120 + 13 * (target.level - 1)
  return Math.max(1, Math.round((baseHealth * 0.11 * strength) / ward))
}

function endSiege(w, events, winner, reason) {
  const { war } = w
  const { castle, roster } = war
  const legion = w.clans[winner]
  const banner = roster.map((id) => w.players[id]).find((p) => p?.clan === winner)
  legion.wins = (legion.wins || 0) + 1
  w.crowns[castle] = {
    clan: winner,
    name: legion.name,
    color: legion.color,
    by: banner?.name || legion.name,
  }
  w.bolts = w.bolts.filter((b) => !roster.includes(b.owner))
  for (const id of roster) {
    const p = w.players[id]
    if (!p) continue
    if (!p.hp) spawn(w, p)
    p.frozen = p.hurt = p.combat = p.rescue = p.respawn = 0
  }
  announce(w, events, 'victory', reason + ' ' + legion.name + ' holds ' + CASTLES[castle].name + '.', winner)
  w.war = null
}

const elapse = (s, dt) => (s <= dt + 1e-8 ? 0 : s - dt)

export function tickWar(w, dt, events) {
  const { war } = w
  if (!war || w.won) return
  if (war.phase === 'challenge') {
    war.remaining = elapse(war.remaining, dt)
    if (!war.remaining) cancel(w, events, 'The challenge expired.')
    return
  }
  const fighters = war.roster.map((id) => w.players[id]).filter(Boolean)
  const active = new Set(fighters.map((p) => p.clan))
  if (active.size < 2) {
    // When only one side has loaded after a restart, it gets no free capture.
    war.paused = active.has(war.attack) ? war.defend : war.attack
    war.grace = elapse(war.grace, dt)
    if (war.grace) return
    if (!active.size) {
      if (!w.crowns[war.castle]) w.entered[war.castle] = false
      return cancel(w, events, 'Both armies withdrew.')
    }
    return endSiege(w, events, active.values().next().value, 'The other army withdrew.')
  }
  war.paused = null
  war.grace = grace
  if (war.prep) {
    war.prep = elapse(war.prep, dt)
    return
  }
  for (const p of fighters) {
    if (p.hp) continue
    p.respawn = elapse(p.respawn, dt)
    if (!p.respawn) {
      spawn(w, p)
      events.push({ type: 'revive', id: p.id, x: p.x, z: p.z })
    }
  }
  const { x, z, radius, seconds } = siegeTarget(war)
  const holding = new Set()
  for (const p of fighters) {
    if (p.hp > 0 && Math.hypot(p.x - x, p.z - z) <= radius) holding.add(p.clan)
  }
  war.contested = holding.size === 2
  if (!war.contested) {
    if (holding.has(war.attack)) war.progress += dt
    else if (holding.has(war.defend)) war.progress = elapse(war.progress, dt)
  }
  if (war.progress + 1e-8 >= seconds) {
    if (war.breached) return endSiege(w, events, war.attack, 'The throne fell.')
    war.breached = true
    war.progress = 0
    announce(w, events, 'breach', 'Gate breached. Fight for the throne!')
  }
  war.remaining = elapse(war.remaining, dt)
  if (!war.remaining) endSiege(w, events, war.defend, 'Time expired.')
}

// Parties save with an empty online map. Validate against the persistent clan
// membership lists instead of requiring both fighters to be connected.
export function validWarSave(w) {
  const war = w.war
  if (war == null) return true
  const between = (n, high) => Number.isFinite(n) && n >= 0 && n <= high
  const sides = [w.clans[war.attack]?.members, w.clans[war.defend]?.members]
  return (
    Number.isSafeInteger(war.id) &&
    war.id > 0 &&
    war.id <= w.serial &&
    Number.isInteger(war.castle) &&
    !!CASTLES[war.castle] &&
    war.attack !== war.defend &&
    sides.every(Array.isArray) &&
    sides[0].includes(war.caller) &&
    between(war.remaining, defense) &&
    between(war.prep, preparation) &&
    (war.paused === null || aligned(war, war.paused)) &&
    between(war.grace, grace) &&
    typeof war.breached === 'boolean' &&
    typeof war.contested === 'boolean' &&
    between(war.progress, siegeTarget(war).seconds) &&
    Array.isArray(war.kills) &&
    war.kills.length === 2 &&
    war.kills.every((n) => Number.isSafeInteger(n) && n >= 0) &&
    Array.isArray(war.roster) &&
    new Set(war.roster).size === war.roster.length &&
    war.roster.every((id) => sides.some((team) => team.includes(id))) &&
    ((war.phase === 'challenge' && war.roster.length === 0) ||
      (war.phase === 'siege' &&
        war.roster.includes(war.caller) &&
        war.roster.some((id) => sides[1].includes(id))))
  )
}
