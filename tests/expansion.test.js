import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ARMORS,
  RUNES,
  SPELLS,
  STOCK,
  WEAPONS,
  createWorld,
  join,
  loadWorld,
  profileOf,
  resumeHero,
  saveWorld,
  spellFor,
  step,
  validAction,
} from '../src/core/sim.js'
import {
  CASTLES,
  DUNGEONS,
  INTERIORS,
  WAYPOINTS,
  entrance,
  throne,
  bossPoint,
  interiorAt,
} from '../src/world/places.js'
import { clearShot, walkable } from '../src/world/land.js'

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const roundTrip = (data) => JSON.parse(JSON.stringify(data))
const found = (events, type) => events.find((e) => e.type === type)

function game(profile, id = 'me') {
  const w = createWorld()
  const p = join(w, id, 'Vael', profile)
  const tick = (input = {}, dt = 0.05) => step(w, { [id]: input }, dt)
  const act = (action) => tick({ action })
  return { w, p, tick, act }
}

test('migrating an old campaign preserves the hero and every active original encounter', () => {
  const { w, p, tick } = game({
    level: 6,
    weapon: 2,
    weapons: [0, 2],
    armor: 1,
    armors: [0, 1],
    talents: [1, 2, 1],
  })
  w.seals[0] = true
  w.enemies = w.enemies.filter((e) => e.site !== 0 && !e.patrol)
  tick({ cast: 1, auto: true }, 0.6)
  tick({ cast: 0, auto: true })
  assert.ok(w.drops.length && w.bolts.length)
  const old = roundTrip(w)
  for (const key of ['entered', 'dungeons', 'clans', 'crowns', 'completed']) delete old[key]
  for (const key of ['runes', 'hues', 'combat', 'gold', 'clan']) delete old.players.me[key]
  for (const b of old.bolts) delete b.hue
  const loaded = loadWorld({ version: 1, world: old })
  const restored = loaded.players.me
  assert.deepEqual(loaded.seals, [true, false, false])
  assert.deepEqual(loaded.bolts, old.bolts)
  assert.deepEqual(loaded.drops, old.drops)
  assert.deepEqual(
    loaded.enemies.filter((e) => !e.patrol),
    old.enemies,
  )
  assert.ok(loaded.enemies.some((e) => e.patrol))
  assert.equal(new Set(loaded.enemies.map((e) => e.id)).size, loaded.enemies.length)
  assert.equal(restored.level, p.level)
  assert.deepEqual(restored.cd, p.cd)
  assert.deepEqual(restored.talents, p.talents)
  assert.deepEqual(restored.weapons, p.weapons)
  assert.equal(restored.hp, p.hp)
  assert.equal(restored.mp, p.mp)
  assert.equal(restored.clan, null)
  assert.ok(restored.runes.every((n) => n === 0))
  assert.deepEqual(loadWorld(roundTrip(saveWorld(loaded))), loaded)
  old.won = true
  assert.equal(loadWorld({ version: 1, world: old }).completed, true)
})

test('invalid actions and tuning values cannot alter state', () => {
  const { p, act } = game({ runes: [1, -1, 3, 0.2, '1'], hues: [5, 6, null, -1, {}], gold: -20 })
  assert.deepEqual(p.runes, [1, 0, 0, 0, 0])
  assert.deepEqual(p.hues, [5, 0, 0, 0, 0])
  assert.equal(p.gold, 0)
  const before = profileOf(p)
  for (const action of [
    'buy:-1',
    'buy:4',
    'enter:4',
    'travel:' + WAYPOINTS.length,
    'rune:0:3',
    'hue:4:6',
    'hue:5:0',
    'exit:0',
    'claim:0',
    'gold:99',
    'armor:8',
    3,
    null,
    {},
  ]) {
    assert.equal(validAction(action), false)
    act(action)
  }
  assert.deepEqual(profileOf(p), before)
})

test('damage runes, haste, Blink and hues are effective in combat and persist through profiles', () => {
  const { w, p, act, tick } = game()
  assert.equal(RUNES.length, 3)
  act('rune:0:1')
  act('hue:0:5')
  const s = spellFor(p, 0)
  assert.equal(s.cost, 0)
  assert.ok(s.multiplier > 1 && s.cd > SPELLS[0].cd)
  const cast = tick({ cast: 0, auto: true })
  assert.equal(found(cast, 'cast').hue, 5)
  assert.equal(w.bolts[0].hue, 5)
  assert.equal(w.bolts[0].power, p.power * s.multiplier)
  act('hue:0:1')
  assert.equal(w.bolts[0].hue, 5)
  const impact = tick({}, 0.3)
  assert.equal(found(impact, 'hit').value, Math.round(p.power * s.multiplier))
  act('rune:1:2')
  act('hue:1:4')
  const haste = spellFor(p, 1)
  assert.ok(haste.cd < SPELLS[1].cd && haste.multiplier < 1 && haste.cost > SPELLS[1].cost)
  tick({ cast: 1, auto: true }, 0.025)
  assert.equal(p.mp, p.maxMp - haste.cost)
  act('hue:1:0')
  const fire = found(tick({}, 0.65), 'fire')
  assert.equal(fire.hue, 4)
  act('rune:3:1')
  act('hue:3:2')
  const blink = found(tick({ cast: 3, ax: 0, az: 25 }), 'blink')
  assert.equal(blink.hue, 2)
  assert.ok(p.z > SPELLS[3].range)
  const profile = profileOf(p)
  const saved = loadWorld(roundTrip(saveWorld(w))).players.me
  const imported = game(profile).p
  for (const restored of [saved, imported]) {
    assert.deepEqual(restored.hues, p.hues)
    assert.deepEqual(restored.runes, p.runes)
    assert.notEqual(restored.hues, p.hues)
  }
})

