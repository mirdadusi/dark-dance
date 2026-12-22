import { t as tr, label } from '../i18n/index.js'
import { vaultRoutes } from '../expeditions/vaults/vault-ui.js'
import { BUILDINGS } from '../world/houses.js'
import { VILLAGES, WAYPOINTS, atExit, buildingAt, interiorAt, entrance } from '../world/places.js'
import { speakers, storyProps, storyProgress, storyMask, stories } from '../world/stories.js'
import { hiddenDoors } from '../world/vigil.js'
import { streetPeople } from '../world/streets.js'
import { atWaystone } from '../core/sim.js'
import './districts.css'

export function journalTabs(city) {
  return `<nav class="districtTabs" aria-label="${tr('journey.city.journals')}"><button data-do="quests" aria-pressed="${!city}">${tr('journey.city.oaths')}</button>
    <button data-do="stories" aria-pressed="${city === true}">${tr('journey.city.stories')}</button><button data-do="pilgrims" aria-pressed="${city === 2}">${tr('journey.city.elders')}</button><button data-do="vows" aria-pressed="${city === 3}">${tr('journey.city.vaults')}</button></nav>`
}
export function mapTabs(town, falls = false) {
  return `<nav class="districtTabs" aria-label="Atlas">
  ${[tr('journey.city.world'), ...VILLAGES.map((v) => v.name), ...(falls ? [tr('journey.city.falls')] : [])].map((name, i) => `<button aria-pressed="${town === i - 1}" data-do="atlas:${i - 1}">${name}</button>`).join('')}<button data-do="horizon">Atlas</button></nav>`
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
    <small>${p.combat > 0 ? tr('journey.city.finishFightingToUseAGuide') : here ? tr('journey.city.chooseADoorToWalkThere') : travel ? (atWaystone(p) ? tr('journey.city.freeTravelToTheMarketThen') : tr('journey.city.walkToTheLocalWaystoneTravel')) : tr('journey.city.reachAWaystoneOrTravelHere')}</small>`
  BUILDINGS.forEach((b, i) => {
    if (b.town !== town) return
    const status = storyProgress(p, i)
    body += route(
      'guide:' + i,
      b.name,
      speakers[i].name +
        ' · ' +
        (status.paid ? tr('journey.city.fulfilled') : status.ready ? tr('quest.tales.reward') : status.taken ? tr('journey.city.inProgress') : tr('quest.tales.quest')),
      b.color,
      '✧',
      lock,
    )
  })
  body += route(
    'guide:market' + town,
    tr('journey.city.marketSquare'),
    VILLAGES[town].trader + tr('journey.city.merchant'),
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
  let body = `<h3>${stories[index].name}</h3><small>${status.paid ? tr('journey.city.fulfilled') : status.ready ? tr('journey.city.yourRewardIsReady') : status.taken ? status.count + ' / ' + status.total + tr('journey.city.complete') : tr('journey.city.speakToBegin', { name: npc.name })}</small>`
  body += route('guide:' + index, npc.name, label(npc.role), npc.color, '✧')
  const mask = storyMask(p, index)
  for (const prop of storyProps.filter((o) => o.building === index)) {
    const lit = mask & (1 << prop.index)
    body += route(
      'guide:prop' + prop.index,
      label(prop.name),
      lit ? tr('journey.city.completeLabel') : status.taken ? label(prop.verb) : tr('quest.orders.visit'),
      b.color,
      lit ? '✓' : '◇',
    )
  }
  const passage = hiddenDoors.find((d) => d.room === index)
  if (passage && p.caches === 7) body += route('guide:hidden', passage.name, passage.to.name, '#80ffe1', '✧')
  const exit = atExit(w, p, interiorAt(p.x))
  body += route(
    exit ? 'exit' : 'guide:exit',
    exit ? tr('journey.city.leaveBuilding') : tr('journey.city.southExit'),
    VILLAGES[b.town].name,
    '#b4d7f0',
    '↓',
  )
  body += `<button class="framed" data-do="stories">${tr('journey.city.stories')}</button>` + vaultRoutes(w,p)
  return layout(body)
}

export function destination(p, id) {
  const index = buildingAt(p.x)
  if (index !== -1) {
    if (id === 'hidden' && p.caches === 7) return hiddenDoors.find((d) => d.room === index)
    if (id === 'exit') return { ...entrance(interiorAt(p.x)), name: tr('journey.city.southExit'), range: 1.55 }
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
    if (VILLAGES[town]) return { ...WAYPOINTS[town + 1], name: tr('journey.city.marketSquare'), town, range: 0.85 }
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
    <section><small>${label(who.role)} · ${VILLAGES[b.town].name}</small>
    <p>${tr('journey.city.quoted', { text: label(detail ? who.detail : who.line) })}</p>
    ${detail && inside ? `<small>${tr('journey.city.south')}</small>` : detail ? `<button class="framed" data-do="guide:${who.building}">${tr('journey.city.walkTo', { place: b.name })}</button>` : `<button class="framed" data-do="ask">${tr('journey.city.askAbout', { place: b.name })}</button>`}
    <button class="menuBtn" data-do="done">${tr('journey.city.farewell')}</button></section>
  </div>`
}
