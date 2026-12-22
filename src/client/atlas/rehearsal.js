import { t as tr } from '../../i18n/index.js'
// This clock never advances a simulation or submits an action. A simulated
// partner answers each paired cue. The player always delivers the strike.
export function rehearsal(fight, duo = false) {
  let phase = 'ready',
    index = 0,
    remaining = 0,
    reason = ''
  const current = () => fight.cues[index]
  function next() {
    if (index === fight.cues.length - 1) {
      phase = 'complete'
      remaining = 0
    } else {
      index++
      remaining = current().seconds
    }
  }
  function miss(why) {
    phase = 'missed'
    reason = why
    remaining = 0
  }
  return {
    get index() {
      return index
    },
    get phase() {
      return phase
    },
    get remaining() {
      return remaining
    },
    get reason() {
      return reason
    },
    get cue() {
      return current()
    },
    get assist() {
      return phase === 'active' && duo && index % 2 === 1 && current().slot !== 2
    },
    start() {
      index = 0
      remaining = current().seconds
      reason = ''
      phase = 'active'
    },
    press(slot) {
      if (phase !== 'active' || this.assist) return
      if (slot !== current().slot) return miss(tr('map.needed', { action: fight.actions[current().slot].toLowerCase() }))
      next()
    },
    advance(dt) {
      if (phase !== 'active' || !(dt > 0) || !Number.isFinite(dt)) return
      if (this.assist) {
        const wait = remaining - current().seconds + 1
        if (dt + 1e-9 >= wait) {
          dt = Math.max(0, dt - wait)
          next()
        }
      }
      remaining -= dt
      if (remaining <= 1e-9) miss(tr('map.timeout'))
    },
  }
}
