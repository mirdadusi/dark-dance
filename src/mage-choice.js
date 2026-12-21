import './mage-choice.css'

const choices = ['woman', 'man']
const title = (id) => (id === 'woman' ? 'Woman' : 'Man')

// Use stills of our sculpt on the entry screens to keep WebGL and the
// Three.js chunk off the critical sign-in path. The mirror uses the live rig.
export function mageChoice(appearance, label = 'New mage', darkElf = false) {
  return `<div class="mageChoice" role="group" aria-label="${label}">
    <span>${label}</span>
    <button type="button" data-lineage="human" aria-pressed="${!darkElf}">Human</button>
    <button type="button" data-lineage="elf" aria-pressed="${darkElf}">Dark elf</button>
    ${choices
      .map(
        (id) =>
          `<button type="button" data-appearance="${id}" aria-pressed="${
            id === appearance
          }"><i class="likeness ${darkElf ? 'elf-' : ''}${id}"></i>${title(id)}</button>`,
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
        const elf = selector.querySelector('[data-lineage="elf"]').ariaPressed === 'true'
        const gate = container.querySelector('.gateArt')
        if (gate) gate.dataset.elf = String(elf)
        for (const look of selector.querySelectorAll('[data-appearance]'))
          look.querySelector('i').className = 'likeness ' + (elf ? 'elf-' : '') + look.dataset.appearance
        onPick(selector.querySelector('[data-appearance][aria-pressed=true]').dataset.appearance, elf)
      }
  }
}

export function mirrorLink(p) {
  const appearance = p.appearance === 'woman' ? 'woman' : 'man'
  return `<button class="studyMagic mirrorLink" data-do="appearance">
    <i class="likeness ${p.darkElf ? 'elf-' : ''}${appearance}"></i><span>Appearance</span><small>${
    p.darkElf ? 'Dark elf · ' : ''
  }${title(appearance)} ›</small></button>`
}
export function mirrorPanel(p) {
  return `<div class="mirror">
    <div class="regalia" tabindex="0" role="group" aria-label="Rotate your mage by dragging or using the left and right arrow keys">
      <canvas id="speaker" width="456" height="512" aria-label="Your mage"></canvas>
      <small>Drag to turn</small>
    </div>
    <div class="mirrorControls">
      <div class="mirrorZoom" role="group" aria-label="Preview distance">
        <button data-zoom="face" aria-pressed="true">Portrait</button>
        <button data-zoom="armor" aria-pressed="false">Armor</button>
        <button data-zoom="whole" aria-pressed="false">Full figure</button>
      </div>
      <label class="mirrorFocus">Zoom
        <input type="range" min="100" max="155" step="5" value="100" aria-label="Zoom">
        <output>100%</output>
      </label>
      <div class="mirrorZoom" role="group" aria-label="Lighting">
        <button data-light="studio" aria-pressed="true">Studio</button>
        <button data-light="dawn" aria-pressed="false">Dawn</button>
        <button data-light="forge" aria-pressed="false">Forge</button>
      </div>
      ${mageChoice(p.appearance, 'Your mage', p.darkElf)}
      <p>Your equipment, spells and progress stay with you.</p>
      <button class="primary" id="keepAppearance">Apply</button>
    </div>
  </div>`
}
export function mountMirror(panel, portrait, p, apply) {
  const display = {
    appearance: p.appearance,
    darkElf: p.darkElf,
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
  mountChoice(panel, (appearance, darkElf) => {
    display.darkElf = darkElf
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
  panel.querySelector('#keepAppearance').onclick = () => apply(display.appearance, display.darkElf)
}
