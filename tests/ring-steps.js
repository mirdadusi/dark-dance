import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { characterList } from '../src/server/characters.js'
import { sweepContact } from '../src/core/leap.js'
import { firstSteps } from '../src/client/first-steps.js'
import { shadowSize } from '../src/render/frame-budget.js'
import { renderScale } from '../src/client/mobile-runtime.js'
import { finishNow } from '../src/render/slices.js'
import { terrainCache } from '../src/render/terrain-cache.js'

function duel(c, ring) {
  const w = (c.w = createWorld())
  w.enemies = []
  const a = (c.a = join(w, 'a', 'Alar'))
  c.gold = a.gold
  const b = (c.b = join(w, 'b', 'Bran'))
  if (ring) for (const id of ['a', 'b']) step(w, { [id]: { action: 'duel:enter' } })
  step(w, { a: { action: 'duel:ask:b' } })
  assert.equal(b.duel.phase, 'received')
  assert.equal(b.duel.mode, ring ? 'ring' : 'field')
}
function finishDuel({ w, a, b }) {
  step(w, { b: { action: 'duel:accept:' + b.duel.id } })
  assert.equal(a.duel.phase, 'fight')
  let hits = 0
  for (let i = 0; i < 200 && a.duel; i++) {
    for (const event of step(w, { a: { cast: 0, auto: true } }, 0.1))
      if (event.type === 'hit') hits += event.value
  }
  assert.equal(hits, b.maxHp)
  assert.equal(a.duel, undefined)
}
export const ringSteps = {
  'a plot with a partially prepared arch'(c) {
    c.log = []
    c.job = (function* () {
      c.log.push('cut')
      yield
      c.log.push('assemble')
      return 'arch'
    })()
    c.job.next()
  },
  'the player arrives before the idle task finishes'(c) {
    c.result = finishNow(c.job)
  },
  'one complete arch is published with no duplicate steps'(c) {
    assert.equal(c.result, 'arch')
    assert.deepEqual(c.log, ['cut', 'assemble'])
  },
  'a partially built patch at the origin'(c) {
    c.tiles = new Set()
    c.patch = terrainCache(
      function* (x, z) {
        yield
        const t = { x, z }
        c.tiles.add(t)
        return t
      },
      (t) => c.tiles.delete(t),
    )
    c.job = c.patch.prepare(0, 0)
    c.job.next()
  },
  'the mage moves eight terrain cells east'(c) {
    c.patch(211, 199)
  },
  'the old job stops and only the new region remains'(c) {
    assert.equal(c.job.next().done, true)
    assert.ok(c.tiles.size > 0)
    assert.ok([...c.tiles].every((t) => t.x > 5 && t.z > 5))
  },
  'a phone with the High preset'(c) {
    c.ratio = renderScale(1.25, 390, 844, 3, true)
  },
  'the player disables shadows'(c) {
    c.shadows = shadowSize(1.25, true, 0)
  },
  'the scene keeps High resolution and no shadow map'(c) {
    assert.equal(c.ratio, 1.25)
    assert.equal(c.shadows, 0)
  },
  'a 2732 by 2048 tablet display'(c) {
    c.width = 1366
    c.height = 1024
  },
  'the player requests 125 percent of Ultra'(c) {
    c.ratio = renderScale(2, c.width, c.height, 2, true, 125)
  },
  'the scene stays within three million pixels'(c) {
    assert.ok(Math.floor(c.ratio * c.width) * Math.floor(c.ratio * c.height) <= 3000000)
    assert.ok(c.ratio > 1)
  },
  'a legacy public mage without slots'(c) {
    c.entry = { hero: { name: 'First', level: 12 } }
  },
  'the owner opens the character list'(c) {
    c.list = characterList(c.entry)
  },
  'slot zero keeps the original sign-in and three spaces remain'(c) {
    assert.equal(c.list.active, 0)
    assert.equal(c.list.accountName, 'First')
    assert.equal(c.list.limit - c.list.characters.length, 3)
  },
  'a second mage holding a private inventory'(c) {
    c.entry = {
      hero: { name: 'Second', level: 2, gold: 80, weapons: [2] },
      profile: { verifier: 'secret' },
      slot: 1,
      bench: [{ hero: { name: 'First', level: 5 }, slot: 0 }],
    }
  },
  'both names are visible without exposing gear or credentials'(c) {
    assert.equal(c.list.accountName, 'First')
    assert.deepEqual(
      c.list.characters.map((p) => p.name),
      ['First', 'Second'],
    )
    assert.doesNotMatch(JSON.stringify(c.list), /verifier|gold|weapons|secret/)
  },
  'a first visit to Sanctuary'(c) {
    const store = new Map()
    c.p = { x: 0, z: 0, level: 1 }
    c.guide = firstSteps(
      (key) => store.get(key),
      (k, v) => store.set(k, v),
      () => {},
    )
    c.guide.start('solo', c.p)
    assert.ok(c.guide.goal(c.p))
  },
  'the player declines then returns to the guide'(c) {
    c.guide.skip()
    c.guide.start('solo', c.p)
  },
  'the offer stays hidden until the player restarts it'(c) {
    assert.equal(c.guide.goal(c.p), undefined)
    c.guide.begin(c.p)
    assert.match(c.guide.goal(c.p)[0], /1\/4/)
  },
  'a low arrow travelling through a mage'(c) {
    c.a = { x: 1, z: 0, hp: 3, leap: 0 }
    c.shot = { x: 0, z: 0, life: 0.8, kind: 'arrow' }
  },
  'the same arrow crosses at takeoff and at the apex'(c) {
    c.hits = [0, 0.36].map((time) => sweepContact([c.a], c.shot, 2, 0, 0.62, time, 0.04)?.actor)
  },
  'only the early crossing hits'(c) {
    assert.deepEqual(c.hits, [c.a, undefined])
  },
  'two mages training in the ring'(c) {
    duel(c, true)
  },
  'the second accepts and the first lands the last blow'(c) {
    finishDuel(c)
  },
  'both return to their original health with no mark or reward'(c) {
    assert.equal(c.a.hp, c.a.maxHp)
    assert.equal(c.b.hp, c.b.maxHp)
    assert.equal(c.a.gold, c.gold)
    assert.ok(!c.a.markUntil && !c.b.markUntil)
  },
  'two mages challenging each other outside the ring'(c) {
    duel(c, false)
  },
  'only the winner receives a two-minute mark'(c) {
    assert.ok(c.a.markUntil - c.w.time > 119.9 && c.a.markUntil - c.w.time <= 120)
    assert.ok(!c.b.markUntil)
  },
}
