import { EIRN, ports } from '../src/expeditions/eirn/eirn-plan.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'

function town(count = 2) {
  const world = createWorld()
  world.publicRealm = true
  const room = { world, byId: new Map() }
  for (let i = 0; i < count; i++) {
    const id = 'p' + i
    join(world, id, 'Guest' + i)
    room.byId.set(id, { profile: { friends: [] } })
  }
  return room
}
const next = (send, peer, before) => readState(before, JSON.parse(send(peer)), peer.id)

// Independent oracle. Sort the whole population in cell visitation order,
// truncate at a complete ring, then use a stable full sort for the score.
function referenceCrowd(world, viewer, previous) {
  const cx = Math.floor(viewer.x / 6), cz = Math.floor(viewer.z / 6)
  const candidates = Object.values(world.players).map(p => {
    const x = Math.floor(p.x / 6) - cx, z = Math.floor(p.z / 6) - cz
    const d = (p.x - (6 * cx + 3)) ** 2 + (p.z - (6 * cz + 3)) ** 2
    return { id: p.id, x, z, ring: Math.max(Math.abs(x), Math.abs(z)), d }
  }).filter(p => p.d <= 48 ** 2)
  candidates.sort((a, b) => a.ring - b.ring || a.x - b.x || a.z - b.z)
  const cutoff = candidates[11]?.ring ?? 8
  const score = p => p.d - (previous.includes(p.id) ? 9 : 0)
  return candidates.filter(p => p.ring <= cutoff).sort((a, b) => score(a) - score(b))
    .slice(0, 12).map(p => p.id)
}

test('crowded cells match a full stable sort for changing densities, ties and negative coordinates', () => {
  const room = town(200)
  const viewers = ['p0', 'p1', 'p2'].map((id, i) => ({ id, packed: i === 1, previous: [] }))
  const players = Object.values(room.world.players)
  for (let frame = 0; frame < 24; frame++) {
    const span = [3, 5, 9, 15, 23, 49, 91, 137][Math.floor(frame / 3)]
    for (const [i, p] of players.entries()) {
      p.x = (i * 43 + frame * 3) % span - Math.floor(span / 2)
      p.z = (i * i * 7 + frame) % span - Math.floor(span / 2)
    }
    for (let i = 0; i < viewers.length; i++) Object.assign(players[i], { x: i * 6 - 7, z: -6 })
    const send = realmBroadcast(room, [])
    for (const peer of viewers) {
      const expected = referenceCrowd(room.world, room.world.players[peer.id], peer.previous)
      const legacy = JSON.parse(send(peer, true))
      assert.deepEqual(Object.keys(legacy.world.players), [...new Set([...expected, peer.id])])
      peer.view = next(send, peer, peer.view)
      assert.deepEqual([...peer.rows.base].filter(id => id in room.world.players), expected)
      assert.deepEqual(new Set(Object.keys(peer.view.players)), new Set([...expected, peer.id]))
      peer.previous = expected
    }
  }
})

test('finish a ring, exclude later rings and apply the visibility bonus only inside 48 metres', () => {
  const room = town(65)
  const peer = { id: 'p0' }
  const place = (i, x, z) => Object.assign(room.world.players['p' + i], { x, z })
  for (let i = 0; i < 65; i++) place(i, i < 11 ? 3 : 200, 3)
  place(11, -5, -5)
  place(12, -5, -4)
  place(13, 10, 10) // Last cell of ring one beats the first two.
  place(14, 12, 3) // Closer, but ring two is outside the completed search.
  const first = next(realmBroadcast(room, []), peer)
  assert.deepEqual(Object.keys(first.players), [...Array.from({ length: 11 }, (_, i) => 'p' + i), 'p13'])
  for (let i = 1; i < 13; i++) place(i, 200, 3)
  place(13, 51.01, 3)
  place(14, -45, 3)
  place(15, 51, 3)
  const second = next(realmBroadcast(room, []), peer, first)
  assert.deepEqual(Object.keys(second.players), ['p0', 'p14', 'p15'])
})

test('the twelve shared rows leave room for the owner, nearby friends and priority opponents', () => {
  const room = town(80)
  const { players } = room.world
  for (const p of Object.values(players)) Object.assign(p, { x: 3, z: 3 })
  const peer = { id: 'p79', packed: true }
  room.byId.get(peer.id).profile.friends.push('p77', 'p76')
  players.p76.x = 52
  players.p77.x = 51
  players.p79.duel = { peer: 'p78' }
  room.world.war = { roster: [peer.id, 'p75'] }
  const send = realmBroadcast(room, [])
  const state = next(send, peer)
  const ids = Array.from({ length: 12 }, (_, i) => 'p' + i)
  assert.deepEqual(new Set(Object.keys(state.players)), new Set([...ids, 'p79', 'p77', 'p78', 'p75']))
  assert.equal(state.players.p78.gold, undefined)
  assert.deepEqual(Object.keys(next(send, { id: 'p0' }).players), ids)
})

