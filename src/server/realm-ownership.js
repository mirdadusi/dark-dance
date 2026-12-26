// One index per open world. The simulation owns the player, this index
// owns the sole connection allowed to submit commands for that player.
// Never persist sockets or let a stale close remove a returning mage.
export class MageOwners {
  #peers = new Map()

  claim(peer) {
    if (this.#peers.has(peer.id)) return false
    this.#peers.set(peer.id, peer)
    return true
  }

  get(id) {
    return this.#peers.get(id)
  }

  has(peer) {
    return this.get(peer.id) === peer
  }

  delete(peer) {
    return this.has(peer) && this.#peers.delete(peer.id)
  }

  get size() {
    return this.#peers.size
  }

  [Symbol.iterator]() {
    return this.#peers.values()
  }
}
