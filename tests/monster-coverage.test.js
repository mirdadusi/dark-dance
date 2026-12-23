import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step, advanceTime, saveWorld, loadWorld, BESTIARY } from '../src/core/sim.js'
import { fieldHealth } from '../src/core/almanac.js'
import { MAX_LEVEL, milestones } from '../src/core/ascent.js'
import { CAVES } from '../src/world/caverns.js'
import { CASTLES, DUNGEONS, INTERIORS } from '../src/world/places.js'
import { vaults } from '../src/expeditions/vaults/vaults.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { ASCENSION_LEVEL, rifts } from '../src/expeditions/rifts/rifts.js'
import { expeditions, regionKeys } from '../src/expeditions/regions.js'
import { ports } from '../src/expeditions/eirn/eirn-plan.js'
import { stops } from '../src/expeditions/orsava/orsava-plan.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { reeds } from '../src/expeditions/selka/selka-plan.js'
import { bells } from '../src/expeditions/dhoram/dhoram-plan.js'
import { dials } from '../src/expeditions/lethra/lethra-plan.js'
import { lines } from '../src/expeditions/avara/avara-plan.js'
import { roots } from '../src/expeditions/mireth/mireth-plan.js'
import { stations } from '../src/expeditions/othrys/othrys-plan.js'

const routes = {
  eirn: ['sail', 'coast', ports, [8]],
  orsava: ['barge', 'sun', stops, [4, 8, 9, 11]],
  norrveil: ['ice', 'north', beacons, [4, 9, 10, 15]],
  selka: ['river', 'reed', reeds],
  dhoram: ['cage', 'bell', bells],
  lethra: ['skiff', 'dial', dials],
  avara: ['kite', 'line', lines],
  mireth: ['rush', 'root', roots],
  othrys: ['rail', 'cog', stations],
}

function place(p, point) {
  Object.assign(p, { x: point.x, z: point.z, safe: 0, combat: 0, hp: p.maxHp })
}

// Use the real entry points and stat assembly. Stage the journey, quest
// gates and world clock instead of requiring a completion of every quest.
function open(cycle, online, level = MAX_LEVEL) {
  const w = createWorld()
  w.publicRealm = online
  const p = join(w, 'me', 'Mara', { level, riftMarks: 4, depths: 63 })
  function act(point, action) {
    place(p, point)
    return step(w, { me: { action } })
  }
  if (cycle) {
    w.cycle = cycle - 1
    w.won = true
    act(p, 'restart')
    assert.equal(w.cycle, cycle)
  }
  return { w, p, act }
}

function collect(cycle, online, record) {
  const { w, p, act } = open(cycle, online)
  const take = (group, bosses = 0) => {
    const rows = w.enemies
    assert.ok(rows.length, group)
    assert.equal(rows.filter((e) => e.kind === 'warden').length, bosses, group)
    for (const e of rows) record(group, e, w)
    w.enemies = []
  }
  for (const e of w.enemies) record(e.site >= 0 ? 'Seals' : 'Field', e, w)
  w.seals = [true, true, false]
  const last = w.enemies.find((e) => e.site === 2)
  last.hp = 1
  w.enemies = [last]
  place(p, { x: last.x, z: last.z + 1 })
  step(w, { me: { cast: 4, auto: true } })
  take('Spire', 1)
  for (const [i, room] of INTERIORS.entries()) {
    act(room, 'enter:' + i)
    take(i < CASTLES.length ? 'Castles' : 'Dungeons', i < CASTLES.length ? 0 : 3)
  }
  for (const [i, cave] of CAVES.entries()) {
    act(cave, 'grotto:' + i)
    take('Caves', 1)
  }
  for (const v of vaults) {
    p.vows[v.i] = 4
    act(v.places[4], 'vow:4')
    take('Vaults', 1)
  }
  for (const f of floors) {
    act(DUNGEONS[Number(f.fire)], 'abyss:' + f.i)
    take('Abyss')
    w.abyss[f.i].mask = 3
    act(f.points[2], 'bind:2')
    take('Abyss', 1)
  }
  for (const key of regionKeys) {
    const [ship, verb, points, actions = [3, 5, 10, 12]] = routes[key]
    const dock = expeditions.find(r => r.key === key)
    act(dock, ship + ':0')
    take(key)
    Object.assign(p, { [key + 'Quest']: 5, sunQuest: 4, northQuest: 4, eirnQuest: 4 })
    w.orsava.mirrors = [2, 2]
    w.norrveil.organ = 3
    w.norrveil.lantern.stand = 2
    for (const [j, i] of actions.entries()) {
      act(points[i], verb + ':' + i)
      take(key, key === 'eirn' || j % 2 ? 1 : 0)
    }
  }
  // Noon caravan, both alternating town raids and all three world hunts.
  const scheduled = open(cycle, online).w
  const seen = new Set(scheduled.enemies.map((e) => e.id))
  for (const hour of [8, 12, 16, 21, 24, 45]) {
    advanceTime(scheduled, (hour - 6.75) * 30 - scheduled.time)
    for (const e of scheduled.enemies) {
      if (seen.has(e.id)) continue
      seen.add(e.id)
      if (e.hunt != null || e.raid) record(e.raid ? 'Raids' : 'Hunts', e, scheduled)
    }
  }
}

