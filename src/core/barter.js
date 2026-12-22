// Shared trade rules keep the party screen and the world host in agreement.
// The host always evaluates them again on its own copy of both inventories.
import { isFighter } from './siege.js'
import { dueling } from './arena.js'
import { scrolls, SCROLL_CAP } from './rewards.js'
import { WEAPONS, ARMORS } from './sim.js'

export const equipment = { weapon: WEAPONS, armor: ARMORS }
export const emptyOffer = () => ({ gold: 0, potions: 0, scrolls: scrolls.map(() => 0), gear: [] })
export const isEmpty = (offer) =>
  !offer.gold && !offer.potions && !offer.scrolls.some(Boolean) && !offer.gear.length

export function tradeBlock(world, a, b) {
  if (!a || !b || a === b) return 'That mage is unavailable.'
  if (world.won) return 'Finish the victory celebration first.'
  if (a.hp <= 0 || b.hp <= 0) return 'Both mages must be alive.'
  if (a.gust || b.gust) return 'Land before trading.'
  if (dueling(a) || dueling(b)) return 'Finish the duel first.'
  if (a.combat > 0 || b.combat > 0) return 'Wait for combat to end.'
  if (isFighter(world, a) || isFighter(world, b)) return 'Finish the siege first.'
  if (Math.hypot(a.x - b.x, a.z - b.z) > 6) return 'Move within six steps.'
  return ''
}

export function duplicate(world, p, slot, tier) {
  return (
    p[slot + 's'].includes(tier) ||
    world.drops.some((d) => d.owner === p.id && d.slot === slot && d.tier === tier)
  )
}

const amount = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max

// Reconstruct from an allowlist. Sender, level, bonuses and item descriptions
// never come from the wire. The displayed forge rank must still match.
export function readOffer(world, p, other, raw) {
  if (
    !amount(raw?.gold, p.gold) ||
    !amount(raw.potions, p.potions) ||
    !Array.isArray(raw.scrolls) ||
    raw.scrolls.length !== scrolls.length ||
    !scrolls.every((_, i) => amount(raw.scrolls[i], p.scrolls[i])) ||
    !Array.isArray(raw.gear) ||
    raw.gear.length > WEAPONS.length + ARMORS.length - 2
  )
    return null

  const gear = []
  for (const piece of raw.gear) {
    if (!piece || !['weapon', 'armor'].includes(piece.slot)) return null
    const { slot, tier, rank } = piece
    if (
      !amount(tier, equipment[slot].length - 1) ||
      tier === 0 ||
      p[slot] === tier ||
      !p[slot + 's'].includes(tier) ||
      !Number.isInteger(rank) ||
      p.forged[slot][tier] !== rank ||
      duplicate(world, other, slot, tier) ||
      gear.some((item) => item.slot === slot && item.tier === tier)
    )
      return null
    gear.push({ slot, tier, rank })
  }
  return { gold: raw.gold, potions: raw.potions, scrolls: [...raw.scrolls], gear }
}

export function capacity(p, give, take) {
  if (p.gold - give.gold + take.gold > 1e9) return p.name + ' cannot carry more gold.'
  if (p.potions - give.potions + take.potions > 5) return p.name + ' can carry only five potions.'
  for (let i = 0; i < scrolls.length; i++) {
    if (p.scrolls[i] - give.scrolls[i] + take.scrolls[i] > SCROLL_CAP)
      return p.name + ' has no room for ' + scrolls[i].name + '.'
  }
  return ''
}
