import assert from 'node:assert/strict'
import { adaptiveGraphics } from '../src/client/mobile-runtime.js'
import { castPreview } from '../src/client/prediction.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'

export const responseSteps = {
  'a mage holding the stick east'(c) {
    c.peer = {input:{}, actions:[]}
    acceptInput(c.peer, {x:1, z:0}, 0)
  },
  'the touch Ultimate arrives without movement axes'(c) {
    acceptInput(c.peer, {action:'ultimate'}, 35)
  },
  'walking continues until the original lease expires'(c) {
    for (let ms=50; ms<=300; ms+=50) {
      const input = inputForStep(c.peer, ms)
      assert.equal(input.x, 1)
      assert.equal(input.action, ms===50 ? 'ultimate' : undefined)
    }
    assert.equal(inputForStep(c.peer, 301).x, 0)
  },
  'a local spell gesture awaiting approval'(c) {
    c.gesture = castPreview()
    c.gesture.press(0, 0)
    c.gesture.sent(0, 1)
    assert.equal(c.gesture.read(16).spell, 0)
  },
  'the server acknowledges the input without a cast'(c) {
    c.events = []
    c.gesture.receive(1, c.events, 'hero')
  },
  'the gesture stops and the client awards no hit'(c) {
    assert.equal(c.gesture.read(70), undefined)
    assert.deepEqual(c.events, [])
  },
  'a tablet using the Low preset'(c) {
    c.g = adaptiveGraphics()
    c.g.reset(.75)
    c.transitions = []
  },
  'an 800 ms stall interrupts every fifteenth frame'(c) {
    for (let i=1; i<=1800; i++) {
      const scale = c.g.sample(i%15 ? 1/60 : .8)
      if (scale !== undefined) c.transitions.push(scale)
    }
  },
  'detail drops to the emergency scale and stays there'(c) {
    assert.deepEqual(c.transitions,[.6])
  },
}