function waves(cycle, online, site, level, record) {
  const { w, act } = open(cycle, online, level || MAX_LEVEL)
  w.enemies = []
  act(rifts[site], 'rift:' + site + (level ? ':ascend' : ''))
  for (let wave = 1; wave <= 3; wave++) {
    w.time = w.rifts[site].until
    step(w, {})
    const foes = w.enemies.filter((e) => e.rift === site)
    assert.ok(foes.length)
    for (const e of foes) record(level ? 'Ascended' : 'Rifts', e, w)
    if (wave === 3) break
    w.enemies = []
    step(w, {})
  }
}

// A large isolated target measures the real hit pipeline, including
// Dawnspike's direct shard. No spell multipliers are copied into this test.
function hit(level, gear) {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { level, version: 2, ...gear })
  const e = w.enemies[0]
  Object.assign(e, { x: 0, z: -11, hp: 100000, maxHp: 100000 })
  w.enemies = [e]
  place(p, { x: 0, z: -5 })
  step(w, { me: { cast: level === 1 ? 1 : 4, auto: true } })
  step(w, {}, 0.4)
  assert.ok(e.hp < e.maxHp)
  return e.maxHp - e.hp
}

function loadout(level) {
  // Stress the pack curve with a forged legendary even at level 7. A
  // profile is a damage fixture, not a claim about when a drop is earned.
  const weapon = level < 2 ? 0 : level < 4 ? 1 : level < 7 ? 2 : 7
  return {
    weapons: [weapon],
    talents: [level],
    runes: [1, 1, 0, 0, 1],
    mastery: milestones.map((m) => 1 + m.options.findIndex((o) => o.stat === 'power')),
    school: 'fire',
    branches: [[1, 2]],
    ...(level < 7 ? {} : { training: [5], forged: { weapon: Array(8).fill(5) } }),
  }
}

const openings = new Map()
function measure(stats, group, e) {
  const level = e.level
  if (!openings.has(level)) openings.set(level, [hit(level, {}), hit(level, loadout(level))])
  const [base, burst] = openings.get(level)
  const stat = stats[group] ??= { count: 0, base: 0, burst: 0, lo: MAX_LEVEL, hi: 0 }
  stat.count++
  if (e.maxHp <= base) stat.base++
  if (e.maxHp <= burst) stat.burst++
  stat.lo = Math.min(level, stat.lo)
  stat.hi = Math.max(level, stat.hi)
  return [base, burst]
}

function journey(cycle, online, record) {
  collect(cycle, online, record)
  for (const i of rifts.keys()) waves(cycle, online, i, 0, record)
}

test('Solo and public realms start with the same enemies and health budgets', () => {
  function roster(online) {
    const rows = []
    journey(0, online, (group, e) => rows.push([group, e.kind, e.name, e.level, e.maxHp]))
    return rows
  }
  assert.deepEqual(roster(true), roster(false))
})

test('Monster audit samples live spawns and on-level spell damage from level 1 through 100', () => {
  const stats = {}
  const levels = new Set()
  const kinds = new Set()
  const bosses = new Set()
  const failures = []
  function record(group, e) {
    assert.ok(Number.isSafeInteger(e.maxHp) && e.hp === e.maxHp && e.hp > 0, group + ' ' + e.name)
    if (e.level > MAX_LEVEL) return
    levels.add(e.level)
    kinds.add(e.kind)
    const boss = e.kind === 'warden'
    if (boss) bosses.add(e.name)
    const [base, burst] = measure(stats, boss ? 'Boss' : group, e)
    if ((boss || e.level > 2) && e.maxHp <= Math.max(base, burst)) {
      failures.push([group, e.name, e.level, e.maxHp, base, burst])
    }
  }
  // Journeys raise all spawns by four. Public realms have no restart.
  for (let cycle = 0; 1 + 4 * cycle <= MAX_LEVEL; ++cycle) journey(cycle, false, record)
  for (let level = ASCENSION_LEVEL; level <= MAX_LEVEL; ++level) waves(0, true, 2, level, record)
  console.log(stats, bosses.size, 'named bosses')
  assert.deepEqual(failures.slice(0, 10), [], failures.length + ' non-starter one-shot risks')
  assert.equal(levels.size, MAX_LEVEL)
  assert.deepEqual(kinds, new Set(Object.keys(BESTIARY)))
  assert.deepEqual(new Set(Object.keys(routes)), new Set(regionKeys))
  for (const key of regionKeys) assert.ok(stats[key]?.count > 0, key)
  assert.equal(stats.Ascended.count, 8 * (MAX_LEVEL - ASCENSION_LEVEL + 1))
  assert.equal(stats.Field.burst, 9, 'the starter camps remain accessible')
})

