import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advanceTime, createWorld, join, step } from '../src/core/sim.js'
import { controlChannel } from '../src/net/control-channel.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'
import { WAYPOINTS } from '../src/world/places.js'
import { approach, positionStatus } from '../tools/realm-endurance.mjs'
import { captureProgress, defend, observeSiege, rallyStart, readDefender, routeFor } from './realm-route.mjs'

test('shutdown comparison catches a lost nested upgrade, stale balances and a swapped account', () => {
  const world = createWorld()
  const a = join(world, 'a', 'Lara'), b = join(world, 'b', 'Mara')
  const accounts = new Map([['one', { hero: a }], ['two', { hero: b }]])
  const matches = captureProgress({ world, accounts })
  const reloaded = { accounts: new Map(JSON.parse(JSON.stringify([...accounts]))) }
  a.forged.armor[0]++
  assert.equal(matches(reloaded), 2)
  reloaded.accounts.get('one').hero.forged.armor[0]++
  assert.equal(matches(reloaded), 1)
  reloaded.accounts.get('two').hero.gold--
  assert.equal(matches(reloaded), 0)
  assert.equal(matches({ accounts: new Map([['two', { hero: a }], ['one', { hero: b }]]) }), 0)
})

test('a defender uses area spells on a real attack and leaves travel in control of departures', () => {
  const c = { index: 0, combat: 0, cd: [0, 0, 0], mp: 60, hp: 40, maxHp: 100, potions: 1, potionCd: 0 }
  const sample = (cast = 0, action) => {
    const input = { cast, action }
    defend(input, c, 1)
    return input
  }
  assert.equal(sample().cast, 0)
  assert.equal(sample().action, undefined)
  c.raid = 1
  assert.equal(sample().cast, 1)
  c.combat = 1
  assert.equal(sample().cast, 2)
  assert.equal(sample().action, 'potion')
  c.cd[2] = 3
  assert.equal(sample().cast, 1)
  c.mp = 0
  assert.equal(sample().cast, 0)
  c.mp = 50
  assert.equal(sample(-1).cast, -1)
  assert.equal(sample(-1, 'travel:1').action, 'travel:1')
  c.raid = 2
  assert.equal(sample().cast, 1)
  c.combat = 0
  assert.equal(sample().cast, 0)
})

test('a late registration gets the next complete warmup and a fixed destination for each rally', () => {
  assert.equal(rallyStart(28), 30)
  assert.equal(rallyStart(29), 90)
  assert.throws(() => rallyStart(undefined), /clock/)
  const place = routeFor('mixed', 480)
  // Midnight falls inside this crowd phase. Change towns only on the next visit.
  assert.equal(place(0, 30000), 1)
  assert.equal(place(0, 59999), 1)
  assert.equal(place(0, 90000), 2)
})

test('a sparse update preserves the active attack and a victory ends the defensive rotation', () => {
  const c = {}
  const hero = { mp: 80, cd: [0, 0, 0], potionCd: 0 }
  const active = { type: 'moon', name: 'Alderwick under siege', day: 2, outcome: 'active' }
  readDefender(c, { hero: { ...hero, maxHp: 120, potions: 1 }, patch: { world: { vigil: active } } })
  readDefender(c, { hero, patch: { world: {} } })
  assert.deepEqual([c.raid, c.maxHp, c.potions], [2, 120, 1])
  const won = { ...active, outcome: 'won' }
  readDefender(c, { hero: { ...hero, potions: 0 }, patch: { world: { vigil: won } } })
  assert.deepEqual([c.raid, c.potions], [-1, 0])
  const window = {}
  for (const vigil of [active, won]) observeSiege(window, { time: 1158, vigil })
  assert.deepEqual(window, { siege: 'Alderwick', siegeDay: 2, attacked: true, defended: true })
})

// Keep the old failure reproducible. Start 20 seconds before a departure,
// just ahead of the first attack. Sample at 30 Hz, simulate at 20 Hz and
// refresh each simulated client's view at 10 Hz. No socket timing involved.
test('a departing Rookhaven crowd still gets caught in combat if the siege starts late', () => {
  const world = createWorld()
  world.publicRealm = true
  advanceTime(world, 411)
  const controls = {}
  const group = Array.from({ length: 200 }, (_, i) => {
    const id = 'm' + i
    controls[id] = { action: 'travel:1' }
    return { i, id, hero: join(world, id, 'Mage' + i), channel: controlChannel(), input: {}, actions: [] }
  })
  step(world, controls, .05)
  let frame = 0
  const window = {}
  const casts = new Set()
  for (let tick = 0; tick < 600; tick++) {
    const now = tick * 50
    if (tick % 2 === 0) for (const c of group) {
      const { x, z, combat, hp } = c.hero
      Object.assign(c, { x, z, combat, hp })
    }
    while (frame * 1000 / 30 <= now) {
      const ms = frame * 1000 / 30
      for (const c of group) {
        const a = c.i * 2.39996323 + frame * .95 / 30
        const input = {
          x: Math.cos(a), z: Math.sin(a), auto: true,
          cast: (c.i + frame) % 15 === 0 ? 0 : -1,
          action: c.hp <= 0 && frame % 30 === 0 ? 'revive' : undefined,
        }
        const target = ms < 20000 ? 1 : c.i % 12
        const preparing = ms >= 13500 && ms < 20000 && c.i % 12 !== 1
        if (c.hp > 0) approach(input, c, WAYPOINTS, target, preparing, (frame + c.i) % 30 === 0, ms)
        if (c.channel(input, ms)) acceptInput(c, input, ms)
      }
      frame++
    }
    for (const c of group) controls[c.id] = inputForStep(c, now)
    const events = step(world, controls, .05)
    observeSiege(window, world)
    if (now >= 20000) for (const event of events) if (event.type === 'cast') casts.add(event.id)
    if (now === 24950) {
      assert.equal(window.siege, 'Rookhaven')
      assert.equal(window.attacked, true)
      const status = group.map(c => positionStatus(c.hero, WAYPOINTS, c.i % 12))
      assert.ok(status.filter(s => s === 'combat').length > 10)
      assert.ok(status.filter(s => s === 'positioned').length < 190)
    }
  }
  assert.ok(casts.size > 0 && casts.size < 190)
})
