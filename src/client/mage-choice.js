import { t as tr } from '../i18n/index.js'
import { lineages, lineageOf, traits, likeness } from '../core/lineage.js'
import './mage-choice.css'

const choices = ['woman', 'man']
const title = (id) => (id === 'woman' ? tr('entry.woman') : tr('entry.man'))

// Use stills of our sculpt on the entry screens to keep WebGL and the
// Three.js chunk off the critical sign-in path. The mirror uses the live rig.
export function mageChoice(appearance, label = tr('entry.newMage'), lineage = 'human') {
  return `<div class="mageChoice" role="group" aria-label="${label}">
    <span>${label}</span>
    <div class="lineageOptions">${lineages
      .map(
        (row) =>
          `<button type="button" data-lineage="${row.id}" aria-pressed="${row.id === lineage}">${
            tr('entry.' + row.id)
          }</button>`,
      )
      .join('')}</div>
    ${choices
      .map(
        (id) =>
          `<button type="button" data-appearance="${id}" aria-pressed="${
            id === appearance
          }"><i class="likeness ${likeness({ appearance: id, ...traits(lineage) })}"></i>${title(
            id,
          )}</button>`,
      )
      .join('')}
  </div>`
}
export function mountChoice(container, onPick) {
  const selector = container.querySelector('.mageChoice')
  if (!selector) return
  for (const field of ['lineage', 'appearance']) {
    const buttons = selector.querySelectorAll('[data-' + field + ']')
    for (const button of buttons)
      button.onclick = () => {
        for (const option of buttons) option.ariaPressed = String(option === button)
        const lineage = selector.querySelector('[data-lineage][aria-pressed=true]').dataset.lineage
        const gate = container.querySelector('.gateArt')
        if (gate) gate.dataset.lineageArt = lineage
        for (const look of selector.querySelectorAll('[data-appearance]'))
          look.querySelector('i').className =
            'likeness ' + likeness({ appearance: look.dataset.appearance, ...traits(lineage) })
        onPick(selector.querySelector('[data-appearance][aria-pressed=true]').dataset.appearance, lineage)
      }
  }
}

export function mirrorLink(p) {
  const appearance = p.appearance === 'woman' ? 'woman' : 'man'
  return `<button class="studyMagic mirrorLink" data-do="appearance">
    <i class="likeness ${likeness(p)}"></i><span>${tr('entry.appearance')}</span><small>${lineageOf(p).title + ' · '}${title(
    appearance,
  )} ›</small></button>`
}
export function mirrorPanel(p) {
  return `<div class="mirror">
    <div class="regalia" tabindex="0" role="group" aria-label="${tr('entry.rotateYourMageByDraggingOr')}">
      <canvas id="speaker" width="456" height="512" aria-label="${tr('entry.yourMage')}"></canvas>
      <small>${tr('entry.dragToTurn')}</small>
    </div>
    <div class="mirrorControls">
      <div class="mirrorZoom" role="group" aria-label="${tr('entry.previewDistance')}">
        <button data-zoom="face" aria-pressed="true">${tr('entry.portrait')}</button>
        <button data-zoom="armor" aria-pressed="false">${tr('entry.armor')}</button>
        <button data-zoom="whole" aria-pressed="false">${tr('entry.fullFigure')}</button>
      </div>
      <label class="mirrorFocus">${tr('entry.zoom')}
        <input type="range" min="100" max="155" step="5" value="100" aria-label="${tr('entry.zoom')}">
        <output>100%</output>
      </label>
      <div class="mirrorZoom" role="group" aria-label="${tr('entry.lighting')}">
        <button data-light="studio" aria-pressed="true">${tr('entry.studio')}</button>
        <button data-light="dawn" aria-pressed="false">${tr('entry.dawn')}</button>
        <button data-light="forge" aria-pressed="false">${tr('entry.forge')}</button>
      </div>
      ${mageChoice(p.appearance, tr('entry.yourMage'), lineageOf(p).id)}
      <p>${tr('entry.yourEquipmentSpellsAndProgressStay')}</p>
      <button class="primary" id="keepAppearance">${tr('entry.apply')}</button>
    </div>
  </div>`
}
export function mountMirror(panel, portrait, p, apply) {
  const display = {
    appearance: p.appearance,
    darkElf: p.darkElf,
    dwarf: p.dwarf,
    starMantle: p.starMantle,
    school: p.school,
    weapon: p.weapon,
    armor: p.armor,
    forged: p.forged,
    eirnQuest: p.eirnQuest,
    sunMantle: p.sunMantle,
    framing: 'face',
    zoom: 1,
    light: 'studio',
    yaw: 0.23,
  }
  const canvas = () => panel.querySelector('#speaker')
  const preview = () => portrait.show(canvas(), 'mage', display)
  preview()
  mountChoice(panel, (appearance, lineage) => {
    Object.assign(display, traits(lineage))
    display.appearance = appearance
    preview()
  })
  const slider = panel.querySelector('.mirrorFocus input')
  const viewport = panel.querySelector('.regalia')
  slider.oninput = () => {
    display.zoom = slider.valueAsNumber / 100
    panel.querySelector('.mirrorFocus output').value = slider.value + '%'
  }
  for (const group of panel.querySelectorAll('.mirrorZoom')) {
    const buttons = group.querySelectorAll('button')
    for (const button of buttons)
      button.onclick = () => {
        for (const option of buttons) option.ariaPressed = String(option === button)
        if (button.dataset.zoom) {
          display.framing = button.dataset.zoom
          slider.value = '100'
          slider.oninput()
        } else {
          viewport.dataset.light = display.light = button.dataset.light
        }
        preview()
      }
  }
  viewport.onkeydown = (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    display.yaw += ((event.key === 'ArrowLeft' ? -1 : 1) * Math.PI) / 12
  }
  let fromX
  viewport.onpointerdown = (event) => {
    viewport.setPointerCapture(event.pointerId)
    fromX = event.clientX
  }
  viewport.onpointermove = (event) => {
    if (!viewport.hasPointerCapture(event.pointerId)) return
    display.yaw += ((event.clientX - fromX) * Math.PI * 2) / viewport.clientWidth
    fromX = event.clientX
  }
  panel.querySelector('#keepAppearance').onclick = () => apply(display.appearance, lineageOf(display).id)
}