test('Only living rift participants recover between later waves', () => {
  for (const [site, expected] of [[0, false], [1, true], [2, true]]) {
    const { w, p, act } = open(0, true, 14)
    const visitor = join(w, 'visitor', 'Dara', { level: 14 })
    place(visitor, rifts[site])
    act(rifts[site], 'rift:' + site)
    w.time = w.rifts[site].until
    step(w, {})
    step(w, { me: { cast: 4, auto: true } })
    assert.equal(p.riftRun, w.rifts[site].run)
    for (const mage of [p, visitor]) Object.assign(mage, { hp: 15, mp: 6, hurt: 2 })
    w.enemies = []
    step(w, {})
    assert.equal(w.rifts[site].wave, 2)
    assert.equal(p.hp === p.maxHp, expected)
    assert.equal(p.mp === p.maxMp, expected)
    assert.equal(visitor.hp, 15)
    assert.ok(visitor.mp < visitor.maxMp)
  }
})

// Cross the summoning threshold with a single-target projectile so the
// spell itself cannot also wound either newcomer. Isolate the boss from
// initial sentries while retaining its location, subtype and journey.
function summon(source, target) {
  const w = structuredClone(source)
  const p = w.players.me
  const boss = w.enemies.find((e) => e.id === target.id)
  boss.hp = Math.ceil(boss.maxHp * 0.55) + 1
  w.enemies = [boss]
  place(p, { x: boss.x, z: boss.z + 4 })
  step(w, { me: { cast: 0, auto: true } })
  step(w, {}, 0.4)
  const adds = w.enemies.filter((e) => e.reinforcement)
  assert.equal(adds.length, 2, boss.name)
  assert.ok(adds.every((e) => e.hp === e.maxHp && e.hp > 0))
  return { w, adds }
}

function checkSummonSave({ w, adds }) {
  // Leave one untouched and wound its partner. Verify the pair is stable
  // on current and pre-flag saves, including public realm checkpoints.
  adds[0].hp = Math.floor(adds[0].maxHp / 2)
  const health = (world) => world.enemies.filter((e) => e.reinforcement)
    .map((e) => [e.id, e.kind, e.level, e.hp, e.maxHp])
  const party = w.publicRealm
  if (party) delete w.players.me
  for (const legacy of [false, true]) {
    const saved = saveWorld(w)
    if (legacy) for (const e of saved.world.enemies) delete e.reinforcement
    const once = loadWorld(saved, { party })
    assert.deepEqual(health(once), health(w))
    const twice = loadWorld(saveWorld(once), { party })
    assert.deepEqual(health(twice), health(w))
  }
}

test('All boss reinforcements stay lighter than packs and retain their wounds through level 100', () => {
  const stats = {}
  function run(cycle, online) {
    const roster = []
    journey(cycle, online, (group, boss, source) => {
      if (boss.kind !== 'warden' || boss.wing != null || boss.summoned) return
      const encounter = summon(source, boss)
      for (const e of encounter.adds) {
        if (e.level > MAX_LEVEL) continue
        roster.push([group, boss.name, e.kind, e.level, e.maxHp])
        const pack = fieldHealth({ ...e, reinforcement: false })
        assert.ok(e.maxHp < pack.maxHp, boss.name)
        if (online) continue
        const [base, burst] = measure(stats, group, e)
        assert.equal(e.maxHp <= base, e.level === 5 && e.kind !== 'knight', boss.name)
        assert.ok(e.maxHp <= burst, boss.name)
      }
      checkSummonSave(encounter)
    })
    return roster
  }
  assert.deepEqual(run(0, true), run(0, false))
  for (let cycle = 1; 1 + 4 * cycle <= MAX_LEVEL; ++cycle) run(cycle, false)
  console.log('Reinforcements', stats)
  assert.equal(stats.Vaults.hi, MAX_LEVEL)
  const counts = Object.fromEntries(Object.entries(stats).map(([group, row]) => [group, row.count]))
  assert.deepEqual(counts, { Spire: 48, Dungeons: 96, Caves: 92, Vaults: 140, Hunts: 144 })
})
