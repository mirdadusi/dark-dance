import { t } from '../i18n/index.js'

const layouts = ['compact', 'tall', 'classic']
// Row-major, ending with Fireball and Arc Bolt immediately beside Jump.
const clustered = [5, 4, 2, 3, 1, 0]

// Each slot contains an action index. Discard incomplete or duplicate mappings
// so that even a stale preference can never hide an action.
function preferences(value, slots) {
  const order = value?.order
  const valid = Array.isArray(order) && order.length === slots.length && slots.every(i => order.includes(i))
  return {
    layout: layouts.includes(value?.layout) ? value.layout : 'compact',
    order: valid ? order.slice() : null,
  }
}

export function touchLayout({ actions, read, save }) {
  const bar = actions[0].parentElement
  const hud = bar.closest('#hud')
  const doc = bar.ownerDocument
  const room = doc.defaultView.matchMedia('(min-width: 720px) and (min-height: 480px)')
  const classic = actions.map((_, i) => i)
  let prefs = preferences(read('touchLayout'), classic)
  let layout, order
  function apply() {
    layout = room.matches ? prefs.layout : 'classic'
    order = prefs.order ?? (layout === 'classic' ? classic : clustered)
    bar.dataset.layout = prefs.layout
    hud.classList.toggle('touchCluster', layout !== 'classic')
    // controls.js binds casts by DOM index. Only the visual order changes.
    order.forEach((action, slot) => {
      actions[action].style.order = String(slot)
    })
  }
  apply()
  room.addEventListener('change', () => {
    apply()
    // Cancel a half-finished swap if the slots move while settings are open.
    const root = doc.getElementById('touchLayout')
    if (root) mount(root.parentElement)
  })

  function settings() {
    return `<section id="touchLayout" aria-labelledby="touchTitle">
      <div class="touchHeading"><h3 id="touchTitle">${t('touch.title')}</h3>
        <button type="button" data-reset-layout>${t('touch.reset')}</button></div>
      <div class="touchModes">${layouts.map(layout =>
        `<button type="button" data-layout="${layout}"><i aria-hidden="true"></i>${t('touch.' + layout)}</button>`
      ).join('')}</div>
      <small class="touchNarrow">${t('touch.narrow')} </small>
      <small id="touchArrange">${t('touch.arrange')}</small>
      <div class="touchPreview" role="group" aria-labelledby="touchArrange">${actions.map((_, i) =>
        `<button type="button" data-slot="${i}"></button>`
      ).join('')}<span class="touchJump" role="img" aria-label="${t('shell.jump')}"></span></div>
      <small role="status"></small>
    </section>`
  }

  function mount(panel) {
    const root = panel.querySelector('#touchLayout')
    const modes = root.querySelectorAll('[data-layout]')
    const slots = root.querySelectorAll('[data-slot]')
    const status = root.querySelector('[role="status"]')
    const name = i => actions[order[i]].ariaLabel
    let selected = null
    root.querySelector('.touchJump').replaceChildren(hud.querySelector('#leap svg').cloneNode(true))
    function render(message = '') {
      root.dataset.preview = layout
      root.querySelector('.touchNarrow').hidden = layout === prefs.layout
      for (const mode of modes)
        mode.setAttribute('aria-pressed', mode.dataset.layout === prefs.layout)
      slots.forEach((button, i) => {
        button.title = name(i)
        button.setAttribute('aria-label', t('touch.slot', { slot: i + 1, name: name(i) }))
        button.setAttribute('aria-pressed', selected === i)
        button.replaceChildren(actions[order[i]].querySelector('.tile').cloneNode())
      })
      status.textContent = message
    }
    function commit(message = t('touch.saved')) {
      selected = null
      apply()
      render(save('touchLayout', prefs) ? message : t('touch.temporary'))
    }
    for (const mode of modes) {
      mode.onclick = () => {
        prefs.layout = mode.dataset.layout
        commit()
      }
    }
    root.querySelector('[data-reset-layout]').onclick = () => {
      prefs = preferences(null, classic)
      commit()
    }
    slots.forEach((button, i) => {
      button.onclick = () => {
        if (selected === i) {
          selected = null
          return render()
        }
        if (selected === null) {
          selected = i
          return render(t('touch.choose', { name: name(i) }))
        }
        const message = t('touch.swapped', { first: name(selected), second: name(i) })
        // The first swap freezes the current visible order across rotations,
        // even if the player eventually swaps back to the original sequence.
        prefs.order = order.slice()
        prefs.order[selected] = order[i]
        prefs.order[i] = order[selected]
        commit(message)
      }
    })
    render()
  }
  return { settings, mount }
}
