import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advanceTime, createWorld, join, step } from '../src/core/sim.js'
import { controlChannel } from '../src/net/control-channel.js'
import { decodeEffects } from '../src/net/packed.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'
import { WAYPOINTS } from '../src/world/places.js'
import { approach, positionStatus } from '../tools/realm-endurance.mjs'
import { captureProgress, defend, observeSiege, rallyStart, readDefender, routeFor, scheduledCast } from './realm-route.mjs'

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

test('departing and staying mages have 60 staggered cast slots but only defenders fire to the end', () => {
  for (const departing of [false, true]) for (let index = 0; index < 200; index++) {
    let count = 0, last = 0
    for (let frame = 900; frame < 1800; frame++) {
      const ms = frame * 1000 / 30
      if (scheduledCast(frame, index, ms, departing) === 0) {
        count++
        last = ms
      }
    }
    assert.equal(count, 60)
    assert.equal(last < 58000, departing)
  }
})

test('a late target can delay a whole group even when they had no combat warning', () => {
  function trial(clearance) {
    const world = createWorld()
    world.publicRealm = true
    const group = Array.from({ length: 48 }, (_, index) => {
      const hero = join(world, 'p' + index, 'Mage' + index)
      hero.x = WAYPOINTS[1].x
      hero.z = WAYPOINTS[1].z
      return { index, hero, channel: controlChannel(), input: {}, actions: [] }
    })
    const foe = { ...world.enemies[0], x: WAYPOINTS[1].x + 9, z: WAYPOINTS[1].z,
      hp: 100000, maxHp: 100000, frozen: 1000, safe: 0 }
    world.enemies = []
    let frame = 840
    for (let now = 28000; now <= 35000; now += 50) {
      if (now === 29500) world.enemies.push(foe)
      if (now % 100 === 0) for (const c of group) {
        const { x, z, combat } = c.hero
        Object.assign(c, { x, z, combat })
      }
      while (frame * 1000 / 30 <= now) {
        const ms = frame * 1000 / 30
        for (const c of group) {
          const a = c.index * 2.39996323 + frame * .95 / 30
          const input = { x: Math.cos(a), z: Math.sin(a), auto: true,
            cast: scheduledCast(frame, c.index, ms, clearance && ms < 30000) }
          approach(input, c, WAYPOINTS, ms < 30000 ? 1 : 2, ms < 30000, (frame + c.index) % 30 === 0, ms)
          if (c.channel(input, ms)) acceptInput(c, input, ms)
        }
        frame++
      }
      step(world, Object.fromEntries(group.map(c => [c.hero.id, inputForStep(c, now)])), .05)
    }
    return group.filter(c => positionStatus(c.hero, WAYPOINTS, 2) === 'positioned').length
  }
  assert.ok(trial(false) < 38)
  assert.equal(trial(true), 48)
})

test('a traveller responds once to a nearby warning and discards late cues', () => {
  const c = { waitingFor: 2, combat: 1 }
  const warning = { type: 'attack', tx: 1, tz: 0, radius: 1, delay: .7 }
  const sample = (time, events, action) => {
    c.time = time
    readDefender(c, { hero: { x: 0, z: 0 }, events, patch: { world: { time } } })
    const input = { cast: -1, action }
    defend(input, c, 2)
    assert.equal(input.cast, -1)
    return input.jump
  }
  assert.equal(sample(1, [{ ...warning, tx: 20 }]), undefined)
  assert.equal(sample(1.3), undefined)
  assert.equal(sample(2, [warning]), undefined)
  assert.equal(sample(2.2), undefined)
  assert.equal(sample(2.3), true)
  assert.equal(sample(2.4), undefined)
  assert.equal(sample(3, [warning]), undefined)
  assert.equal(sample(3.3, [], 'travel:2'), undefined)
  assert.equal(sample(4), undefined)
})

test('travellers under repeated strikes can leave Sanctuary through normal inputs', () => {
  const world = createWorld()
  world.publicRealm = true
  advanceTime(world, 4853.5)
  const group = Array.from({ length: 17 }, (_, i) => {
    const hero = join(world, 'p' + i, 'Mage' + i, { level: 4 })
    hero.safe = 0
    hero.combat = 5
    return { hero, peer: { id: hero.id, packed: true }, index: i * 12, channel: controlChannel(), input: {}, actions: [] }
  })
  // Reproduce sustained pressure, not an assertion about which enemies
  // were present in the aggregate two-hour report.
  world.enemies = world.enemies.filter(e => e.kind === 'wraith').slice(0, 2).map((e, i) => {
    const home = { x: Math.cos(i * 2.39), z: Math.sin(i * 2.39) }
    return { ...e, ...home, home, aggro: true, cd: .1 * i, safe: 0, rank: 0, site: -1 }
  })
  const room = { world }
  let frame = 0, warnings = [], jumps = 0
  const stuck = []
  for (let t = 0; t <= 630; t++) {
    const now = t * 50
    const target = now < 6500 ? 0 : 2
    if (t % 2 === 0) {
      const send = realmBroadcast(room, warnings)
      for (const c of group) {
        const message = JSON.parse(send(c.peer))
        decodeEffects(message)
        const { x, z, hp, combat } = message.hero
        Object.assign(c, { x, z, hp, combat, time: message.patch.world.time })
        readDefender(c, message)
      }
      warnings = []
    }
    while (frame * 1000 / 30 <= now) {
      const ms = frame * 1000 / 30
      for (const c of group) {
        const a = c.index * 2.39996323 + frame * .95 / 30
        const input = { auto: true, cast: (frame + c.index) % 15 === 0 ? 0 : -1,
          x: Math.cos(a), z: Math.sin(a) }
        approach(input, c, WAYPOINTS, target, ms < 6500, (frame + c.index) % 30 === 0, ms)
        defend(input, c, target)
        if (input.jump) jumps++
        if (c.combat > 0) assert.ok(!input.action?.startsWith('travel:'))
        if (c.channel(input, ms)) acceptInput(c, input, ms)
      }
      frame++
    }
    const controls = Object.fromEntries(group.map(c => [c.hero.id, inputForStep(c, now)]))
    const events = step(world, controls, .05)
    warnings.push(...events)
    if ([11500, 21500, 31500].includes(now))
      stuck.push(group.filter(c => positionStatus(c.hero, WAYPOINTS, 2) !== 'positioned').length)
  }
  assert.ok(stuck[0] <= 10 && stuck[1] === 0 && stuck[2] === 0, 'Missing travellers: ' + stuck)
  assert.ok(jumps > 0)
})
