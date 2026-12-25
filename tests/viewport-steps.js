import assert from 'node:assert/strict'
import { fitViewport, surfacePoint } from '../src/client/play-viewport.js'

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
}
