import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import {
  SCROLL_CAP,
  improvement,
  rates,
  restoreRewards,
  rewardAction,
  rollLoot,
  scrolls,
} from '../src/core/rewards.js'

const mage = () => ({
  ...restoreRewards(),
  id: 'me',
  weapons: [0],
  armors: [0],
  kills: 3,
  gold: 1000,
})
const world = () => ({ lootSeed: 1875344, drops: [] })

test('starter scrolls migrate once and reward profiles are independent validated copies', () => {
  const hero = mage()
  assert.deepEqual(hero.scrolls, [2, 1, 1])
  hero.scrolls.fill(0)
  hero.training[0] = 4
  hero.forged.armor[0] = 3
  const saved = restoreRewards(hero)
  hero.forged.armor[0] = 0
  hero.training[0] = 0
  hero.scrolls[0]++
  assert.deepEqual(saved.scrolls, [0, 0, 0])
  assert.deepEqual(saved.training, [4, 0, 0])
  assert.deepEqual(saved.forged.armor, [3, 0, 0, 0, 0, 0, 0, 0])
  const invalid = restoreRewards({
    scrolls: [1000, -3, 1.5, 1],
    training: [0, '5', 99],
    forged: { weapon: [3, -2, Infinity, null, 2, 6, 8], armor: 'wrong' },
  })
  assert.deepEqual(invalid.scrolls, [SCROLL_CAP, 0, 0])
  assert.deepEqual(invalid.training, [0, 0, 5])
  assert.deepEqual(invalid.forged.weapon, [3, 0, 0, 0, 2, 5, 5, 0])
  assert.deepEqual(invalid.forged.armor, [0, 0, 0, 0, 0, 0, 0, 0])
})

test('training and forging increase price each rank, with separate upgrades on every item', () => {
  for (const [slot, steps] of [
    ['training', [2, 10, 8]],
    ['weapon', Array(8).fill(2)],
    ['armor', Array(8).fill(1)],
  ]) {
    for (const [i, step] of steps.entries()) {
      const p = mage()
      if (slot !== 'training' && i) p[slot + 's'].push(i)
      const action = 'upgrade:' + slot + ':' + i
      const base = slot === 'training' ? 40 : 24 + 6 * i
      for (let rank = 0; rank < 5; rank++) {
        const quote = improvement(p, slot, i)
        assert.equal(quote.rank, rank)
        assert.equal(quote.bonus, rank * step)
        assert.equal(quote.cost, base * (rank + 1))
        const before = p.gold
        assert.deepEqual(rewardAction(p, action), { name: quote.name, value: quote.cost })
        assert.equal(p.gold, before - quote.cost)
        assert.equal(improvement(p, slot, (i + 1) % steps.length).rank, 0)
      }
      assert.equal(improvement(p, slot, i).bonus, 5 * step)
      const before = structuredClone(p)
      assert.ok(rewardAction(p, action).message)
      assert.deepEqual(p, before)
    }
  }
})

test('unowned equipment, invalid actions, full scroll stacks and insufficient gold cost nothing', () => {
  const p = mage()
  for (const action of [
    'upgrade:weapon:3',
    'upgrade:armor:1',
    'upgrade:training:3',
    'stock:-1',
    'stock:3',
    'stock:0:1',
    'upgrade:constructor:0',
    null,
  ]) {
    assert.ok(rewardAction(p, action).message)
    assert.deepEqual(p, mage())
  }
  for (const [i, item] of scrolls.entries()) {
    p.scrolls[i] = SCROLL_CAP - 1
    p.gold = item.price - 1
    const action = 'stock:' + i
    assert.ok(rewardAction(p, action).message)
    assert.equal(p.gold, item.price - 1)
    p.gold = 2 * item.price
    assert.deepEqual(rewardAction(p, action), { name: item.name, value: item.price })
    assert.equal(p.scrolls[i], SCROLL_CAP)
    assert.ok(rewardAction(p, action).message)
    assert.equal(p.gold, item.price)
  }
  p.gold = 39
  assert.ok(rewardAction(p, 'upgrade:training:1').message)
  assert.equal(p.training[1], 0)
  assert.equal(p.gold, 39)
})