test('waystones use physical entrances, forbid combat escapes and permit safe return', () => {
  const { w, p, act, tick } = game()
  const start = p.gold
  const kill = tick({ cast: 1, auto: true }, 0.6)
  assert.ok(p.gold > start && found(kill, 'gold'))
  assert.ok(p.combat > 0)
  assert.ok(found(act('travel:1'), 'notice'))
  assert.equal(p.x, 0)
  for (let i = 0; i < 6; i++) tick({}, 1)
  assert.ok(found(act('enter:0'), 'notice'))
  assert.equal(w.entered[0], false)
  for (const [i, point] of WAYPOINTS.entries()) {
    assert.equal(found(act('travel:' + i), 'travel').name, point.name)
    assert.equal(dist(p, point), 0)
    assert.ok(walkable(p.x, p.z))
  }
  const i = 3
  act('travel:' + WAYPOINTS.indexOf(INTERIORS[i]))
  act('enter:' + i)
  assert.equal(dist(p, entrance(i)), 0)
  assert.ok(found(act('travel:0'), 'notice'))
  assert.equal(interiorAt(p.x), i)
  act('exit')
  assert.equal(dist(p, INTERIORS[i]), 0)
  const count = w.enemies.length
  act('enter:' + i)
  assert.equal(w.enemies.length, count)
  tick({ z: -1 }, 1)
  assert.ok(found(act('exit'), 'notice'))
  assert.equal(interiorAt(p.x), i)
})

test('both village merchants enforce proximity, stock, gold, ownership and belt capacity', () => {
  const { p, act } = game({ gold: 500, potions: 4 })
  assert.ok(found(act('buy:0'), 'notice'))
  assert.equal(p.gold, 500)
  assert.notDeepEqual(STOCK[0], STOCK[1])
  act('travel:1')
  assert.ok(found(act('buy:0'), 'purchase'))
  assert.equal(p.gold, 500 - STOCK[0][0].price)
  assert.equal(p.potions, 5)
  assert.ok(found(act('buy:0'), 'notice'))
  const gold = p.gold
  act('buy:1')
  assert.equal(p.weapon, 1)
  assert.equal(p.gold, gold - STOCK[0][1].price)
  assert.ok(found(act('buy:1'), 'notice'))
  assert.equal(p.gold, gold - STOCK[0][1].price)
  act('travel:2')
  act('buy:3')
  assert.equal(p.weapon, 3)
  assert.equal(p.gold, gold - STOCK[0][1].price - STOCK[1][3].price)
  const poor = game({ gold: 0 })
  poor.act('travel:2')
  assert.ok(found(poor.act('buy:3'), 'notice'))
  assert.equal(poor.p.gold, 0)
  assert.equal(poor.p.weapon, 0)
})

test('patrol routes travel through the outer forests and remain outside the sanctuary', () => {
  const { p, w, tick } = game()
  const patrols = w.enemies.filter((e) => e.patrol)
  assert.ok(patrols.length >= 16)
  for (const e of patrols) {
    assert.ok(walkable(e.patrol.x, e.patrol.z) && walkable(e.home.x, e.home.z))
    assert.ok(Math.hypot(e.x, e.z) > 45)
  }
  const first = patrols[0]
  Object.assign(p, first.patrol)
  tick({}, 1)
  assert.ok(dist(first, first.home) > 0)
  assert.ok(walkable(first.x, first.z))
})

// Run a battle through the same stream of move/cast/action inputs used by the
// browser. Step sideways when a boss targets a ground fissure.
function conquer(g, index) {
  const { w, p, act, tick } = g
  const dungeon = index - CASTLES.length
  const goal = dungeon >= 0 ? bossPoint(dungeon) : throne(index)
  act('travel:' + (index + 3))
  act('enter:' + index)
  assert.equal(interiorAt(p.x), index)
  const log = []
  for (let i = 0; i < 1600; i++) {
    const foes = w.enemies.filter((e) => interiorAt(e.x) === index)
    if (dungeon >= 0 && w.dungeons[dungeon]) break
    if (dungeon < 0 && !foes.length && dist(p, goal) < 2) break
    const near = Math.min(...foes.filter((e) => clearShot(p, e)).map((e) => dist(p, e)))
    const move = near < 8 || dist(p, goal) < 1 ? 0 : 1 / dist(p, goal)
    const threat = foes.find(
      (e) =>
        e.kind === 'warden' &&
        e.windup > 0 &&
        e.radius > 0 &&
        Math.hypot(p.x - e.tx, p.z - e.tz) < e.radius + 0.3,
    )
    const cast = [2, 4, 1, 0].find((i) => {
      const spell = spellFor(p, i)
      return !p.cd[i] && p.mp >= spell.cost && p.level >= spell.level && near < spell.range
    })
    log.push(
      ...tick({
        x: threat ? (threat.tx >= goal.x ? -1 : 1) : (goal.x - p.x) * move,
        z: threat ? 0 : (goal.z - p.z) * move,
        cast: cast ?? -1,
        auto: true,
        action: p.hp < p.maxHp * 0.5 ? 'potion' : '',
      }),
    )
    assert.ok(walkable(p.x, p.z))
    assert.ok(p.hp > 0, 'Mage fell at ' + INTERIORS[index].name)
  }
  return log
}

