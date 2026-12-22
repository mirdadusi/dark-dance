import { randomUUID } from 'node:crypto'
import { hiddenFrom, sendPeer } from './citizens.js'
import { checkTrades } from './trade.js'
import { activeSlot, characterAt } from './characters.js'
import {
  itemInfo,
  LISTING_DAYS,
  marketBlock,
  receiveBlock,
  STALL_SIZE,
  stock,
  validLot,
} from '../core/market-rules.js'

const MAX_ACTIVE = 192
const HISTORY = 3
// Pre-roster listings belong to the first character. Keep the six-space
// limit per account, but settle and disclose receipts only to the posting mage.
const sellerSlot = ({ sellerSlot = 0 }) => sellerSlot
const mine = (lot, id, slot) => lot.seller === id && sellerSlot(lot) === slot
const validDate = (t) => Number.isSafeInteger(t) && t >= 0 && t <= 8.64e15

// Escrow is saved alongside both inventories, never in the broadcast world.
// Expiry turns a lot into a private return. No timer or write is needed while
// the realm is asleep, and absent sellers never lose items to a full bag.
export function validMarket(data, accounts) {
  if (data === undefined) return true
  const { lots, sales } = data ?? {}
  if (!Array.isArray(lots) || !Array.isArray(sales)) return false
  const owners = new Map(Array.from(accounts.values(), (entry) => [entry.hero.id, entry]))
  const ids = new Set()
  for (const entries of [lots, sales]) {
    const totals = new Map()
    const active = entries === lots
    for (const item of entries) {
      if (!validLot(item) || !owners.has(item.seller)) return false
      const character = characterAt(owners.get(item.seller), sellerSlot(item))
      if (!character) return false
      const key = active ? item.seller : character
      const count = (totals.get(key) || 0) + 1
      if (count > (active ? STALL_SIZE : HISTORY)) return false
      totals.set(key, count)
      if (!validDate(active ? item.expires : item.soldAt)) return false
      if (active) {
        if (typeof item.id !== 'string' || !/^[a-f0-9-]{36}$/.test(item.id) || ids.has(item.id)) return false
        ids.add(item.id)
      }
    }
  }
  return true
}

function send(peer, packet) {
  sendPeer(peer, { type: 'market', ...packet })
}

function report(peer, board, room, now, result) {
  const listings = []
  let accountSpaces = 0
  const slot = activeSlot(room.byId.get(peer.id))
  for (const lot of board.lots) {
    const own = lot.seller === peer.id
    if (own) accountSpaces++
    if (own && sellerSlot(lot) !== slot) continue
    if (!own && (lot.expires <= now || hiddenFrom(room, peer.id, lot.seller))) continue
    const { seller, sellerSlot: posting = 0, ...item } = lot
    const name = characterAt(room.byId.get(seller), posting).hero.name
    listings.push({ ...item, seller: name, mine: own })
  }
  const sales = board.sales
    .filter((s) => mine(s, peer.id, slot))
    .map(({ seller, sellerSlot, ...sale }) => sale)
  send(peer, { listings, sales, accountSpaces, now, nonce: peer.marketNonce, ...result })
}

export function refreshMarket(room, affected) {
  if (!room.market) return
  for (const peer of room.members)
    if (peer.marketNonce && (!affected || affected.includes(peer.id)))
      report(peer, room.market, room, Date.now())
}

function transfer(p, { slot, tier, count, rank }, sign) {
  if (slot === 'potion') return { potions: p.potions + sign * count }
  if (slot === 'scroll') {
    const scrolls = [...p.scrolls]
    scrolls[tier] += sign * count
    return { scrolls }
  }
  const items = p[slot + 's']
  const ranks = [...p.forged[slot]]
  ranks[tier] = sign > 0 ? rank : 0
  return {
    [slot + 's']: sign > 0 ? [...items, tier].sort((a, b) => a - b) : items.filter((n) => n !== tier),
    forged: { ...p.forged, [slot]: ranks },
  }
}

// Never mutate an array from the original inventory or board. A failed
// checkpoint restores every touched field before the next socket can act.
function commit(room, board, changes, checkpoint) {
  const before = room.market
  const restore = changes.map(([p, patch]) => Object.fromEntries(Object.keys(patch).map((k) => [k, p[k]])))
  room.market = board
  for (const [p, patch] of changes) Object.assign(p, patch)
  try {
    if (checkpoint(room)) return true
  } catch {
    // The host normally returns false on I/O failure.
  }
  room.market = before
  changes.forEach(([p], i) => Object.assign(p, restore[i]))
  return false
}