test('local frames keep private records separate and advance motion without modifying the previous frame', () => {
  const room = town(),
    w = room.world
  const a = { id: 'p0' },
    b = { id: 'p1' }
  w.players.p1.gold = 724
  w.players.p0.weapons.push(2)
  w.drops.push({ owner: 'p0', name: 'gem' })
  const start = realmBroadcast(room, [{ type: 'gold', id: 'p1', value: 724 }])
  const first = next(start, a)
  const other = next(start, b)
  assert.equal(first.players.p1.gold, undefined)
  assert.equal(first.drops.length, 1)
  assert.equal(other.drops.length, 0)
  assert.equal(other.players.p0.weapons, undefined)
  assert.equal(other.players.p1.gold, 724)
  const priorX = first.players.p1.x
  const events = step(w, { p1: { x: 1, auto: true, cast: 0 } }, 0.05)
  const message = JSON.parse(realmBroadcast(room, events)(a))
  assert.equal(message.hero.weapons, undefined)
  const moved = readState(first, message, a.id)
  assert.equal(first.players.p1.x, priorX)
  assert.ok(moved.players.p1.x > priorX)
  assert.equal(moved.bolts[0].owner, 'p1')
  assert.deepEqual(moved.players.p0.weapons, [0, 2])
  w.players.p0.gold++
  w.bolts = []
  w.broken = { 7: 94 }
  const final = next(realmBroadcast(room, []), a, moved)
  assert.equal(final.players.p0.gold, 26)
  assert.deepEqual(final.bolts, [])
  assert.deepEqual(final.broken, { 7: 94 })
})

test('crowds preserve friends, private events and clan counts, remove distant mages and resync after a dropped frame', () => {
  const room = town(109),
    w = room.world,
    peer = { id: 'p0' }
  assert.equal(new Set(Object.values(w.players).map((p) => p.x + ',' + p.z)).size, 109)
  const friend = w.players.p108,
    rival = w.players.p107
  room.byId.get(peer.id).profile.friends.push(friend.id)
  friend.x = 3
  rival.x = 127
  rival.clan = 'wolves'
  const m = JSON.parse(
    realmBroadcast(room, [
      { type: 'gold', id: 'p107', value: 411 },
      { type: 'gold', id: 'p0', value: 17 },
    ])(peer),
  )
  assert.deepEqual(
    m.events.map((e) => e.value),
    [17],
  )
  const first = readState(null, m, peer.id)
  assert.equal(first.online, 109)
  assert.ok(Object.keys(first.players).length <= 26)
  assert.equal(first.players[friend.id].name, friend.name)
  assert.equal(first.players[rival.id], undefined)
  assert.equal(first.clanRoster[rival.id].clan, 'wolves')
  assert.equal(first.clanRoster[rival.id].gold, undefined)
  friend.x = 120
  const later = next(realmBroadcast(room, []), peer, first)
  assert.equal(later.players[friend.id], undefined)
  w.players.p0.x = 121
  w.players.p0.gold = 567
  realmBroadcast(room, [])
  peer.rows = null
  const back = next(realmBroadcast(room, []), peer, later)
  assert.equal(back.players.p0.gold, 567)
  assert.equal(back.players[friend.id].x, 120)
  assert.equal(back.players[rival.id].clan, 'wolves')
  assert.equal(back.players.p1, undefined)
})

test('only visible enemies are projected, once across cells and formats, with private AI fields removed', () => {
  const room = town(65)
  const w = room.world
  for (let i = 0; i < 3; i++) Object.assign(w.players['p' + i], { x: 3 + i * 6, z: 3 })
  const visits = []
  const enemy = (id, x, fields = {}) => ({
    ...w.enemies[0], id, kind: 'knight', site: -1, x, z: 3,
    home: 'private-home', patrol: 'private-patrol', post: 'private-post', cd: 'private-cd',
    attacks: 'private-attacks', ...fields,
    get name() { visits.push(id); return 'Observed ' + id },
  })
  const trail = [{ x: 5, z: 4 }]
  w.enemies = [
    enemy('remote', -140, { hunt: 2, raid: 'moon' }),
    enemy('seal', 120, { site: 1 }),
    enemy('mirror', 6, { mirrorTrace: { target: 'private-target', trail } }),
    enemy('warden', -120, { kind: 'warden' }),
  ]
  const send = realmBroadcast(room, [])
  assert.deepEqual(visits, [])
  for (const [i, packed] of [true, false, false].entries()) {
    const peer = { id: 'p' + i, packed }
    const packet = send(peer, i === 2)
    assert.ok(!packet.includes('private-'))
    const view = readState(null, JSON.parse(packet), peer.id)
    assert.deepEqual(view.worldNews, { hunts: [2], raiders: 1 })
    assert.deepEqual(view.enemies.map(e => e.id), ['seal', 'mirror', 'warden'])
    assert.deepEqual(view.enemies[1].mirrorTrace, { trail })
  }
  assert.deepEqual(visits, ['seal', 'mirror', 'warden'])
  assert.equal(room.spatialRows.has('remote'), false)
  assert.ok(!room.spatialRows.get('mirror').shape.includes('private-'))
})

