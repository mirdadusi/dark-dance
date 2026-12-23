import { randomBytes } from 'node:crypto'

// One process-local ticket per opted-in account. Never grant a second socket
// while the original is playing. A normal sign-out invalidates the ticket.
export function returnTickets(now = Date.now) {
  const byAccount = new Map(), tickets = new Map()
  function revoke(hash) {
    tickets.delete(byAccount.get(hash))
    byAccount.delete(hash)
  }
  function issue(hash, slot, enabled) {
    revoke(hash)
    if (!enabled) return
    const key = randomBytes(32).toString('base64url')
    byAccount.set(hash, key)
    tickets.set(key, { hash, slot, expires: null })
    return key
  }
  function release(hash, code) {
    const ticket = tickets.get(byAccount.get(hash))
    if (ticket && [1001, 1006, 1011, 1012, 1013].includes(code)) ticket.expires = now() + 40_000
    else revoke(hash)
  }
  function take(key) {
    const ticket = tickets.get(key)
    if (!ticket) return
    if (ticket.expires === null) return { busy: true }
    revoke(ticket.hash)
    if (ticket.expires > now()) return ticket
  }
  function prune() {
    const time = now()
    for (const { hash, expires } of tickets.values()) if (expires !== null && expires <= time) revoke(hash)
  }
  return { issue, release, take, revoke, prune }
}
