import { playViewport } from './play-viewport.js'
import { followGuide } from '../world/paths.js'
import { relative } from '../render/camera.js'
import { opponent } from '../core/siege.js'
import { gamepad, shortcuts, spells, stick as analog } from './gamepad.js'
// Canonical input for both the solo simulation and the co-op server.
const hotkeys = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, KeyQ: 2, Space: 3, KeyE: 4 }
const menus = {
  F2: 'arena',
  KeyY: 'schools',
  KeyN: 'rifts',
  KeyO: 'friends',
  KeyL: 'market',
  KeyJ: 'quests',
  KeyV: 'trade',
  KeyI: 'gear',
  KeyK: 'book',
  KeyC: 'hero',
  KeyM: 'map',
  KeyG: 'clans',
  KeyB: 'scrolls',
  KeyH: 'hunts',
}
export const bindings = ['LMB', 'RMB', 'Q', 'Space', 'E', 'F']
const pinchSpan = (g) => Math.max(24, Math.hypot(g.x - g.second.x, g.y - g.second.y))
// Browsers express wheel travel in pixels, lines or pages. Make fine
// trackpad deltas additive and keep a single notch or page bounded.
export function wheelZoom({deltaY,deltaMode,ctrlKey}) {
  const unit = deltaMode === 1 ? 32 : deltaMode === 2 ? 200 : ctrlKey ? 6 : 1
  return Math.min(0.15, Math.max(-0.15, deltaY * unit * 0.00075))
}