test('a returning viewer gets a full enemy when another viewer kept its motion baseline', () => {
  const room = town(65)
  const w = room.world
  Object.assign(w.players.p0, { x: 3, z: 3 })
  Object.assign(w.players.p1, { x: 9, z: 3 })
  const foe = { ...w.enemies[0], id: 'patrol', name: 'Guard', kind: 'knight', site: -1, x: 51, z: 3, yaw: 0, hurt: 0 }
  w.enemies = [foe]
  const a = { id: 'p0', packed: true }, b = { id: 'p1' }
  function move(x) {
    foe.x = x
    const send = realmBroadcast(room, [])
    for (const peer of [b, a]) {
      const message = JSON.parse(send(peer))
      peer.view = readState(peer.view, message, peer.id)
      peer.patch = message.patch
    }
  }
  move(51) // Exactly 48 metres from the first cell centre.
  for (const peer of [a, b]) assert.equal(peer.patch.enemies[0].name, 'Guard')
  move(51.01)
  assert.deepEqual(a.patch.gone, ['patrol'])
  assert.equal(a.view.enemies.length, 0)
  assert.ok(Array.isArray(b.patch.enemies[0]))
  move(50)
  assert.equal(a.patch.enemies[0].name, 'Guard')
  assert.ok(Array.isArray(b.patch.enemies[0]))
  assert.deepEqual(a.view.enemies, b.view.enemies)
  move(120)
  assert.equal(room.spatialRows.has(foe.id), false)
  for (const peer of [a, b]) assert.equal(peer.view.enemies.length, 0)
  foe.name = 'Returning guard'
  move(49)
  for (const peer of [a, b]) assert.equal(peer.patch.enemies[0].name, 'Returning guard')
})

test('a distant expedition boss keeps its regional visibility and veil on small and crowded hosts', () => {
  for (const count of [2, 65]) {
    const room = town(count)
    const w = room.world
    Object.assign(w.players.p0, { x: EIRN, z: -35 })
    Object.assign(w.players.p1, { x: 3, z: 3 })
    const boss = { ...w.enemies[0], id: 'queen', x: EIRN, z: 35, kind: 'warden', vessa: true, unveiled: 42 }
    w.enemies = [boss]
    for (const unveiled of [42, 0]) {
      boss.unveiled = unveiled
      const send = realmBroadcast(room, [])
      assert.deepEqual(next(send, { id: 'p1' }).enemies, [])
      const shore = JSON.parse(send({ id: 'p0' }, true)).world
      assert.equal(shore.enemies[0].unveiled, Number(unveiled > 0))
      assert.equal(boss.unveiled, unveiled)
    }
  }
})

test('an active dungeon map keeps the status of both remote seal guards', () => {
  const room = town(65),
    w = room.world,
    peer = { id: 'p0' }
  Object.assign(w.players.p0, { x: floors[0].cx, z: 23 })
  const guard = { ...w.enemies[0], x: floors[0].cx + 24, z: -86, abyss: 0, guard: 1, id: 'guard1' }
  w.enemies.push(guard)
  const current = next(realmBroadcast(room, []), peer)
  assert.ok(current.enemies.some((e) => e.id === guard.id))
  w.enemies.pop()
  assert.ok(!next(realmBroadcast(room, []), peer, current).enemies.some((e) => e.id === guard.id))
})

test('older sessions stay bounded as population grows and still see nearby scenery break', () => {
  const room = town(80)
  const me = { id: 'p0' }
  const send = realmBroadcast(room, [
    { type: 'shatter', id: 'p79', x: 0, z: 0, slot: 0 },
    { type: 'notice', id: 'p79', message: 'private' },
  ])
  const legacy = JSON.parse(send(me, true))
  assert.ok(Object.keys(legacy.world.players).length <= 13)
  assert.equal(legacy.world.online, 80)
  assert.equal(legacy.hero.gold, 25)
  assert.ok(Object.values(legacy.world.players).every((p) => !('gold' in p)))
  assert.deepEqual(
    legacy.events.map((e) => e.type),
    ['shatter'],
  )
  assert.deepEqual(legacy.events, JSON.parse(send(me)).events)
})

