import { restoreQuests } from './quests.js'

// Personal loot and merchant prices are shared by solo play and the party host.
export const SCROLL_CAP = 9
export const scrolls = [
  {
    name: 'Scroll of Recall',
    description: 'Escape to the Sanctuary, even in combat.',
    color: '#86dbff',
    price: 16,
  },
  {
    name: 'Scroll of Passage',
    description: 'Travel to any waystone from anywhere outside combat.',
    color: '#62e2b6',
    price: 24,
  },
  {
    name: 'Scroll of the Hunt',
    description: 'Approach an active world boss from outdoors, outside combat.',
    color: '#ffac64',
    price: 36,
  },
]

const maxRank = 5
const training = [
  { name: 'Spellcraft', step: 2, stat: 'spell power' },
  { name: 'Vigor', step: 10, stat: 'maximum health' },
  { name: 'Attunement', step: 8, stat: 'maximum mana' },
]
const forging = {
  weapon: { name: 'Weapon honing', step: 2, stat: 'spell power' },
  armor: { name: 'Armor tempering', step: 1, stat: 'defense' },
}

function counts(source, length, limit) {
  return Array.from({ length }, (_, i) => {
    const n = Array.isArray(source) ? source[i] : 0
    return Number.isSafeInteger(n) ? Math.min(limit, Math.max(0, n)) : 0
  })
}

export function restoreRewards(profile = {}) {
  // An empty stack is a real save. Only legacy heroes get the starter pack.
  return {
    quests: restoreQuests(profile?.quests),
    scrolls: counts(profile?.scrolls ?? [2, 1, 1], scrolls.length, SCROLL_CAP),
    training: counts(profile?.training, training.length, maxRank),
    forged: {
      weapon: counts(profile?.forged?.weapon, 8, maxRank),
      armor: counts(profile?.forged?.armor, 8, maxRank),
    },
  }
}

export function improvement(p, slot, i) {
  if (!Number.isInteger(i) || i < 0) return null
  const personal = slot === 'training'
  if (personal ? i >= training.length : !Object.hasOwn(forging, slot) || i >= 8) return null
  const { name, step, stat } = personal ? training[i] : forging[slot]
  const rank = personal ? p.training[i] : p.forged[slot][i]
  const cost = rank === maxRank ? 0 : (rank + 1) * (personal ? 40 : 24 + 6 * i)
  return {
    name,
    description: '+' + step + ' ' + stat + ' per rank' + (personal ? '.' : ' while equipped.'),
    rank,
    max: maxRank,
    cost,
    bonus: rank * step,
    step,
  }
}

// The simulation checks proximity to a merchant and updates derived stats.
// Validate the full purchase before changing any balances or ranks.
export function rewardAction(p, action) {
  if (
    typeof action !== 'string' ||
    !/^(stock:[0-2]|upgrade:(training:[0-2]|(weapon|armor):[0-7]))$/.test(action)
  )
    return { message: 'Unknown purchase.' }
  const [verb, slot, tier] = action.split(':')
  const isScroll = verb === 'stock'
  const i = Number(isScroll ? slot : tier)
  if (!isScroll && slot !== 'training' && !p[slot + 's'].includes(i))
    return { message: 'Acquire this item before upgrading it.' }
  const item = isScroll ? scrolls[i] : improvement(p, slot, i)
  const balance = isScroll ? p.scrolls : slot === 'training' ? p.training : p.forged[slot]
  const value = isScroll ? item.price : item.cost
  if (balance[i] >= (isScroll ? SCROLL_CAP : item.max))
    return { message: isScroll ? 'This scroll stack is full.' : 'Already at maximum rank.' }
  if (p.gold < value) return { message: 'You need ' + (value - p.gold) + ' more gold.' }
  p.gold -= value
  balance[i]++
  return { name: item.name, value }
}

// Normal, veteran, elite, boss. Each category gets a separate roll.
export const rates = [
  { gear: 0.18, potion: 0.28, scroll: 0.1 },
  { gear: 0.3, potion: 0.4, scroll: 0.18 },
  { gear: 0.52, potion: 0.6, scroll: 0.32 },
  { gear: 1, potion: 1, scroll: 0.75 },
]

// A world carries its own 32-bit random state across saves and disconnects.
function roll(w) {
  w.lootSeed = (Math.imul(w.lootSeed, 1664525) + 1013904223) >>> 0
  return w.lootSeed / 4294967296
}

export const spireWarden = (e) =>
  e.kind === 'warden' && !e.vessa && !e.sunBoss && !e.northBoss && !e.selkaBoss && !e.dhoramBoss && !e.lethraBoss && !e.avaraBoss && !e.mirethBoss && !e.othrysBoss &&
  e.hunt == null && e.dungeon == null && e.cave == null && e.vault == null && e.abyss == null && e.rift == null

export function rollLoot(w, p, e, unclaimed = w.drops) {
  const rank = e.rank ?? (e.kind === 'warden' ? 3 : 0)
  const chance = rates[rank]
  const base = rank === 3 ? 120 + 5 * e.level : (6 + 2 * e.level) * [1, 1.5, 2.25][rank]
  let gold = Math.round(base * (0.75 + 0.5 * roll(w)))
  const drops = []
  // The main Warden also awards Shroud of Stars directly on this kill.
  const shroud = spireWarden(e)
  const missing = (slot, tier) =>
    !(shroud && slot === 'armor' && tier === 3) &&
    !p[slot + 's'].includes(tier) &&
    !unclaimed.some((d) => d.owner === p.id && d.slot === slot && d.tier === tier)

  // Preserve the opening lesson on picking up and equipping a staff.
  const starter = p.kills === 1 ? 'weapon' : 'armor'
  if (rank < 3 && (p.kills === 1 || p.kills === 2) && missing(starter, 1)) {
    drops.push({ slot: starter, tier: 1 })
    if (p.kills === 1) return { gold, drops }
  } else if (roll(w) < chance.gear) {
    const quality = roll(w)
    const tier =
      quality < [0.02, 0.08, 0.25, 0.75][rank] ? 3 : quality < [0.2, 0.55, 0.8, 1][rank] ? 2 : 1
    // An unclaimed drop counts as owned. Try the matching piece, then salvage.
    const choices = roll(w) < 0.5 ? ['weapon', 'armor'] : ['armor', 'weapon']
    const slot = choices.find((s) => missing(s, tier))
    if (slot) drops.push({ slot, tier })
    else gold += [0, 8, 20, 45][tier]
  }
  if (roll(w) < chance.potion) drops.push({ slot: 'potion', tier: 0 })
  if (roll(w) < chance.scroll) {
    const kind = roll(w)
    drops.push({ slot: 'scroll', tier: kind < 0.45 ? 0 : kind < 0.8 ? 1 : 2 })
  }
  return { gold, drops }
}