export function market(room, player, data, checkpoint) {
  const peer = [...room.members].find((member) => member.id === player)
  const { world } = room
  const p = world.players[player]
  if (!p || peer?.ws.readyState !== 1) return
  const { action } = data
  if (action === 'close') {
    delete peer.marketNonce
    return
  }
  if (!world.publicRealm) return send(peer, { message: marketBlock(world, p) })
  if (action === 'open') peer.marketNonce = randomUUID()
  if (!peer.marketNonce) return send(peer, { message: 'Reopen the marketplace.' })

  const now = Date.now()
  const board = room.market ?? { lots: [], sales: [] }
  const warn = (message) => report(peer, board, room, now, { message })
  if (action === 'open') return report(peer, board, room, now)
  const reason = marketBlock(world, p)
  if (reason) return warn(reason)
  if (data.nonce !== peer.marketNonce) return warn('That request is out of date. Review the listing again.')

  const changes = []
  const posting = activeSlot(room.byId.get(player))
  let { lots, sales } = board
  let message, sold, seller
  if (action === 'list') {
    if (!validLot(data)) return warn('Check the item, quantity and price.')
    if (lots.filter((lot) => lot.seller === player).length >= STALL_SIZE)
      return warn(
        'All six account spaces are in use. Collect returns or cancel an offer on the listing character.',
      )
    if (lots.filter((lot) => lot.expires > now).length >= MAX_ACTIVE)
      return warn('The marketplace is full. Try again after a sale.')
    const { slot, tier, rank, count, price } = data
    const item = stock(p).find((s) => s.slot === slot && s.tier === tier)
    if (!item || item.rank !== rank || item.count < count)
      return warn('Check your supplies, forge ranks and equipped gear.')
    const lot = {
      id: randomUUID(),
      seller: player,
      sellerSlot: posting,
      expires: now + LISTING_DAYS * 86_400_000,
      slot,
      tier,
      rank,
      count,
      price,
    }
    lots = [lot, ...lots]
    changes.push([p, transfer(p, lot, -1)])
    message = itemInfo(lot).name + ' listed for ' + price + ' gold.'
  } else {
    const lot = lots.find((s) => s.id === data.id)
    if (!lot || hiddenFrom(room, player, lot.seller)) return warn('That listing is no longer available.')
    const active = lot.expires > now
    const block = receiveBlock(world, p, lot)
    const name = itemInfo(lot).name
    if (action === 'buy') {
      if (lot.seller === player) return warn('You cannot buy your own listing.')
      if (!active || data.price !== lot.price) return warn('That offer has changed or expired.')
      if (block) return warn(block)
      if (p.gold < lot.price) return warn('You need more gold.')
      const owner = room.byId.get(lot.seller)
      const character = characterAt(owner, sellerSlot(lot))
      seller = character === owner ? world.players[lot.seller] ?? owner.hero : character.hero
      if (!seller || !Number.isSafeInteger(seller.gold) || seller.gold + lot.price > 1e9)
        return warn('The seller cannot receive that much gold.')
      lots = lots.filter((s) => s !== lot)
      changes.push(
        [p, { ...transfer(p, lot, 1), gold: p.gold - lot.price }],
        [seller, { gold: seller.gold + lot.price }],
      )
      const { slot, tier, rank, count, price } = lot
      let kept = 1
      sales = [
        { seller: lot.seller, sellerSlot: sellerSlot(lot), slot, tier, rank, count, price, soldAt: now },
        ...sales.filter((s) => !mine(s, lot.seller, sellerSlot(lot)) || kept++ < HISTORY),
      ]
      message = 'Purchased ' + name + ' × ' + count + ' for ' + price + ' gold.'
      sold = name + ' × ' + count + ' sold for ' + price + ' gold.'
    } else {
      if (!mine(lot, player, posting) || action !== (active ? 'cancel' : 'collect'))
        return warn('That action is unavailable.')
      if (block && !active) return warn(block)
      if (block) {
        lots = lots.map((s) => (s === lot ? { ...s, expires: 0 } : s))
        message = 'Cancelled. Make room and collect your item in My listings.'
      } else {
        changes.push([p, transfer(p, lot, 1)])
        lots = lots.filter((s) => s !== lot)
        message = name + ' returned to your inventory.'
      }
    }
  }

  const next = { lots, sales }
  if (!commit(room, next, changes, checkpoint)) return warn('Could not save. Nothing changed hands.')
  // Consume the request token only after a successful commit. A double-click
  // on a stack cannot post another copy even when the seller owns enough.
  peer.marketNonce = randomUUID()
  checkTrades(room)
  for (const other of room.members) {
    const receipt = seller === world.players[other.id] && sold ? { sold } : {}
    if (other.marketNonce) {
      const result = other === peer ? { complete: action, message } : receipt
      report(other, next, room, now, result)
    } else if (receipt.sold) send(other, receipt)
  }
}
