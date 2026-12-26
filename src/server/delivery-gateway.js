import { WebSocket } from 'ws'
import { withAck } from './realm-input.js'

export const MAX_BUFFER = 256 * 1024
const RESUME_BUFFER = 64 * 1024
const MAX_ENVELOPE = 1024 * 1024
const DRAIN_MS = 5000
const uncompressed = { compress: false }

// Drop references to the prior scene, including the owner's comparison data.
// Input sequence and authoritative game state survive a missed delivery.
function forgetView(peer) {
  peer.synced = false
  peer.rows = null
  peer.cold = null
  peer.lastLoot = undefined
  peer.region = peer.regionJSON = null
  peer.riding = false
}

// One monotonic timestamp per broadcast. Check before projecting this peer.
// Hysteresis prevents a train of large reset packets on a congested link.
export function canDeliver(peer, now, ops) {
  const { ws } = peer
  const bytes = ws.bufferedAmount
  if (ws.readyState === WebSocket.OPEN) {
    if (peer.blockedSince === undefined) {
      if (bytes < MAX_BUFFER) return true
      peer.blockedSince = now
      forgetView(peer)
    } else if (bytes <= RESUME_BUFFER) {
      peer.blockedSince = undefined
      return true
    } else if (now - peer.blockedSince >= DRAIN_MS) {
      // A close handshake can itself wait on a non-reader. The ordinary
      // abnormal-close handler owns departure, persistence and return tickets.
      ws.terminate()
    }
  } else forgetView(peer)
  ops?.delivery(bytes, true)
  return false
}

// UTF-8 needs at most three bytes per UTF-16 code unit. Only exceptionally
// large frames need an exact byte count in addition to the transport's own.
function sendEnvelope(peer, text, options, ops) {
  const { ws } = peer
  const oversized = text.length * 3 > MAX_ENVELOPE && Buffer.byteLength(text) > MAX_ENVELOPE
  ops?.delivery(ws.bufferedAmount, oversized)
  if (oversized) {
    forgetView(peer)
    ws.close(1009, 'State exceeds delivery limit')
    return false
  }
  ws.send(text, options)
  return true
}

// Call synchronously after admission. The gateway holds no retry queue.
export function sendState(peer, packet, ops) {
  return sendEnvelope(peer, withAck(peer, packet), peer.stream === 2 ? uncompressed : undefined, ops)
}

// A welcome carries the client's identity. No subsequent state can replace it.
export function sendWelcome(peer, packet) {
  const { ws } = peer
  if (ws.readyState !== WebSocket.OPEN) return false
  if (ws.bufferedAmount >= MAX_BUFFER) {
    ws.terminate()
    return false
  }
  return sendEnvelope(peer, packet, uncompressed)
}
