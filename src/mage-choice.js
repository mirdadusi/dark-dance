import './mage-choice.css'

const choices = ['woman', 'man']
const title = (id) => (id === 'woman' ? 'Woman' : 'Man')

// Use stills of our sculpt on the entry screens to keep WebGL and the
// Three.js chunk off the critical sign-in path. The mirror uses the live rig.
export function mageChoice(appearance, label = 'New mage') {
  return `<div class="mageChoice" role="group" aria-label="${label}">
    <span>${label}</span>
    ${choices.map((id) => `<button type="button" data-appearance="${id}" aria-pressed="${id === appearance}"><i class="likeness ${id}"></i>${title(id)}</button>`).join('')}
  </div>`
}
export function mountChoice(container, onPick) {
  const selector = container.querySelector('.mageChoice')
  if (!selector) return
  const options = [...selector.querySelectorAll('button')]
  for (const button of options) {
    button.onclick = () => {
      for (const option of options) option.ariaPressed = String(option === button)
      onPick(button.dataset.appearance)
    }
  }
}

export function mirrorLink(p) {
  const appearance = p.appearance === 'woman' ? 'woman' : 'man'
  return `<button class="studyMagic mirrorLink" data-do="appearance">
    <i class="likeness ${appearance}"></i><span>Appearance</span><small>${title(appearance)} ›</small></button>`
}
export function mirrorPanel(p) {
  return `<div class="mirror">
    <div class="regalia">
      <canvas id="speaker" width="456" height="512" aria-label="Your mage"></canvas>
      <small>Drag to turn</small>
    </div>
    <div class="mirrorControls">
      <div class="mirrorZoom" role="group" aria-label="Preview distance">
        <button data-zoom="face" aria-pressed="true">Portrait</button>
        <button data-zoom="whole" aria-pressed="false">Full figure</button>
      </div>
      ${mageChoice(p.appearance, 'Your mage')}
      <p>Change your appearance any time. Your school, equipment and abilities stay the same.</p>
      <button class="primary" id="keepAppearance">Apply</button>
    </div>
  </div>`
}
export function mountMirror(panel, portrait, p, apply) {
  const display = {
    appearance: p.appearance,
    school: p.school,
    weapon: p.weapon,
    armor: p.armor,
    framing: 'face',
    yaw: 0.23,
  }
  const canvas = () => panel.querySelector('#speaker')
  const preview = () => portrait.show(canvas(), 'mage', display)
  preview()
  mountChoice(panel, (appearance) => {
    display.appearance = appearance
    preview()
  })
  const zooms = [...panel.querySelectorAll('[data-zoom]')]
  for (const zoom of zooms) {
    zoom.onclick = () => {
      for (const button of zooms) button.ariaPressed = String(button === zoom)
      display.framing = zoom.dataset.zoom
      preview()
    }
  }
  const viewport = panel.querySelector('.regalia')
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
  panel.querySelector('#keepAppearance').onclick = () => apply(display.appearance)
}
