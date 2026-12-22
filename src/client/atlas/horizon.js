import { t as tr } from '../../i18n/index.js'
import { charts, paintSeas } from './sea-chart.js'
import { WAYPOINTS } from '../../world/places.js'

import { mountShores, shorePanel } from './shores-ui.js'
import { continents } from './crossings.js'
export { continents }

const at = (list, i) => (Number.isInteger(i) && i >= 0 && i < list.length ? list[i] : null)
export function crossing(i) {
  const land = at(continents, i)
  return land ? WAYPOINTS.findIndex((w) => w.name === land.origin) : -1
}

export function expedition(i, j) {
  const land = at(continents, i)
  const area = land && at(land.areas, j)
  if (!area) return ''
  return `<div class="seaKicker">${
    i === 0 ? tr('map.playCoast') : i === 1 ? tr('map.playDesert') : tr('map.playFjords')
  } · ${tr('map.level')} ${land.areas[0].level}–${land.areas.at(-1).level}</div>
    <h3>${land.name}</h3>
    <div class="seaSubtitle">${land.climate}</div>
    <div class="seaStops" role="group" aria-label="${tr('map.areas', { land: land.name })}">
      ${land.areas
        .map(
          (a, n) =>
            `<button data-stop="${n}" aria-pressed="${n === j}"><span>${['I', 'II', 'III'][n]}</span>${
              a.name
            }<small>${tr('map.level')} ${a.level}</small></button>`,
        )
        .join('')}
    </div>
    <div class="seaTale" aria-live="polite">
      <strong>${area.boss ? tr('map.boss') + ' · ' + area.boss : tr('map.quest') + ' · ' + land.quest}</strong>
      <p>${area.story}</p>
      <div>${area.task}</div>
    </div>
    ${
      crossing(i) === -1
        ? ''
        : `<button class="seaOrigin">${tr('map.locate', { origin: land.origin })}<span aria-hidden="true"> ↗</span><small>${tr('map.show')}</small></button>`
    }`
}

export function horizonPanel() {
  return `<div class="seaLayout">
    <div class="seaPlate">
      <div class="seaPaper">
        <canvas aria-label="${tr('map.crossings')}" width="1400" height="960"></canvas>
        <span class="seaHome">Ashen Vale</span>
        ${continents
          .map(
            (land, i) =>
              `<button data-land="${i}" style="${position(charts[i].label)};--tint:${
                land.color
              }" aria-label="${tr('map.explore', { land: land.name })}">${land.name}</button>`,
          )
          .join('')}
        <div class="seaPins"></div>
      </div>
      <div class="seaKey"><span>${tr('map.openCrossings')}</span><button data-future>${tr('map.far')} ↗</button><button data-surveys>${tr('map.new')} ↗</button></div>
    </div>
    <div class="seaBook"></div>
    <div class="seaFoot"></div>
  </div>${shorePanel()}`
}
const position = ([x, y]) => `left:${x / 7}%;top:${y / 4.8}%`

export function mountHorizon(panel, locate, studio) {
  mountShores(panel, studio)
  const page = panel.querySelector('.seaLayout')
  const book = page.querySelector('.seaBook')
  const lands = page.querySelectorAll('[data-land]')
  const pins = page.querySelector('.seaPins')
  let selected = 0
  function display(i, j) {
    const text = expedition(i, j)
    if (!text) return
    selected = i
    book.innerHTML = text
    const footer = page.querySelector('.seaFoot')
    const origin = book.querySelector('.seaOrigin')
    footer.replaceChildren()
    if (origin) footer.append(origin)
    book.style.setProperty('--tint', continents[i].color)
    book.scrollTop = 0
    lands.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
    pins.innerHTML = charts[i].stops
      .map(
        (coords, k) =>
          `<button tabindex="-1" aria-label="${
            continents[i].areas[k].name
          }" data-pin="${k}" style="${position(coords)}"></button>`,
      )
      .join('')
    paintSeas(page.querySelector('canvas'), i, j)
  }
  display(0, 0)
  page.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const { land, stop, pin } = button.dataset
    if (land != null) return display(Number(land), 0)
    if (stop != null || pin != null) {
      display(selected, Number(stop ?? pin))
      if (stop != null) book.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
    }
    if (button.classList.contains('seaOrigin')) locate(crossing(selected))
  }
}
