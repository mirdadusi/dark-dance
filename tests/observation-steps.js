import assert from 'node:assert/strict'
import { checkPulse, requireDuration } from '../tools/realm-observation.mjs'

export function pulse(ms) {
  return {
    ms, host: 11, online: 200, freeMiB: 8192, steps: ms / 50, writes: 1,
    server: [220, 60, 25], client: [150, 40, 20], queue: 1200, saveMs: 2,
    disconnects: 0, reconnects: 0, skipped: 0, failures: 0, critical: [], warnings: [],
  }
}

export const observationSteps = {
  'a monitored realm with two complete heartbeats'(c) {
    checkPulse(pulse(5000), 0, 11)
    checkPulse(pulse(10000), 5000, 11)
    c.last = 10000
  },
  'the next heartbeat omits a minute'(c) {
    c.next = pulse(c.last + 65000)
  },
  'continuous observation fails even if the game is healthy again'(c) {
    assert.throws(() => checkPulse(c.next, c.last, 11), /heartbeat/)
  },
  'a matching restart after a full local two-hour run'(c) {
    c.seconds = 7200
    requireDuration(c.seconds, 12, 7200)
  },
  'an operator requests a full day of evidence'(c) {
    c.requested = 86400
  },
  'the short run cannot certify a day'(c) {
    assert.throws(() => requireDuration(c.seconds, 12, c.requested), /duration/)
  },
}
