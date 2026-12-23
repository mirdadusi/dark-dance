import { validAction } from '../core/sim.js'

const finite = (n) => (Number.isFinite(n) ? n : 0)

export function acceptInput(peer, data, now = Date.now()) {
  // A menu or touch action can arrive between movement samples. It must
  // neither stop the stick nor extend its lease if the client loses focus.
  if ('x' in data || 'z' in data || (!data.action && data.cast === -1)) {
    peer.input.x = finite(data.x)
    peer.input.z = finite(data.z)
    peer.lastInput = now
    if (Number.isSafeInteger(data.seq) && data.seq > 0) peer.pendingSeq = data.seq
  }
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
  if (peer.pendingSeq !== undefined) {
    peer.ack = peer.pendingSeq
    peer.pendingSeq = undefined
  }
  if (now - peer.lastInput > 300) input.x = input.z = 0
  if (peer.pendingJump) input.jump = true
  else if (input.jump) delete input.jump
  peer.pendingJump = false
  input.cast = peer.pendingCast ?? -1
  peer.pendingCast = undefined
  input.action = actions.length ? actions.shift() : undefined
  return input
}

// Keep acknowledgements out of shared world rows and other players' packets.
export function withAck(peer, packet) {
  return peer.ack === undefined ? packet : '{"ack":' + peer.ack + ',' + packet.slice(1)
}