test('broad-phase lookup keeps every target in reach in simulation order, including across negative grid edges', async () => {
  const { battleGrid } = await import('../src/core/battle-grid.js')
  const rows = Array.from({ length: 250 }, (_, i) => ({
    x: ((i % 17) - 8) * 0.81,
    z: (Math.floor(i / 17) - 7) * 0.81,
  }))
  for (const radius of [0.81, 36]) {
    const around = battleGrid(rows, radius)
    for (const point of rows) {
      const inRange = (a) => Math.hypot(a.x - point.x, a.z - point.z) <= radius
      assert.deepEqual(around(point).filter(inRange), rows.filter(inRange))
    }
  }
})

test('shared projection preserves private patches and bolt identity across interest changes', () => {
  const room = town(120)
  const { world: w } = room
  for (const p of Object.values(w.players)) Object.assign(p, { x: 2, z: 2 })
  const owner = { id: 'p112' },
    peer = { id: 'p113' }
  w.bolts = [{ id: 'shot1', owner: owner.id, kind: 'arcane', x: 2, z: 2, life: 0.8, hue: 3 }]
  const send = realmBroadcast(room, [{ type: 'cast', id: owner.id, spell: 3 }])
  const a = next(send, owner)
  const b = next(send, peer)
  assert.ok(owner.rows.base instanceof Set)
  assert.equal(owner.rows.base, peer.rows.base)
  assert.equal(b.bolts.length, 0)
  assert.equal(a.bolts[0].kind, 'arcane')
  w.players[owner.id].forged.armor[0]++
  Object.assign(w.players[owner.id], { level: 99, xp: 45_375_406_284 })
  room.byId.get(peer.id).profile.friends.push(owner.id)
  w.bolts[0].x += 0.5
  const send2 = realmBroadcast(room, [])
  const second = next(send2, owner, a)
  const buddy = next(send2, peer, b)
  assert.equal(second.players[owner.id].forged.armor[0], 1)
  assert.equal(second.players[owner.id].xp, 45_375_406_284)
  assert.equal(buddy.players[owner.id].forged.armor[0], 1)
  assert.equal(buddy.bolts[0].kind, 'arcane')
  assert.equal(buddy.players[owner.id].xp, undefined)
  for (let i = 0; i < 101; i++) w.players['p' + i].x = 110
  w.bolts[0].x += 0.5
  const send3 = realmBroadcast(room, [])
  for (const [client, previous] of [
    [owner, second],
    [peer, buddy],
  ]) {
    const current = next(send3, client, previous)
    assert.equal(current.bolts.length, 1)
    assert.equal(current.bolts[0].kind, 'arcane')
    assert.equal(current.bolts[0].x, 3)
    assert.equal(current.players[client.id].gold, 25)
  }
})

test('private snapshots detect optional key replacements and simultaneous deep mutations', async () => {
  const { personal } = await import('../src/net/hero-snapshot.js')
  const peer = {}
  const player = { id: 'p', x: 0, gold: 2, items: [{ gems: [2] }], optional: undefined }
  assert.equal(personal(player, peer), player)
  player.x++
  assert.equal(personal(player, peer).id, undefined)
  delete player.optional
  player.school = 3
  assert.equal(personal(player, peer), player)
  player.gold++
  player.items[0].gems[0] = 4
  assert.equal(personal(player, peer), player)
  assert.equal(personal(player, peer).id, undefined)
  player.items[0].gems[0] = 6
  assert.equal(personal(player, peer), player)
  assert.equal(personal(player, peer).id, undefined)
})

test('only Eirn receives the tide encounter and the first frame after sailing includes both clocks', () => {
  const room = town(70)
  const { world: w } = room
  const p = w.players.p0,
    a = { id: p.id, packed: true },
    b = { id: 'p1' }
  const send = realmBroadcast(room, [])
  const before = next(send, a)
  const shoreless = next(send, b)
  assert.equal(shoreless.eirn, undefined)
  const { x, z } = ports[0]
  Object.assign(p, { x, z })
  Object.assign(w.eirn, { fighting: true, exposed: 12.5, surge: 1.75 })
  w.enemies.push({ ...w.enemies[0], x: EIRN, z: -60, id: 'queen', kind: 'warden', vessa: true, unveiled: 13 })
  const cross = realmBroadcast(room, [])
  const present = next(cross, a, before)
  assert.deepEqual(present.eirn, w.eirn)
  assert.equal(present.enemies.find((e) => e.vessa).unveiled, 1)
  const vale = next(cross, b, shoreless)
  assert.equal(vale.eirn, undefined)
  assert.ok(!vale.enemies.some((e) => e.vessa))
  w.eirn.exposed = 0
  w.enemies.at(-1).unveiled = 0
  const after = next(realmBroadcast(room, []), a, present)
  assert.equal(after.eirn.exposed, 0)
  assert.equal(after.enemies.find((e) => e.vessa).unveiled, 0)
})
