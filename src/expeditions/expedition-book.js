import { t as tr, label as localName } from '../i18n/index.js'
// The quest rules decide the next action. These shared controls only present it.
import { WAYPOINTS } from '../world/places.js'
import { xpFor, xpUntil } from '../core/ascent.js'

export function travelCard(p, free, here, { dock, command, style, destination, crossing, levels }) {
  const action = here ? command : (free ? 'travel:' : 'scroll:1:') + WAYPOINTS.indexOf(dock)
  const disabled = p.combat > 0 || (!here && !free && !p.scrolls[1])
  return `<button data-do="${action}" class="${style}Cross" ${disabled ? 'disabled' : ''}>
    <b>${here ? tr('journey.book.boardFor') + destination : destination + tr('journey.book.lv') + levels}</b>
    <small>${
      here ? crossing : free ? tr('journey.book.travelTo') + dock.name : dock.name + tr('journey.book.1PassageScroll')
    }</small></button>`
}

export function travelBook(
  p,
  {
    style,
    speaker,
    continent,
    chapter,
    chapters = 3,
    title,
    dialogue,
    hint,
    reward,
    claimed,
    action,
    goal,
    controls,
  },
) {
  const roman = ['I', 'II', 'III', 'IV']
  const [gold, xp, power] = reward
  const earned = Math.min(xp, xpFor(p.level), xpUntil(p))
  const prize =
    gold + tr('quest.eirn.gold') + (earned ? ' · ' + earned + ' XP' : '') + (power ? ' · +' + power + tr('journey.book.power') : '')
  return `<section class="seaStory sunStory ${style}Story">
    <div class="ePortrait sunPortrait"><canvas id="speaker" width="456" height="512" aria-label="${tr('journey.book.portrait')}"></canvas><strong>${speaker}</strong></div>
    <div class="eText"><small>${continent} &nbsp; / &nbsp; ${tr('journey.book.chapter', { chapter: roman[chapter], total: roman[chapters - 1] })}</small>
    <h3>${title}</h3><p>${tr('journey.city.quoted', { text: dialogue })}</p>
    <div>${hint}</div><small>${claimed || prize}</small>
    ${
      controls ??
      (action
        ? `<button class="primary" data-do="${action[0]}">${action[1]}</button>`
        : `<button class="framed" data-do="map">${goal.hint} ↗</button>`)
    }</div></section>`
}

export function routeList(
  w,
  p,
  {
    zone,
    points,
    goal,
    near,
    prompt,
    guide,
    gates,
    action,
    label,
    style,
    status,
    attribute,
    connecting = '',
  },
) {
  const keys = [goal.i, ...points.flatMap((v, i) => (v.zone === zone && i !== goal.i ? [i] : []))]
  const rows = keys
    .map((i, j) => {
      const here = near(p, i)
      const choice = here && prompt(w, p)
      const [command, name] = choice || ['guide:' + guide + i, localName(points[i].name)]
      const [done, suffix = ''] = status(i)
      const disabled = (here && !choice) || (p.combat > 0 && (!here || gates.includes(i)))
      return `<button class="seaStep" data-${attribute}-id="${i}" data-do="${command}" ${
        disabled ? 'disabled' : ''
      }><span>${done ? '✓' : j ? '◇' : '✦'}</span>${name}${suffix}</button>`
    })
    .join('')
  return `<section class="coastLog ${style}Log">
   <button class="eOpen" data-do="${action}"><small>${label} ↗</small><strong>${goal.name}</strong></button>
   <small id="${style}Hint">${goal.hint}</small>${connecting}${rows}</section>`
}
