import { test } from 'node:test'
import assert from 'node:assert/strict'
import { controls } from '../src/client/controls.js'

// Exercise the same handlers as WebKit without loading a world or depending
// on the OS device. Count expensive reads rather than timing the CI machine.
function setup(t, viewport) {
  function surface() {
    return Object.assign(new EventTarget(), {
      classList: { add() {}, remove() {} },
      matches: () => false,
      setPointerCapture() {},
      firstElementChild: { style: {} },
    })
  }
  const canvas = surface(),
    walk = surface(),
    button = surface()
  const seen = { rays: 0, picks: 0, layouts: 0, turn: 0, zoom: 0 }
  walk.getBoundingClientRect = () => {
    seen.layouts++
    return { x: 0, y: 0, width: 100, height: 100 }
  }
  const win = surface()
  const doc = Object.assign(surface(), {
    querySelector: (id) => (id === '#walk' ? walk : canvas),
    querySelectorAll: (id) => (id === '.skill' ? [button] : []),
  })
  canvas.ownerDocument = doc
  if (viewport) {
    win.visualViewport = viewport
    win.innerWidth = 844
    win.innerHeight = 390
    win.requestAnimationFrame = callback => callback()
    doc.body = { style: { setProperty() {}, removeProperty() {} } }
    canvas.getBoundingClientRect = () => ({
      left: viewport.pageLeft, top: viewport.pageTop, width: viewport.width, height: viewport.height,
    })
  }
  const localStorage = { getItem: () => null }
  for (const [k, v] of Object.entries({
    window: win,
    document: doc,
    innerWidth: 844,
    innerHeight: 390,
    localStorage,
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, k)
    Object.defineProperty(globalThis, k, { configurable: true, value: v })
    t.after(() => (original ? Object.defineProperty(globalThis, k, original) : delete globalThis[k]))
  }
  const state = {
    me: 'me',
    world: { players: { me: { x: 0, z: 0 } }, enemies: [] },
    view: {
      yaw: 0,
      target() {
        seen.picks++
      },
      aim(x, y) {
        seen.rays++
        return { x, z: y }
      },
      zoom(d) {
        seen.zoom += d
      },
      orbit(x) {
        seen.turn += x
      },
    },
  }
  const pad = controls(
    state,
    () => {},
    () => {},
  )
  function send(el, type, extras) {
    const event = Object.assign(new Event(type, { cancelable: true }), extras)
    el.dispatchEvent(event)
    if (type === 'pointerdown') el.onpointerdown?.(event)
  }
  function finger(el, phase, id, x, y = 50) {
    send(el, phase, { pointerId: id, clientX: x, clientY: y, pointerType: 'touch', button: 0 })
  }
  return { canvas, walk, win, doc, state, button, seen, send, finger, ...pad }
}

test('Moving the cursor and walking do not trace the terrain until aiming a spell', (t) => {
  const { canvas, win, input, seen, send } = setup(t)
  for (let i = 0; i < 120; i++) {
    send(canvas, 'pointermove', { pointerType: 'mouse', clientX: i, clientY: 41 })
    input()
  }
  assert.equal(seen.rays, 0)
  send(win, 'keydown', { code: 'KeyW' })
  send(win, 'keydown', { code: 'Digit1' })
  assert.equal(input().z, -1)
  assert.equal(seen.rays, 0)
  send(win, 'keyup', { code: 'Digit1' })
  send(win, 'keydown', { code: 'KeyE' })
  assert.equal(input().ax, 119)
  assert.equal(seen.rays, 1)
  send(win, 'blur')
  assert.equal(input().cast, -1)
  assert.equal(input().z, 0)
})

test('Two-finger zoom preserves stick movement and never casts or creates a tap destination', (t) => {
  const { canvas, win, input, seen, finger, walk, button } = setup(t)
  finger(walk, 'pointerdown', 1, 50)
  finger(canvas, 'pointerdown', 2, 300)
  finger(canvas, 'pointerdown', 3, 400)
  finger(canvas, 'pointermove', 2, 265)
  finger(canvas, 'pointermove', 3, 440)
  finger(walk, 'pointermove', 1, 100)
  assert.ok(seen.zoom < 0)
  assert.equal(seen.turn, 0)
  assert.equal(input().x, 1)
  finger(win, 'pointerup', 2, 265)
  finger(win, 'pointerup', 3, 440)
  finger(win, 'pointerup', 1, 100)
  assert.equal(input().x, 0)
  assert.equal(seen.rays, 0)
  finger(walk, 'pointerdown', 4, 100)
  finger(canvas, 'pointerdown', 5, 245)
  finger(button, 'pointerdown', 6, 285)
  finger(canvas, 'pointermove', 5, 320)
  const data = input()
  assert.equal(data.x, 1)
  assert.equal(data.cast, 0)
  assert.ok(data.auto && seen.turn > 0)
  finger(button, 'lostpointercapture', 6, 285)
  assert.equal(input().cast, -1)
  finger(win, 'pointercancel', 5, 320)
  finger(win, 'pointercancel', 4, 100)
  finger(canvas, 'pointerdown', 7, 300)
  finger(win, 'pointerup', 7, 300)
  assert.ok(input().x > 0.9)
})

test('Thumb drift stays neutral, a second thumb cannot steal movement, and a lost contact stops immediately', (t) => {
  const { walk, input, seen, finger } = setup(t)
  finger(walk, 'pointerdown', 2, 52)
  assert.equal(input().x, 0)
  finger(walk, 'pointerdown', 5, 25)
  for (let i = 0; i < 60; i++) finger(walk, 'pointermove', 2, 50 + i)
  assert.equal(input().x, 1)
  assert.equal(seen.layouts, 1)
  finger(walk, 'lostpointercapture', 2, 100)
  assert.equal(input().x, 0)
})

test('pagehide without blur releases the stick, pending spell and camera until a fresh press', t => {
  const { win, input, walk, button, canvas, finger, send, seen } = setup(t)
  finger(walk, 'pointerdown', 1, 100)
  finger(button, 'pointerdown', 2, 100)
  finger(canvas, 'pointerdown', 3, 300)
  send(win, 'pagehide', { persisted: true })
  assert.equal(walk.firstElementChild.style.transform, '')
  for (let id = 1; id <= 3; id++) finger(win, 'pointerup', id, 100)
  const stopped = input()
  assert.deepEqual([stopped.x, stopped.z, stopped.cast, seen.rays], [0, 0, -1, 0])
  finger(walk, 'pointerdown', 4, 100)
  assert.equal(input().x, 1)
})

test('a late press delivered while the tab is hidden cannot restart movement or casting', t => {
  const { doc, input, walk, button, finger } = setup(t)
  doc.hidden = true
  finger(walk, 'pointerdown', 1, 100)
  finger(button, 'pointerdown', 2, 100)
  doc.hidden = false
  const next = input()
  assert.deepEqual([next.x, next.z, next.cast], [0, 0, -1])
})

test('a stale touch cannot click through the pause overlay after a tab returns', t => {
  const { doc, state } = setup(t)
  const release = () => doc.querySelector('#play').dispatchEvent(new Event('touchend', { cancelable: true }))
  assert.equal(release(), true)
  state.panel = 'pause'
  assert.equal(release(), false)
  state.panel = ''
  state.chat = true
  assert.equal(release(), true)
})

test('Trackpad movement is proportional, a full mouse notch is bounded and line steps are supported', (t) => {
  const { canvas, seen, send } = setup(t)
  const wheel = (deltaY, deltaMode = 0) => {
    const before = seen.zoom
    send(canvas, 'wheel', { deltaY, deltaMode })
    return seen.zoom - before
  }
  const small = wheel(1),
    notch = wheel(100)
  assert.ok(small > 0 && small < notch / 10)
  assert.ok(Math.abs(wheel(1, 1)) > small)
  assert.ok(Math.abs(wheel(-5000)) <= 0.16)
})

test('A quick mouse click survives capture loss exactly once, a cancelled cast never fires', (t) => {
  const { win, canvas, send, input } = setup(t)
  const click = { pointerId: 7, pointerType: 'mouse', button: 0, clientX: 220, clientY: 104 }
  send(canvas, 'pointerdown', click)
  send(win, 'pointerup', click)
  send(canvas, 'lostpointercapture', click)
  const tap = input()
  assert.deepEqual([tap.cast, tap.ax, tap.az], [0, 220, 104])
  assert.equal(input().cast, -1)
  send(canvas, 'pointerdown', click)
  send(win, 'pointercancel', click)
  assert.equal(input().cast, -1)
  send(canvas, 'pointerdown', { ...click, button: 2 })
  send(win, 'pointerup', { ...click, button: 2 })
  assert.equal(input().cast, 1)
  assert.equal(input().cast, -1)
})

test('Holding a keyboard zoom key adjusts repeatedly without hijacking shortcuts or IME input', (t) => {
  const { win, send, seen } = setup(t)
  for (const key of [{ metaKey: true }, { isComposing: true }, { ctrlKey: true }])
    send(win, 'keydown', { code: 'Equal', ...key })
  assert.equal(seen.zoom, 0)
  send(win, 'keydown', { code: 'NumpadAdd' })
  send(win, 'keydown', { code: 'NumpadAdd', repeat: true })
  assert.equal(seen.zoom, -0.2)
})

test('panning a zoomed page clears every held pointer and remaps the next cast, orbit and release', t => {
  const view = Object.assign(new EventTarget(), { scale: 2, width: 422, height: 195, pageLeft: 120, pageTop: 60 })
  const { win, canvas, walk, button, input, seen, send, finger } = setup(t, view)
  finger(walk, 'pointerdown', 1, 100)
  finger(canvas, 'pointerdown', 2, 200, 80)
  finger(canvas, 'pointerdown', 3, 300, 80)
  finger(button, 'pointerdown', 4, 420, 120)
  assert.equal(input().x, 1)
  view.pageLeft = 190
  view.dispatchEvent(new Event('scroll'))
  for (let id = 1; id <= 4; id++) finger(win, 'pointerup', id, 230, 82)
  const stopped = input()
  assert.deepEqual([stopped.x, stopped.z, stopped.cast, seen.rays], [0, 0, -1, 0])
  finger(canvas, 'pointerdown', 5, 245, 100)
  finger(canvas, 'pointermove', 5, 270, 100)
  finger(win, 'pointerup', 5, 270, 100)
  assert.ok(Math.abs(seen.turn - 50 * Math.PI / (844 * .58)) < 1e-8)
  const mouse = { pointerId: 6, pointerType: 'mouse', button: 0, clientX: 401, clientY: 157.5 }
  send(canvas, 'pointerdown', mouse)
  send(win, 'pointerup', mouse)
  const cast = input()
  assert.deepEqual([cast.cast, cast.ax, cast.az], [0, 422, 195])
})
