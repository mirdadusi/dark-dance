import assert from 'node:assert/strict'
import { fitViewport, playViewport, surfacePoint } from '../src/client/play-viewport.js'

export const viewportSteps = {
  'a tablet using a 1366 by 1024 game surface'(c) {
    c.width = 1366
    c.height = 1024
  },
  'the browser zooms to twice the size and pans away from the stick'(c) {
    c.visible = { scale: 2, pageLeft: 641, pageTop: 498, width: 683, height: 512 }
    c.frame = fitViewport(c.width, c.height, c.visible)
  },
  'both thumb areas fit and a tap in the middle still aims at the middle'(c) {
    const { x, y, scale } = c.frame
    assert.deepEqual([x, y, scale], [641, 498, .5])
    for (const [px, py] of [[48, 966], [1320, 950]]) {
      const left = x + px * scale, top = y + py * scale
      assert.ok(left >= 641 && left <= 1324 && top >= 498 && top <= 1010)
    }
    const rect = { left: x, top: y, width: 683, height: 512 }
    assert.deepEqual(surfacePoint(rect, c.width, c.height, { clientX: 982.5, clientY: 754 }),
      { clientX: 683, clientY: 512 })
  },
  'a tablet tab zoomed to twice its normal size'(c) {
    c.viewport = Object.assign(new EventTarget(), { width: 683, height: 512, scale: 2, pageLeft: 0, pageTop: 0 })
    c.doc = Object.assign(new EventTarget(), { body: { style: {
      setProperty: (_, value) => { c.transform = value },
    } } })
    const root = Object.assign(new EventTarget(), {
      ownerDocument: c.doc,
      getBoundingClientRect: () => ({ left: c.viewport.pageLeft, top: c.viewport.pageTop, width: 683, height: 512 }),
    })
    const win = Object.assign(new EventTarget(), { innerWidth: 1366, innerHeight: 1024, visualViewport: c.viewport })
    c.screen = playViewport(win, root, () => false)
    assert.deepEqual(c.screen.point({ clientX: 120, clientY: 75 }), { clientX: 240, clientY: 150 })
  },
  'the browser pans while hidden and announces visibility alone'(c) {
    c.doc.hidden = true
    c.doc.dispatchEvent(new Event('visibilitychange'))
    Object.assign(c.viewport, { pageLeft: 300, pageTop: 196 })
    c.doc.hidden = false
    c.doc.dispatchEvent(new Event('visibilitychange'))
  },
  'the controls and the first aim use the returned area before the next frame'(c) {
    assert.equal(c.transform, 'translate(300px, 196px) scale(0.5)')
    assert.deepEqual(c.screen.point({ clientX: 420, clientY: 271 }), { clientX: 240, clientY: 150 })
  },
}