export function controls(state, open, back, onCast, onStop, onCancelCast) {
  const keys = new Set(),
    held = new Map()
  const canvas = document.querySelector('#realm')
  const stick = document.querySelector('#walk')
  const play = document.querySelector('#play')
  const pad = gamepad(state, back)
  const padKeys = spells.map(() => Symbol())
  let padX = 0,
    padZ = 0,
    padAction,
    padLive = false
  let gesture,
    cursor,
    hoverAfter = 0,
    moveGoal,
    stickId,
    stickBox,
    stickX = 0,
    stickZ = 0,
    pending = null,
    action,
    hover
  const playing = () => state.world && !state.panel && !state.loading && !state.chat && !document.hidden
  const screen = playViewport(window, play, playing, () => {
    // A changed surface invalidates pointer captures and any unsent tap.
    // Leave keyboard travel and guided movement alone on a normal resize.
    if (stickId != null || gesture || [...held.keys()].some(id => typeof id === 'number')) reset()
    else forgetAim()
  })
  function aimAt(event, ground) {
    const e = screen.point(event)
    const w = state.world
    const enemies =
      w.war?.phase === 'siege'
        ? w.enemies.concat(
            Object.values(w.players).filter((q) => q.hp > 0 && opponent(w, w.players[state.me], q)),
          )
        : w.enemies
    const enemy = state.view.target(e.clientX, e.clientY, enemies, w.players[state.me])
    hover = enemy?.id
    if (ground) return enemy ? { x: enemy.x, z: enemy.z } : state.view.aim(e.clientX, e.clientY)
  }
  function forgetAim() {
    cursor = hover = null
    hoverAfter = 0
  }
  function rotate(dx, dy) {
    if (state.guide) state.guide.steer = false
    forgetAim()
    state.view.orbit(dx, dy)
  }
  function update(dt) {
    if (!playing() || !state.vista) return
    const turn = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
    const tilt = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
    if (turn || tilt) rotate(turn * 2.35 * dt, tilt * 1.25 * dt)
    if (state.guide?.steer && state.guide.steps.length) {
      const p = state.world.players[state.me],
        stop = state.guide.steps.length === 1 ? state.guide.goal : state.guide.steps[0]
      state.view.face(stop.x - p.x, stop.z - p.z, dt)
    }
  }
  function releaseGesture() {
    clearTimeout(gesture?.timer)
    gesture = null
    canvas.classList.remove('orbiting')
  }
  function press(id, cast, auto, point) {
    state.guide = state.departure = null
    if (cast === 5) {
      action = 'potion'
      return
    }
    const input = { id, cast, auto, point }
    pending = input
    held.set(id, input)
    onCast?.(cast)
  }
  function clearPad() {
    if (!padLive) return
    padLive = false
    padX = padZ = 0
    padAction = null
    for (const id of padKeys) held.delete(id)
    if (padKeys.includes(pending?.id)) pending = null
  }
  function pollPad(dt) {
    const frame = pad.poll(dt)
    if (!frame) {
      clearPad()
      return
    }
    padLive = true
    const { x, z, turn, tilt, hit, down } = frame
    if (hit(9)) return back()
    if (hit(11)) return open('vista')
    for (const key in shortcuts) if (hit(key)) return open(shortcuts[key])
    if (frame.active) forgetAim()
    padX = x
    padZ = z
    if (hit(10)) state.view.center()
    else if (turn || tilt) rotate(turn * 2.65 * dt, tilt * 1.45 * dt)
    for (const [cast, button] of spells.entries()) {
      if (hit(button)) press(padKeys[cast], cast, true)
      else if (!down(button)) held.delete(padKeys[cast])
    }
    if (hit(0)) {
      const interact = document.querySelector('#interact:not([hidden])')
      if (interact) return interact.click()
      padAction = 'pickup'
    }
    if (hit(2)) padAction = 'potion'
    if (hit(3)) padAction = 'ultimate'
  }
  let jump = false
  function reset() {
    jump = false
    pad.reset()
    clearPad()
    releaseGesture()
    state.guide = state.departure = null
    keys.clear()
    held.clear()
    forgetAim()
    pending = moveGoal = action = null
    stopStick()
    onStop?.()
  }
  function input() {
    if (!playing()) return { x: 0, z: 0, cast: -1 }
    const p = state.world.players[state.me]
    const moves = (key, arrow) => Number(keys.has(key) || (!state.vista && keys.has(arrow)))
    let x = stickX + padX + moves('KeyD', 'ArrowRight') - moves('KeyA', 'ArrowLeft')
    let z = stickZ + padZ + moves('KeyS', 'ArrowDown') - moves('KeyW', 'ArrowUp')
    if (x || z) {
      state.guide = state.departure = null
      moveGoal = null
      const dir = relative(x, z, state.view.yaw)
      // Preserve diagonal direction through the server's per-axis clamp.
      const speed = Math.max(1, Math.hypot(dir.x, dir.z))
      x = dir.x / speed
      z = dir.z / speed
    }
    if (moveGoal) state.guide = null
    if (state.guide) {
      const dir = followGuide(p, state.guide, performance.now())
      if (dir) {
        x = dir.x
        z = dir.z
      } else state.guide = null
    }
    if (moveGoal) {
      const dx = moveGoal.x - p.x,
        dz = moveGoal.z - p.z,
        d = Math.hypot(dx, dz)
      if (d > 0.32) {
        x = dx / d
        z = dz / d
      } else moveGoal = null
    }
    let meta = pending
    if (!meta && held.size) for (const active of held.values()) meta = active
    const cast = meta?.cast ?? -1
    // Hover needs only the screen-space enemy pick. Terrain marching (up
    // to 100 height samples) belongs to a manual cast or a deliberate tap.
    let target = meta?.point
    if (cursor && !target) {
      const manual = meta && !meta.auto && !(cast === 3 && (x || z))
      const now = performance.now()
      if (manual || now >= hoverAfter) {
        target = aimAt(cursor, manual)
        hoverAfter = now + 1000 / 30
      }
    }
    if (cast === 3 && !target && state.vista) {
      const ahead = relative(0, -10, state.view.yaw)
      target = { x: p.x + ahead.x, z: p.z + ahead.z }
    }
    if (cast === 3 && (x || z)) {
      const d = Math.hypot(x, z)
      target = { x: p.x + (x * 10) / d, z: p.z + (z * 10) / d }
    }
    const data = { x, z, cast, action: action || padAction, auto: !target, ax: target?.x, az: target?.z }
    if (jump) {
      data.jump = true
      jump = false
    }
    action = padAction = pending = null
    return data
  }
  window.addEventListener('keydown', (e) => {
    if (state.loading || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    if (e.code === 'Escape') {
      e.preventDefault()
      if (!e.repeat) back()
      return
    }
    if (e.target.matches('input,select,textarea') || e.target.isContentEditable) return
    if (e.target.matches('button')) {
      if (e.code === 'Space' || e.code === 'Enter') return
      if (playing() && /^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(e.code)) e.target.blur()
    }
    if (!state.world || state.chat) return
    if (e.code === 'KeyU' && playing() && !e.repeat) return open('hideHud')
    if (e.code === 'KeyP' && playing() && !e.repeat) return open('vista')
    if (e.code === 'Home' && playing()) {
      e.preventDefault()
      forgetAim()
      state.view.center()
      return
    }
    if (e.code === 'Enter' && playing() && state.world.publicRealm && !e.repeat) {
      e.preventDefault()
      return open('chat')
    }
    if (
      e.code === 'KeyJ' &&
      ['stories', 'dialogue', 'pilgrims', 'elder', 'vows'].includes(state.panel) &&
      !e.repeat
    )
      return open('')
    if (e.code === 'KeyC' && state.panel === 'ascent' && !e.repeat) return open('')
    if (e.code in menus && !e.repeat) {
      const key = menus[e.code]
      if (key === 'trade' && !state.code) return
      if (['friends', 'market'].includes(key) && !state.world.publicRealm) return
      if (playing() || state.panel === key) open(state.panel === key ? '' : key)
      return
    }
    if (!playing()) return
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.code === 'Minus' || e.code === 'NumpadSubtract') return state.view.zoom(0.1)
    if (e.code === 'Equal' || e.code === 'NumpadAdd') return state.view.zoom(-0.1)
    if (e.repeat) return
    keys.add(e.code)
    if (e.code in hotkeys) press(e.code, hotkeys[e.code], e.code.startsWith('Digit'))
    if (e.code === 'KeyT') document.querySelector('#interact:not([hidden])')?.click()
    if (e.code === 'KeyZ') jump = true
    if (e.code === 'KeyX') action = 'ultimate'
    if (e.code === 'KeyF') action = 'potion'
    if (e.code === 'KeyR') action = 'pickup'
  })
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code)
    held.delete(e.code)
  })
  window.addEventListener('blur', reset)
  // A page put into the back/forward cache may resume the same handlers.
  window.addEventListener('pagehide', reset)
  // Keep native Space/Enter activation for keyboard users. After a pointer
  // click, release the HUD button so Blink and chat remain available.
  play.addEventListener('click', event => {
    if (event.detail && event.target.closest('button') === document.activeElement)
      document.activeElement.blur()
  }, true)
  // An old stick release can synthesize a click on the newly opened pause
  // menu. Touches that started on the menu itself never pass through #play.
  play.addEventListener('touchend', e => {
    if (state.panel && e.cancelable) e.preventDefault()
  }, { passive: false, capture: true })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (playing()) {
        e.preventDefault()
        state.view.zoom(wheelZoom(e))
      }
    },
    { passive: false },
  )
  // Click to cast, drag to orbit. Delay a held secondary spell briefly
  // so beginning a turn never spends mana. Touch preserves tap-to-walk.
  canvas.addEventListener('pointermove', (e) => {
    if (!playing()) return
    const g = gesture
    const pointOnScreen = screen.point(e)
    if (g?.second) {
      const point = g.id === e.pointerId ? g : g.second
      if (point.id !== e.pointerId) return
      // Ratios compose across the separate move events from each finger.
      const before = pinchSpan(g)
      point.x = pointOnScreen.clientX
      point.y = pointOnScreen.clientY
      state.view.zoom(0.54 * Math.log(before / pinchSpan(g)))
      return
    }
    if (g && g.id === e.pointerId) {
      const dx = pointOnScreen.clientX - g.x,
        dy = pointOnScreen.clientY - g.y
      // A pause before dragging can trigger a held spell. Keep fine aiming
      // available, but let a deliberate sweep take over without releasing.
      if (g.firing) {
        if (Math.hypot(dx, dy) < 20) {
          cursor = { clientX: e.clientX, clientY: e.clientY }
          return
        }
        if (pending === held.get(g.id)) pending = null
        held.delete(g.id)
        g.firing = false
      }
      if (!g.drag && Math.hypot(dx, dy) < 6) return
      clearTimeout(g.timer)
      if (!g.drag) {
        g.drag = true
        canvas.classList.add('orbiting')
      }
      rotate(dx * g.scale, dy * g.vertical)
      g.x = pointOnScreen.clientX
      g.y = pointOnScreen.clientY
    } else if (!g?.drag && e.pointerType !== 'touch') {
      cursor = { clientX: e.clientX, clientY: e.clientY }
    }
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing()) return
    const touch = e.pointerType === 'touch'
    const point = screen.point(e)
    if (gesture) {
      if (touch && gesture.touch && !gesture.second) {
        e.preventDefault()
        canvas.setPointerCapture(e.pointerId)
        gesture.drag = true
        gesture.second = { id: e.pointerId, x: point.clientX, y: point.clientY }
      }
      return
    }
    canvas.setPointerCapture(e.pointerId)
    if (touch || e.button === 1 || e.button === 2 || e.shiftKey) {
      e.preventDefault()
      if (touch) forgetAim()
      const g = (gesture = {
        id: e.pointerId,
        x: point.clientX,
        y: point.clientY,
        touch,
        scale: Math.PI / Math.min(780, Math.max(300, innerWidth * 0.58)),
        vertical: (Math.PI * 0.65) / Math.max(300, Math.min(560, innerHeight * 0.82)),
        button: e.button,
        shift: e.shiftKey,
      })
      if (e.button === 2 && !g.shift)
        g.timer = setTimeout(() => {
          if (gesture !== g || !playing() || g.drag) return
          g.firing = true
          cursor = { clientX: e.clientX, clientY: e.clientY }
          press(e.pointerId, 1, false)
        }, 230)
      return
    }
    cursor = { clientX: e.clientX, clientY: e.clientY }
    press(e.pointerId, 0, false)
  })
  function stopStick() {
    stickX = stickZ = 0
    stickId = stickBox = null
    stick.firstElementChild.style.transform = ''
  }
  window.addEventListener('resize', () => {
    stickBox = null
  })
  function updateStick(e) {
    stickBox ??= stick.getBoundingClientRect()
    const box = stickBox
    const dx = e.clientX - box.x - box.width / 2,
      dz = e.clientY - box.y - box.height / 2
    const radius = Math.max(1, box.width * 0.34)
    const [x, z] = analog(dx / radius, dz / radius, 0.12)
    if (x === stickX && z === stickZ) return
    stickX = x
    stickZ = z
    stick.firstElementChild.style.transform = 'translate(' + stickX * 70 + '%,' + stickZ * 70 + '%)'
  }
  stick.addEventListener('pointerdown', (e) => {
    if (!playing() || stickId != null) return
    forgetAim()
    stickId = e.pointerId
    stick.setPointerCapture(stickId)
    updateStick(e)
  })
  stick.addEventListener('pointermove', (e) => {
    if (e.pointerId === stickId) updateStick(e)
  })
  function endPointer(e) {
    const g = gesture
    // When either finger lifts the survivor can orbit, never tap.
    if (g?.second && (g.id === e.pointerId || g.second.id === e.pointerId)) {
      if (g.id === e.pointerId) Object.assign(g, g.second)
      g.second = null
    } else if (g?.id === e.pointerId) {
      releaseGesture()
      if (e.type === 'pointerup' && playing() && !g.firing && !g.drag && !g.shift) {
        const point = aimAt(e, true)
        if (g.button === 1 || (g.touch && !hover)) moveGoal = point?.sky ? null : point
        else press(e.pointerId, g.button === 2 ? 1 : 0, false, point)
        if (g.touch) forgetAim()
      }
    }
    if (e.type !== 'pointerup' && pending?.id === e.pointerId && held.has(e.pointerId)) {
      pending = null
      onCancelCast?.()
    }
    held.delete(e.pointerId)
    if (e.pointerId === stickId) stopStick()
  }
  window.addEventListener('pointerup', endPointer)
  window.addEventListener('pointercancel', endPointer)
  canvas.addEventListener('lostpointercapture', endPointer)
  stick.addEventListener('lostpointercapture', endPointer)
  for (const [i, b] of document.querySelectorAll('.skill').entries()) {
    b.addEventListener('lostpointercapture', endPointer)
    b.onpointerdown = (e) => {
      if (!playing()) return
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      press(e.pointerId, i, true)
    }
    b.onclick = (e) => {
      if (!e.detail && playing()) {
        press(-1, i, true)
        held.delete(-1)
      }
    }
  }
  return {
    input,
    update,
    reset,
    jump: () => { if (playing()) jump = true },
    pollPad,
    padSettings: pad.settings,
    fitScreen: screen.sync,
    get hover() {
      return hover
    },
  }
}
