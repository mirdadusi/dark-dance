// Standard Gamepad API button indices. A PlayStation pad uses the same positions.
export const spells = [7, 6, 4, 1, 5]
export const shortcuts = { 8: 'quests', 12: 'map', 13: 'book', 14: 'hero', 15: 'gear' }

export function stick(x, y, dead = 0.18) {
  const size = Math.hypot(x, y)
  if (!Number.isFinite(size) || size <= dead) return [0, 0]
  const scale = (Math.min(size, 1) - dead) / ((1 - dead) * size)
  return [x * scale, y * scale]
}

function read(pad) {
  const [x, z] = stick(pad.axes[0], pad.axes[1])
  const [turn, tilt] = stick(pad.axes[2], pad.axes[3], 0.22)
  let down = 0
  for (let i = 0; i < 16; i++) {
    const button = pad.buttons[i]
    if (button?.pressed || button?.value >= 0.55) down |= 1 << i
  }
  return { x, z, turn, tilt, down, active: !!(x || z || turn || tilt || down) }
}

// Need a neutral sample after connecting, tab changes and opening or closing
// panels. Holding Blink while backing out of a menu must never spend mana.
export function padReader() {
  let index, ready, previous, heldDirection, repeat
  function reset() {
    ready = false
    previous = heldDirection = repeat = 0
  }
  function sample(pads, dt) {
    let current, frame
    for (const pad of pads) {
      if (!pad?.connected || pad.mapping !== 'standard' || pad.axes.length < 4 || pad.buttons.length < 16)
        continue
      const next = read(pad)
      if (!frame || (!frame.active && next.active) || (frame.active === next.active && index === pad.index)) {
        current = pad.index
        frame = next
      }
    }
    if (index !== current) {
      reset()
      index = current
    }
    if (!frame) return null
    if (!frame.active) ready = true
    if (!ready) return null
    const down = (i) => Boolean(frame.down & (1 << i))
    const pressed = frame.down & ~previous
    previous = frame.down
    const vertical = down(13) - down(12) || (Math.abs(frame.z) >= 0.46 ? Math.sign(frame.z) : 0)
    const horizontal = down(15) - down(14) || (Math.abs(frame.x) >= 0.46 ? Math.sign(frame.x) : 0)
    const direction = vertical || horizontal * 2
    let step = 0
    repeat -= dt
    if (direction && (direction !== heldDirection || repeat <= 0)) {
      step = direction
      repeat = direction === heldDirection ? 0.115 : 0.38
    }
    heldDirection = direction
    return { ...frame, down, hit: (i) => !!(pressed & (1 << i)), step }
  }
  return {
    reset,
    sample,
    get connected() {
      return index !== undefined
    },
  }
}

function adjust(field, sign) {
  if (field.matches('select')) {
    const count = field.options.length
    field.selectedIndex = (field.selectedIndex + count + sign) % count
  } else if (field.matches('input[type="range"]')) {
    field.stepUp(sign * 5)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  } else return false
  field.dispatchEvent(new Event('change', { bubbles: true }))
  return true
}

function navigate(root, pad, dt, back) {
  if (pad.hit(1) || pad.hit(9)) return back()
  if (pad.tilt) root.scrollTop += pad.tilt * dt * 600
  if (!pad.step && !pad.hit(0)) return
  const options = [...root.querySelectorAll('button, input, select, summary, a[href]')].filter(
    (el) => !el.matches(':disabled,.close') && !el.closest('[inert]') && el.getClientRects().length,
  )
  if (!options.length) return
  const current = options.indexOf(document.activeElement)
  if (current >= 0) {
    const item = options[current]
    if (pad.hit(0)) {
      if (!adjust(item, 1)) item.click()
      return
    }
    if (Math.abs(pad.step) === 2 && adjust(item, Math.sign(pad.step))) return
  }
  let i = (current + options.length + Math.sign(pad.step)) % options.length
  if (current < 0) i = pad.step < 0 ? options.length - 1 : 0
  options[i].focus({ preventScroll: true })
  options[i].scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

export function gamepad(state, back) {
  const reader = padReader()
  let enabled = true,
    available = typeof navigator.getGamepads === 'function',
    using = false
  try {
    enabled = localStorage.getItem('dd.gamepad') !== 'off'
  } catch { /* Ephemeral webviews may have no storage. */ }
  const keys = [...document.querySelectorAll('#play key, #interact kbd')]
  const original = keys.map((el) => el.textContent)
  const hints = {
    LMB: 'RT', RMB: 'LT', Q: 'LB', Space: 'B', E: 'RB', F: 'X', T: 'A',
    P: 'R3', M: '↑', K: '↓', C: '←', I: '→', J: 'View',
  }
  function usePad(active) {
    if (active === using) return
    using = active
    document.body.classList.toggle('usingPad', active)
    keys.forEach((el, i) => {
      el.textContent = active ? hints[original[i]] || '' : original[i]
    })
    if (active) document.querySelector('#tip').hidden = true
  }
  for (const event of ['pointerdown', 'keydown'])
    window.addEventListener(event, () => usePad(false), true)
  document.addEventListener('change', (event) => {
    if (event.target.id !== 'gamepad') return
    enabled = event.target.checked
    try {
      localStorage.setItem('dd.gamepad', enabled ? 'on' : 'off')
    } catch { /* Retain the setting for this session. */ }
    if (!enabled) usePad(false)
    reader.reset()
  })
  function poll(dt) {
    if (!available || !enabled || state.loading || document.hidden || !document.hasFocus()) {
      reader.reset()
      return null
    }
    let pads
    try {
      pads = navigator.getGamepads()
    } catch {
      // The embedding app or Permissions Policy can deny controller access.
      available = false
      usePad(false)
      return null
    }
    const pad = reader.sample(pads, dt)
    if (!pad) {
      if (!reader.connected) usePad(false)
      return null
    }
    if (pad.active) usePad(true)
    if (state.panel || state.chat || !state.world) {
      if (!pad.active) return null
      const root = document.querySelector(state.panel ? '#panel' : state.chat ? '#whispers' : '#home')
      navigate(root, pad, dt, back)
      return null
    }
    return pad
  }
  function settings() {
    const status = !available ? 'Controller access is unavailable in this browser.'
      : 'Connect a standard controller and press a button, then release it.'
    return `<section class="padOptions">
      <label>Controller<input id="gamepad" type="checkbox" ${enabled ? 'checked' : ''} ${available ? '' : 'disabled'}></label>
      <details><summary>Controller guide</summary>
      <p>${status} On PlayStation, A / B / X / Y correspond to × / ○ / □ / △.</p>
      <dl>
        <dt>Left / right stick</dt><dd>Move / look around</dd>
        <dt>L3 / R3</dt><dd>Face north / switch view</dd>
        <dt>RT / LT</dt><dd>Arc Bolt / Fireball</dd>
        <dt>LB / RB</dt><dd>Frost Nova / Tempest</dd>
        <dt>A / B</dt><dd>Interact or collect / Blink</dd>
        <dt>X / Y</dt><dd>Potion / signature spell</dd>
        <dt>↑ / ↓</dt><dd>Map / spellbook</dd>
        <dt>← / →</dt><dd>Talents / gear</dd>
        <dt>View / Menu</dt><dd>Quests / pause</dd>
      </dl>
      Hold to repeat auto-aimed spells. Steer Blink with the left stick.
      In menus use the D-pad to move, left or right to adjust, the right stick to scroll, A to select and B to go back.
      </details></section>`
  }
  return { poll, reset: reader.reset, settings }
}
