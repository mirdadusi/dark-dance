import { validAction } from '../core/sim.js'

const finite = (n) => (Number.isFinite(n) ? n : 0)

export function acceptInput(peer, data, now = Date.now()) {
  peer.input.x = finite(data.x)
  peer.input.z = finite(data.z)
  peer.lastInput = now
  if (data.jump === true) peer.pendingJump = true
  // Keep the aim from the actual press. A neutral packet can arrive between
  // a quick tap at 30 Hz and the next simulation update at 20 Hz.
  if (Number.isInteger(data.cast) && data.cast >= 0 && data.cast < 5) {
    peer.pendingCast = data.cast
    peer.input.auto = data.auto === true || !Number.isFinite(data.ax) || !Number.isFinite(data.az)
    peer.input.ax = finite(data.ax)
    peer.input.az = finite(data.az)
  }
  // Keep fast successive menu choices in order between simulation ticks.
  if (validAction(data.action) && peer.actions.length < 8) peer.actions.push(data.action)
}

// Motion has a lease. Taps and accepted menu commands are consumed once,
// independent of the motion lease and of the number of catch-up steps.
export function inputForStep(peer, now) {
  const { input, actions } = peer
  if (now - peer.lastInput > 300) input.x = input.z = 0
  if (peer.pendingJump) input.jump = true
  else if (input.jump) delete input.jump
  peer.pendingJump = false
  input.cast = peer.pendingCast ?? -1
  peer.pendingCast = undefined
  input.action = actions.length ? actions.shift() : undefined
  return input
}
