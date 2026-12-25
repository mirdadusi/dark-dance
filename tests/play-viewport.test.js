import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fitViewport, playViewport } from '../src/client/play-viewport.js'
import { viewportSteps } from './viewport-steps.js'

test('both edges of a zoomed iPad stay usable through a tab switch', () => {
  const c = {}
  for (const step of Object.values(viewportSteps)) step(c)
})

test('normal size, transient zero measurements and keyboard-only resizes need no transform', () => {
  for (const v of [undefined, { scale: 1, width: 1000, height: 800 }, { scale: 1, width: 1000, height: 345 },
    { scale: 2, width: 0, height: 400 }]) assert.equal(fitViewport(1000, 800, v), null)
  assert.deepEqual(fitViewport(1000, 800, { scale: 2, width: 500, height: 380, pageLeft: 50, pageTop: 75 }),
    { x: 62.5, y: 75, scale: .475 })
})

test('zoom, pan and restore release stale contacts once per changed layout, never on a camera pinch', () => {
  const visible = Object.assign(new EventTarget(), { scale: 1, width: 1000, height: 800, pageLeft: 0, pageTop: 0 })
  let pending, stops = 0, transform = '', active = true
  const win = Object.assign(new EventTarget(), { innerWidth: 1000, innerHeight: 800, visualViewport: visible,
    requestAnimationFrame: cb => { pending = cb } })
  const root = Object.assign(new EventTarget(), {
    ownerDocument: Object.assign(new EventTarget(), { body: { style: {
      setProperty: (_, v) => { transform = v },
      removeProperty: () => { transform = '' },
    } } }),
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 500, height: 400 }),
  })
  const screen = playViewport(win, root, () => active, () => stops++)
  const gesture = () => root.dispatchEvent(new Event('gesturestart', { cancelable: true }))
  assert.equal(gesture(), false)
  active = false
  assert.equal(gesture(), true)
  active = true
  const tap = { clientX: 350, clientY: 250 }
  assert.equal(screen.point(tap), tap)
  Object.assign(visible, { scale: 2, width: 500, height: 400, pageLeft: 100, pageTop: 50 })
  visible.dispatchEvent(new Event('resize'))
  visible.dispatchEvent(new Event('scroll'))
  pending()
  assert.equal(stops, 1)
  assert.match(transform, /scale\(0.5\)/)
  assert.deepEqual(screen.point(tap), { clientX: 500, clientY: 400 })
  screen.sync()
  assert.equal(stops, 1)
  visible.pageTop = 90
  visible.dispatchEvent(new Event('scroll'))
  pending()
  assert.equal(stops, 2)
  Object.assign(visible, { scale: 1, width: 1000, height: 800, pageLeft: 0, pageTop: 0 })
  win.dispatchEvent(new Event('pageshow'))
  pending()
  assert.equal(stops, 3)
  assert.equal(transform, '')
  assert.equal(screen.point(tap), tap)
})
