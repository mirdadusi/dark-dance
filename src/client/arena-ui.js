import { inArena } from '../world/arena.js'
import { LIMIT } from '../world/places.js'
import { esc } from './expansion.js'
const seconds = (until, w) => Math.max(0, Math.ceil(until - w.time)) + 's'
const nearby = (w, p) =>
  Object.values(w.players).filter(
    (q) => p.id !== q.id && q.hp > 0 && Math.hypot(p.x - q.x, p.z - q.z) <= 15 && inArena(p) === inArena(q),
  )
const eligible = (p) => Math.max(Math.abs(p.x), Math.abs(p.z)) <= LIMIT

export function duelObjective(w, p) {
  const d = p.duel
  if (d) {
    const count = d.starts > w.time ? 'Ready in ' + seconds(d.starts, w) : seconds(d.until, w) + ' left'
    const title = d.phase === 'received' ? 'Challenged by ' : d.phase === 'sent' ? 'Invited ' : 'Duel · '
    return [title + d.name, d.phase === 'received' ? 'Respond · ' + seconds(d.until, w) : count]
  }
  if (inArena(p)) return ['The Cinder Ring', 'Duels & return']
  if (p.markUntil > w.time) return ['Cinder mark · ' + seconds(p.markUntil, w), '−25% damage']
}
export function duelKey(w, p) {
  return [
    p.duel?.id,
    p.duel?.phase,
    p.markUntil > w.time,
    inArena(p),
    eligible(p),
    ...nearby(w, p).map((q) => q.id),
  ].join('/')
}
export function duelPanel(w, p, online, cmd, lore) {
  const ring = inArena(p),
    d = p.duel
  const terms = ring
    ? 'Practise for 90 seconds. Both mages recover their original health, mana and cooldowns. No loot, rewards or penalties.'
    : 'A field victory marks the winner for two minutes. Your characters deal 25% less damage during that time, except in the ring and sieges.'
  const mark =
    p.markUntil > w.time
      ? '<p class="notice">Cinder mark · −25% damage · ' + seconds(p.markUntil, w) + ' remaining</p>'
      : ''
  if (d) {
    const name = esc(d.name)
    const head = '<h3>' + (ring ? 'Practice' : 'Field duel') + ' · ' + name + '</h3>'
    if (d.phase === 'fight')
      return (
        head +
        lore('Your match is live. Yield to end it early.') +
        cmd('resumeSteps', 'Return to duel', 'primary') +
        cmd('duel:yield:' + d.id, 'Yield duel')
      )
    return (
      head +
      lore(terms) +
      (d.phase === 'sent'
        ? lore('Waiting for ' + name + ' to accept.') + cmd('duel:decline:' + d.id, 'Withdraw challenge')
        : cmd('duel:accept:' + d.id, 'Accept challenge', 'primary') + cmd('duel:decline:' + d.id, 'Decline'))
    )
  }
  const visit = ring
    ? cmd('duel:leave', 'Return to the Vale', 'framed')
    : eligible(p)
    ? cmd('duel:enter', 'Enter the Cinder Ring', 'primary')
    : lore('Return to the open Vale to travel to the ring or issue a challenge.')
  if (!ring && !eligible(p)) return mark + visit
  const list = nearby(w, p)
  const opponents = !online
    ? lore('Explore solo or sign in to fight other players.')
    : list.length
    ? list
        .map((q) => cmd('duel:ask:' + esc(q.id), 'Challenge ' + esc(q.name) + ' · Lv. ' + q.level, 'framed'))
        .join('')
    : lore('No other mage within 15 m. Meet a friend here to challenge them.')
  return (
    mark +
    (!ring
      ? lore(
          'Enter together from the open Vale to train without penalties. Travel is available while out of combat.',
        ) + visit
      : '') +
    '<h3>' +
    (ring ? 'Practice duels' : 'Field duels') +
    '</h3>' +
    lore(terms) +
    opponents +
    (ring ? visit : '')
  )
}
