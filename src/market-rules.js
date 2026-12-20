// The same inventory limits apply in the preview and at settlement. Never
// accept client-supplied names, descriptions, stats, seller IDs or forge bonuses.
import { duplicate, equipment } from './barter.js'
import { scrolls, SCROLL_CAP } from './rewards.js'
import { isFighter } from './siege.js'
import { STOCK } from './sim.js'

export const MAX_PRICE = 999_999
export const STALL_SIZE = 6
export const LISTING_DAYS = 7
export const isGear = (slot) => slot === 'weapon' || slot === 'armor'
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max

export function itemInfo({ slot, tier }) {
  if (slot === 'potion') return STOCK[0][0]
  if (slot === 'scroll') return scrolls[tier]
  return equipment[slot][tier]
}

export function validLot(lot) {
  if (!integer(lot?.price, 1, MAX_PRICE)) return false
  const { slot, tier, count, rank } = lot
  if (isGear(slot))
    return integer(tier, 1, equipment[slot].length - 1) && count === 1 && integer(rank, 0, 5)
  if (rank !== 0) return false
  if (slot === 'potion') return tier === 0 && integer(count, 1, 5)
  return slot === 'scroll' && integer(tier, 0, scrolls.length - 1) && integer(count, 1, SCROLL_CAP)
}

export function stock(p) {
  const goods = [{ slot: 'potion', tier: 0, rank: 0, count: p.potions }]
  p.scrolls.forEach((count, tier) => goods.push({ slot: 'scroll', tier, rank: 0, count }))
  for (const slot of ['weapon', 'armor']) {
    for (const tier of p[slot + 's']) {
      if (tier && tier !== p[slot]) goods.push({ slot, tier, rank: p.forged[slot][tier], count: 1 })
    }
  }
  return goods.filter((item) => item.count)
}

export function marketBlock(world, p) {
  if (!world.publicRealm) return 'Enter the public realm to use the marketplace.'
  if (p.hp <= 0) return 'Revive before trading.'
  if (p.combat > 0) return 'Wait for combat to end.'
  if (isFighter(world, p)) return 'Finish the siege first.'
  return ''
}

export function receiveBlock(world, p, { slot, tier, count }) {
  if (slot === 'potion' && p.potions + count > 5) return 'Your belt holds five potions.'
  if (slot === 'scroll' && p.scrolls[tier] + count > SCROLL_CAP)
    return 'You can carry only ' + SCROLL_CAP + ' of each scroll.'
  if (isGear(slot) && duplicate(world, p, slot, tier))
    return 'You have this item in your gear or among your drops.'
  return ''
}
