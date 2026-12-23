import { test } from 'node:test'
import assert from 'node:assert/strict'
import { audio } from '../src/audio/sound.js'

test('muted menus skip audio, and a refused WebView audio device cannot block later taps', t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'AudioContext', prior)
    else delete globalThis.AudioContext
  })
  let starts = 0
  globalThis.AudioContext = class {
    constructor() {
      starts++
      throw new Error('device unavailable')
    }
  }
  const warn = t.mock.method(console, 'warn', () => {})
  audio.volume(0)
  audio.start()
  assert.equal(starts, 0)
  audio.volume(0.5)
  for (let i = 0; i < 6; i++) {
    audio.start()
    audio.ui()
  }
  assert.equal(starts, 1)
  assert.equal(warn.mock.callCount(), 1)
})
