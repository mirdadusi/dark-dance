import { randomUUID } from 'node:crypto'
import { capacity, emptyOffer, isEmpty, readOffer, tradeBlock } from './barter.js'
import { acceptsInvite } from '../server/citizens.js'

// One session per pair. Invitations, proposals and confirmations never enter a
// world snapshot or the stream seen by spectators.
const sessions = new WeakMap()
const invitations = new WeakMap()
const inviteMs = 45_000
const tradeMs = 120_000

function current(room, player) {
  return sessions.get(room)?.find((s) => s.players.includes(player))
}

function tell(room, player, session, message = '', complete = false) {
  const peer = [...room.members].find((member) => member.id === player)
  if (peer?.ws.readyState !== 1) return
  let trade = null
  if (session) {
    const { id, rev, players, open, offers, ready, expires } = session
    trade = {
      id,
      rev,
      players,
      open,
      offers,
      ready,
      seconds: Math.max(0, (expires - Date.now()) / 1000),
    }
  }
  peer.ws.send(JSON.stringify({ type: 'trade', trade, message, complete }))
}

function publish(room, session) {
  for (const id of session.players) tell(room, id, session)
}

function end(room, session, message, complete = false) {
  const live = sessions.get(room)
  live.splice(live.indexOf(session), 1)
  for (const id of session.players) tell(room, id, null, message, complete)
}

function obstruction(room, session) {
  const { world, members } = room
  if (Date.now() >= session.expires) return 'Trade expired.'
  if (session.cycle !== world.cycle) return 'A new journey ended the trade.'
  if (session.players.some((id) => ![...members].some((m) => m.id === id && m.ws.readyState === 1)))
    return 'Trade partner disconnected.'
  if (world.publicRealm && !acceptsInvite(room, ...session.players)) return 'Mage unavailable.'
  const players = session.players.map((id) => world.players[id])
  const reason = tradeBlock(world, ...players)
  if (reason) return reason
  for (const [i, offer] of session.offers.entries()) {
    if (!readOffer(world, players[i], players[1 - i], offer)) return 'Inventory changed. Trade cancelled.'
    const full = capacity(players[i], offer, session.offers[1 - i])
    if (full) return full
  }
  return ''
}

export function checkTrades(room) {
  const live = sessions.get(room)
  if (!live?.length) return
  for (const session of [...live]) {
    const reason = obstruction(room, session)
    if (reason) end(room, session, reason)
  }
}

function inventory(p) {
  const { gold, potions, scrolls, weapons, armors, forged } = p
  return { gold, potions, scrolls, weapons, armors, forged }
}

function transfer(before, give, take) {
  const after = structuredClone(before)
  after.gold += take.gold - give.gold
  after.potions += take.potions - give.potions
  for (let i = 0; i < after.scrolls.length; i++) after.scrolls[i] += take.scrolls[i] - give.scrolls[i]
  for (const { slot, tier } of give.gear) {
    after[slot + 's'] = after[slot + 's'].filter((n) => n !== tier)
    after.forged[slot][tier] = 0
  }
  for (const { slot, tier, rank } of take.gear) {
    const items = after[slot + 's']
    items.push(tier)
    items.sort((a, b) => a - b)
    after.forged[slot][tier] = rank
  }
  return after
}

function settle(room, session, checkpoint) {
  // Only spare equipment can move. Both mages keep their equipped items
  // and derived combat stats. Keep the originals until one atomic save of
  // both inventories succeeds. No simulation tick runs during this change.
  const players = session.players.map((id) => room.world.players[id])
  const before = players.map(inventory)
  const after = before.map((inv, i) => transfer(inv, session.offers[i], session.offers[1 - i]))
  players.forEach((p, i) => Object.assign(p, after[i]))
  let saved = false
  try {
    saved = checkpoint(room)
  } catch {
    saved = false
  }
  if (!saved) {
    players.forEach((p, i) => Object.assign(p, before[i]))
    return end(room, session, 'Could not save. Nothing changed hands.')
  }
  end(room, session, 'Trade complete', true)
}

export function trade(room, player, data, checkpoint) {
  const session = current(room, player)
  const warn = (message) => tell(room, player, session, message)
  const { world } = room
  const p = world.players[player]
  if (!p) return
  if (data.action === 'invite') {
    if (session) return warn('Finish your current trade first.')
    const { target } = data
    if (typeof target !== 'string' || !Object.hasOwn(world.players, target)) return warn('Mage unavailable.')
    if (world.publicRealm && !acceptsInvite(room, player, target)) return warn('Mage unavailable.')
    const reason = tradeBlock(world, p, world.players[target])
    if (reason) return warn(reason)
    if (current(room, target)) return warn('That mage is already trading.')
    if (Date.now() < invitations.get(p)) return warn('Wait a moment before inviting again.')
    invitations.set(p, Date.now() + 3000)
    const next = {
      id: randomUUID(),
      rev: 0,
      cycle: world.cycle,
      players: [player, target],
      open: false,
      expires: Date.now() + inviteMs,
      offers: [emptyOffer(), emptyOffer()],
      ready: [false, false],
    }
    if (!sessions.has(room)) sessions.set(room, [])
    sessions.get(room).push(next)
    return publish(room, next)
  }
  if (!session || data.id !== session.id) return warn('That trade is no longer available.')
  if (data.action === 'cancel') return end(room, session, 'Trade cancelled.')
  const reason = obstruction(room, session)
  if (reason) return end(room, session, reason)
  if (data.rev !== session.rev) return warn('Offer changed. Review the new terms.')
  const i = session.players.indexOf(player)
  if (!session.open) {
    if (data.action !== 'accept' || i !== 1) return warn('Waiting for the invited mage.')
    session.open = true
    session.rev++
  } else if (data.action === 'offer') {
    const other = world.players[session.players[1 - i]]
    const offer = readOffer(world, p, other, data.offer)
    if (!offer) return warn('Check quantities, ownership and equipped items.')
    const opposite = session.offers[1 - i]
    const full = capacity(other, opposite, offer) || capacity(p, offer, opposite)
    if (full) return warn(full)
    session.offers[i] = offer
    session.ready.fill(false)
    session.rev++
  } else if (data.action === 'withdraw' && session.ready[i]) {
    session.ready.fill(false)
    session.rev++
  } else if (data.action === 'confirm') {
    if (session.offers.every(isEmpty)) return warn('Add something to the trade first.')
    session.ready[i] = true
    if (session.ready.every(Boolean)) return settle(room, session, checkpoint)
  } else return warn('That action is unavailable.')
  session.expires = Date.now() + tradeMs
  publish(room, session)
}

export function trading(room, id) {
  return current(room, id)?.open === true
}

// A crowd should never make an already invited trade partner disappear.
export function tradePartner(room, id) {
  return current(room, id)?.players.find((other) => other !== id)
}
