import { t as tr } from '../i18n/index.js'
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
    const count =
      d.counterUntil > w.time
        ? tr('ring.counter', { time: seconds(d.counterUntil, w) })
        : d.guardUntil > w.time
        ? tr('ring.guard')
        : d.starts > w.time
        ? `${tr('ring.readyIn')} ` + seconds(d.starts, w)
        : tr('ring.timeLeft', { time: seconds(d.until, w) })
    const title =
      d.phase === 'received'
        ? `${tr('ring.challengedBy')} `
        : d.phase === 'sent'
        ? `${tr('ring.invited')} `
        : `${tr('ring.duel')} `
    return [title + d.name, d.phase === 'received' ? `${tr('ring.respond')} ` + seconds(d.until, w) : count]
  }
  if (inArena(p)) return ['The Cinder Ring', tr('ring.duelsReturn')]
  if (p.markUntil > w.time)
    return [`${tr('ring.cinderMark')} ` + seconds(p.markUntil, w), tr('ring.25Damage')]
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
  const terms = ring ? tr('ring.practiseFor90SecondsBothMages') : tr('ring.aFieldVictoryMarksTheWinner')
  const mark =
    p.markUntil > w.time
      ? `<p class="notice">${tr('ring.cinderMark25Damage')} ` +
        tr('ring.markTime', { time: seconds(p.markUntil, w) }) +
        '</p>'
      : ''
  if (d) {
    const name = esc(d.name)
    const head = '<h3>' + (ring ? tr('ring.practice') : tr('ring.fieldDuel')) + ' · ' + name + '</h3>'
    if (d.phase === 'fight')
      return (
        head +
        lore(tr('ring.yourMatchIsLiveYieldTo')) +
        lore(tr('ring.parry')) +
        cmd('resumeSteps', tr('ring.returnToDuel'), 'primary') +
        cmd('duel:yield:' + d.id, tr('ring.yieldDuel'))
      )
    return (
      head +
      lore(terms) +
      lore(tr('ring.parry')) +
      (d.phase === 'sent'
        ? lore(tr('ring.wait', { name })) + cmd('duel:decline:' + d.id, tr('ring.withdrawChallenge'))
        : cmd('duel:accept:' + d.id, tr('ring.acceptChallenge'), 'primary') +
          cmd('duel:decline:' + d.id, tr('ring.decline')))
    )
  }
  const visit = ring
    ? cmd('duel:leave', tr('ring.returnToTheVale'), 'framed')
    : eligible(p)
    ? cmd('duel:enter', tr('ring.enterTheCinderRing'), 'primary')
    : lore(tr('ring.returnToTheOpenValeTo'))
  if (!ring && !eligible(p)) return mark + visit
  const list = nearby(w, p)
  const opponents = !online
    ? lore(tr('ring.exploreSoloOrSignInTo'))
    : list.length
    ? list
        .map((q) =>
          cmd(
            'duel:ask:' + esc(q.id),
            `${tr('ring.challenge')} ` + esc(q.name) + ` ${tr('ring.lv')} ` + q.level,
            'framed',
          ),
        )
        .join('')
    : lore(tr('ring.noOtherMageWithin15M'))
  return (
    mark +
    (!ring ? lore(tr('ring.enterTogetherFromTheOpenVale')) + visit : '') +
    '<h3>' +
    (ring ? tr('ring.practiceDuels') : tr('ring.fieldDuels')) +
    '</h3>' +
    lore(terms) +
    lore(tr('ring.parry')) +
    opponents +
    (ring ? visit : '')
  )
}