test('the first weapon and armor are guaranteed, then a checkpoint reproduces future rolls', () => {
  const p = mage()
  const w = world()
  const enemy = { rank: 0, level: 1 }
  p.kills = 1
  assert.deepEqual(rollLoot(w, p, enemy).drops, [{ slot: 'weapon', tier: 1 }])
  p.kills = 2
  assert.deepEqual(rollLoot(w, p, enemy).drops[0], { slot: 'armor', tier: 1 })
  p.kills = 3
  const saved = JSON.parse(JSON.stringify(w))
  const rolls = (state) => Array.from({ length: 64 }, () => rollLoot(state, p, enemy))
  const rewards = rolls(w)
  assert.deepEqual(rolls(saved), rewards)
  assert.ok(new Set(rewards.map((r) => r.gold)).size > 1)
})

test('rolls follow the rank table, including simultaneous drops and increasingly valuable gear', () => {
  const p = mage()
  const n = 10000
  let gold = 0
  let epic = 0
  for (const [rank, odds] of rates.entries()) {
    const w = world()
    const counts = { gear: 0, potion: 0, scroll: 0 }
    let total = 0
    let best = 0
    let triples = 0
    const types = new Set()
    for (let i = 0; i < n; i++) {
      const result = rollLoot(w, p, { rank, level: 5 })
      assert.ok(Number.isInteger(result.gold) && result.gold > 0)
      total += result.gold
      if (result.drops.length === 3) triples++
      for (const d of result.drops) {
        if (d.slot === 'potion' || d.slot === 'scroll') {
          counts[d.slot]++
          if (d.slot === 'scroll') types.add(d.tier)
        } else {
          assert.ok(['weapon', 'armor'].includes(d.slot))
          assert.ok([1, 2, 3].includes(d.tier))
          counts.gear++
          if (d.tier === 3) best++
        }
      }
    }
    assert.deepEqual(types, new Set([0, 1, 2]))
    for (const key of Object.keys(odds)) assert.ok(Math.abs(counts[key] / n - odds[key]) < 0.02)
    assert.ok(triples > 0 && total > gold && best > epic)
    gold = total
    epic = best
  }
})

test('duplicate loot offers the matching piece or salvage, ignoring other mages’ personal drops', () => {
  const p = mage()
  const e = { rank: 3, level: 8 }
  const first = rollLoot(world(), p, e)
  const { slot, tier } = first.drops[0]
  const other = slot === 'weapon' ? 'armor' : 'weapon'
  const w = world()
  w.drops.push({ owner: 'friend', slot, tier })
  assert.deepEqual(rollLoot(structuredClone(w), p, e), first)
  w.drops.push({ owner: p.id, slot, tier })
  assert.deepEqual(rollLoot(structuredClone(w), p, e).drops[0], { slot: other, tier })
  p[other + 's'].push(tier)
  const salvaged = rollLoot(w, p, e)
  assert.ok(salvaged.gold > first.gold)
  assert.deepEqual(salvaged.drops, first.drops.slice(1))
})

test('only the main Warden reserves his guaranteed epic armor during a loot roll', () => {
  const enemy = { kind: 'warden', level: 5, rank: 3 }
  const roll = (boss) => rollLoot({ lootSeed: 1, drops: [] }, mage(), boss).drops[0]
  assert.deepEqual(roll(enemy), { slot: 'weapon', tier: 3 })
  assert.deepEqual(roll({ ...enemy, hunt: 0 }), { slot: 'armor', tier: 3 })
  assert.deepEqual(roll({ ...enemy, dungeon: 0 }), { slot: 'armor', tier: 3 })
})
