import { vaultRoutes } from '../expeditions/vaults/vault-ui.js'
import { BUILDINGS } from '../world/houses.js'
import { VILLAGES, WAYPOINTS, atExit, buildingAt, interiorAt, entrance } from '../world/places.js'
import { speakers, storyProps, storyProgress, storyMask, stories } from '../world/stories.js'
import { hiddenDoors } from '../world/vigil.js'
import { streetPeople } from '../world/streets.js'
import { atWaystone } from '../core/sim.js'
import './districts.css'

export function journalTabs(city) {
  return `<nav class="districtTabs" aria-label="Quest journals"><button data-do="quests" aria-pressed="${!city}">Village oaths</button>
    <button data-do="stories" aria-pressed="${city === true}">City stories</button><button data-do="pilgrims" aria-pressed="${city === 2}">Elder tales</button><button data-do="vows" aria-pressed="${city === 3}">Vaults</button></nav>`
}
export function mapTabs(town, falls = false) {
  return `<nav class="districtTabs" aria-label="Atlas">
  ${['World', ...VILLAGES.map((v) => v.name), ...(falls ? ['Falls'] : [])].map((name, i) => `<button aria-pressed="${town === i - 1}" data-do="atlas:${i - 1}">${name}</button>`).join('')}<button data-do="horizon">Atlas</button></nav>`
}

function route(action, name, detail, color, symbol = '◇', lock = false) {
  return `<button data-do="${action}" class="wayRoute" style="--way:${color}" ${lock ? 'disabled' : ''}>
  <span>${symbol}</span><b>${name}<small>${detail}</small></b></button>`
}
function layout(html) {
  return `<div class="worldmap townMap"><div><canvas id="chart" width="1040" height="1040"></canvas><small id="mapGoal"></small></div>
  <div class="routes">${html}</div></div>`
}
export const nearTown = (p, i) => {
  const town = VILLAGES[i]
  // The Rookhaven market is at its eastern gate, close to Sanctuary.
  return Math.hypot(p.x - (i === 0 ? -37 : town.x), p.z - town.z) <= 31
}
export function cityPanel(p, town) {
  const here = nearTown(p, town)
  const travel = !here && (atWaystone(p) || nearTown(p, 1 - town))
  const lock = (!here && !travel) || p.combat > 0
  let body = `<h3>${VILLAGES[town].name}</h3>
    <small>${p.combat > 0 ? 'Finish fighting to use a guide.' : here ? 'Choose a door to walk there.' : travel ? (atWaystone(p) ? 'Free travel to the market, then walk to the door.' : 'Walk to the local waystone, travel for free, then walk to the door.') : 'Reach a waystone or travel here using the world map.'}</small>`
  BUILDINGS.forEach((b, i) => {
    if (b.town !== town) return
    const status = storyProgress(p, i)
    body += route(
      'guide:' + i,
      b.name,
      speakers[i].name +
        ' · ' +
        (status.paid ? 'Fulfilled' : status.ready ? 'Reward' : status.taken ? 'In progress' : 'Quest'),
      b.color,
      '✧',
      lock,
    )
  })
  body += route(
    'guide:market' + town,
    'Market square',
    VILLAGES[town].trader + ' · Merchant',
    '#c8b791',
    '✤',
    lock,
  )
  return layout(body)
}

export function floorPanel(p, w, index) {
  const status = storyProgress(p, index)
  const b = BUILDINGS[index],
    npc = speakers[index]
  let body = `<h3>${stories[index].name}</h3><small>${status.paid ? 'Fulfilled' : status.ready ? 'Your reward is ready' : status.taken ? status.count + ' / ' + status.total + ' complete' : 'Speak with ' + npc.name + ' to begin.'}</small>`
  body += route('guide:' + index, npc.name, npc.role, npc.color, '✧')
  const mask = storyMask(p, index)
  for (const prop of storyProps.filter((o) => o.building === index)) {
    const lit = mask & (1 << prop.index)
    body += route(
      'guide:prop' + prop.index,
      prop.name,
      lit ? 'Complete' : status.taken ? prop.verb : 'Visit',
      b.color,
      lit ? '✓' : '◇',
    )
  }
  const passage = hiddenDoors.find((d) => d.room === index)
  if (passage && p.caches === 7) body += route('guide:hidden', passage.name, passage.to.name, '#80ffe1', '✧')
  const exit = atExit(w, p, interiorAt(p.x))
  body += route(
    exit ? 'exit' : 'guide:exit',
    exit ? 'Leave building' : 'South exit',
    VILLAGES[b.town].name,
    '#b4d7f0',
    '↓',
  )
  body += '<button class="framed" data-do="stories">City stories</button>' + vaultRoutes(w,p)
  return layout(body)
}

export function destination(p, id) {
  const index = buildingAt(p.x)
  if (index !== -1) {
    if (id === 'hidden' && p.caches === 7) return hiddenDoors.find((d) => d.room === index)
    if (id === 'exit') return { ...entrance(interiorAt(p.x)), name: 'South exit', range: 1.55 }
    if (id.startsWith('prop')) {
      const prop = storyProps.find((o) => o.building === index && o.index === Number(id.slice(4)))
      return prop ? { ...prop, range: 2.55 } : null
    }
    if (Number(id) === index) return { ...speakers[index], range: 2.1 }
    return null
  }
  if (interiorAt(p.x) >= 0) return null
  if (id.startsWith('market')) {
    const town = Number(id.slice(6))
    if (VILLAGES[town]) return { ...WAYPOINTS[town + 1], name: 'Market square', town, range: 0.85 }
    return null
  }
  const b = BUILDINGS[Number(id)]
  return b ? { ...b, range: 1.2 } : null
}

export function streetPanel(i, detail, inside = false) {
  const who = streetPeople[i],
    b = BUILDINGS[who.building]
  return `<div class="streetTalk">
    <div class="streetPortrait"><canvas id="speaker" width="456" height="512"></canvas></div>
    <section><small>${who.role} · ${VILLAGES[b.town].name}</small>
    <p>“${detail ? who.detail : who.line}”</p>
    ${detail && inside ? '<small>Leave through the south door to follow directions.</small>' : detail ? `<button class="framed" data-do="guide:${who.building}">Walk to ${b.name}</button>` : `<button class="framed" data-do="ask">Tell me about ${b.name}</button>`}
    <button class="menuBtn" data-do="done">Farewell</button></section>
  </div>`
}