for (const [i, castle] of CASTLES.entries()) {
  test(castle.name + ' requires defeating sentries and reaching the throne before claiming', () => {
    const g = game()
    const { w, p, act } = g
    act('travel:' + (i + 3))
    act('enter:' + i)
    assert.ok(found(act('claim'), 'notice'))
    const start = entrance(i)
    Object.assign(p, throne(i))
    assert.ok(found(act('claim'), 'notice'))
    assert.equal(w.crowns[i], null)
    Object.assign(p, start)
    act('exit')
    conquer(g, i)
    assert.equal(found(act('claim'), 'claim').castle, i)
    assert.equal(w.crowns[i].name, p.name)
    assert.ok(found(act('claim'), 'notice'))
    assert.deepEqual(loadWorld(roundTrip(saveWorld(w))).crowns, w.crowns)
  })
}

test('party claims require a clan and resume in the correct castle with the clan banner', () => {
  const g = game({}, 'hero')
  const { w, p, act } = g
  conquer(g, 0)
  assert.ok(found(act('claim'), 'notice'))
  assert.equal(w.crowns[0], null)
  w.clans.rime = { id: 'rime', name: 'Rime', color: '#caefef', members: [p.id] }
  p.clan = 'rime'
  act('claim')
  assert.equal(w.crowns[0].clan, 'rime')
  assert.equal(w.crowns[0].color, w.clans.rime.color)
  const checkpoint = saveWorld({ ...w, players: {}, bolts: [], drops: [] })
  const restored = loadWorld(roundTrip(checkpoint), { party: true })
  assert.deepEqual(restored.clans, w.clans)
  assert.deepEqual(restored.crowns, w.crowns)
  assert.equal(loadWorld(checkpoint), null)
  const player = resumeHero(restored, p.id, roundTrip(p))
  assert.equal(player.clan, null)
  assert.equal(player.gold, p.gold)
  assert.equal(dist(player, p), 0)
  assert.equal(interiorAt(player.x), 0)
  assert.equal(resumeHero(restored, 'bad', {}), null)
})

for (const [d, dungeon] of DUNGEONS.entries()) {
  test(dungeon.name + ' rewards both legendary pieces without ending the main campaign', () => {
    const g = game({ level: 7, weapon: 3, armor: 2, weapons: [0, 3], armors: [0, 2] })
    const { w, p, act } = g
    const away = join(w, 'away', 'Rook')
    const events = conquer(g, d + CASTLES.length)
    assert.ok(found(events, 'summon'))
    assert.equal(found(events, 'dungeon').name, dungeon.name)
    assert.equal(w.dungeons[d], true)
    assert.equal(w.won, false)
    assert.equal(w.completed, false)
    assert.deepEqual(w.seals, [false, false, false])
    assert.equal(p.weapon, 4 + d)
    assert.equal(p.armor, 4 + d)
    assert.equal(away.armor, 0)
    assert.equal(away.weapon, 0)
    assert.ok(events.some((e) => e.type === 'loot' && e.name === WEAPONS[4 + d].name))
    assert.ok(events.some((e) => e.type === 'loot' && e.name === ARMORS[4 + d].name))
    act('weapon:0')
    act('armor:0')
    act('weapon:' + (4 + d))
    act('armor:' + (4 + d))
    const loaded = game(profileOf(p))
    assert.equal(loaded.p.weapon, 4 + d)
    assert.equal(loaded.p.armor, 4 + d)
    assert.equal(loaded.p.gold, p.gold)
  })
}

test('continuing after the Warden preserves the open world and a new journey repopulates it', () => {
  const { w, p, act, tick } = game()
  w.won = true
  w.completed = true
  w.entered[2] = true
  w.dungeons[0] = true
  w.seals = [true, true, true]
  const before = p.gold
  act('continue')
  assert.equal(w.won, false)
  assert.equal(w.completed, true)
  assert.ok(found(tick({ cast: 0, auto: true }), 'cast'))
  assert.ok(w.dungeons[0])
  act('restart')
  assert.equal(w.completed, false)
  assert.deepEqual(w.entered, [false, false, false, false])
  assert.deepEqual(w.dungeons, [false, false])
  assert.equal(w.cycle, 1)
  assert.equal(p.gold, before)
})
