// A delta refers to the previous broadcast of this world. Retain one
// opaque identity per frame, never a linked list of old scenes or sockets.
// This detects an omitted projection even when no queue alarm fired.
export function beginBroadcast(room) {
  const prior = room.broadcastToken
  const token = room.broadcastToken = Symbol()
  return peer => {
    const continuous = prior !== undefined && peer.broadcastToken === prior && peer.lastViewer === peer.id
    peer.broadcastToken = token
    peer.lastViewer = peer.id
    return continuous
  }
}
