import { test } from 'node:test'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'
import { admitCitizens, indexCitizens } from '../src/server/citizens.js'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmdirSync, rmSync } from 'node:fs'
import { join as pathJoin } from 'node:path'
import { tmpdir } from 'node:os'
import {
  createWorld,
  join,
  validAction,
  step,
  advanceTime,
  loadWorld,
  saveWorld,
  profileOf,
} from '../src/core/sim.js'
import { rifts, riftAt, RIFT_RANGE, RIFT_COOLDOWN } from '../src/expeditions/rifts/rifts.js'
import { partyStore, enterParty } from '../src/server/party-store.js'
import { walkable, clearShot } from '../src/world/land.js'

function move(p, i, offset = 0) {
  Object.assign(p, { x: rifts[i].x + offset, z: rifts[i].z })
}

function setup(i, level = rifts[i].level) {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { level })
  move(p, i)
  return [w, p]
}
const act = (w, action) => step(w, { me: { action } })
const begin = (w, i) => act(w, 'rift:' + i)
const actionFor = (p) => ({
  auto: true,
  cast: [4, 1, 2, 0].find(
    (c) => p.cd[c] <= 0.01 && p.mp >= [0, 19, 26, 0, 42][c] && (c !== 4 || p.level >= 2),
  ),
  action: p.hp < p.maxHp * 0.47 ? 'potion' : '',
})

function fight(w, i, ids = ['me'], mode = actionFor) {
  const log = []
  for (let n = 0; n < 450 && w.rifts[i] && w.rifts[i].phase !== 'cooldown'; n++) {
    const active = w.rifts[i].phase === 'wave'
    const inputs = active ? Object.fromEntries(ids.map((id) => [id, mode(w.players[id])])) : {}
    log.push(...step(w, inputs, 0.1))
  }
  assert.equal(w.rifts[i]?.phase, 'cooldown')
  return log
}

test('Rifts check ownership, location, level, duplicates, life and action syntax on the server', () => {
  for (const action of ['rift:0', 'rift:2', 'attune:-1', 'attune:1']) assert.ok(validAction(action))
  for (const action of ['rift:-1', 'rift:3', 'rift:01', 'attune:3', 'attune:-2', 'attune:0:1'])
    assert.ok(!validAction(action))
  const [w, p] = setup(1, 1)
  assert.equal(riftAt(p), 1)
  assert.match(begin(w, 1)[0].message, /level 7/)
  assert.match(begin(w, 0)[0].message, /beside/)
  assert.match(act(w, 'attune:0')[0].message, /earn/)
  assert.equal(p.attunement, -1)
  move(p, 0)
  p.hp = 0
  begin(w, 0)
  assert.deepEqual(w.rifts, [null, null, null])
  p.hp = p.maxHp
  assert.equal(begin(w, 0)[0].stage, 'start')
  const run = w.rifts[0].run
  assert.match(begin(w, 0)[0].message, /already open/)
  assert.equal(w.rifts[0].run, run)
})

for (const [i, site] of rifts.entries()) {
  test(site.name + ' can be cleared at the entry level with original equipment and real casts', () => {
    const [w, p] = setup(i)
    assert.ok(walkable(site.x, site.z))
    begin(w, i)
    const log = fight(w, i, ['me'], i === 0 ? () => ({ auto: true, cast: 0 }) : actionFor)
    const waves = log.filter((e) => e.stage === 'wave')
    assert.deepEqual(
      waves.map((e) => e.wave),
      [1, 2, 3],
    )
    assert.equal(waves[2].message, site.boss)
    assert.equal(log.filter((e) => e.type === 'riftReward' && e.first).length, 1)
    assert.equal(p.riftMarks, 1 << i)
    assert.equal(p.attunement, i)
    assert.ok(p.hp > 0)
    assert.equal(p.gold, 25 + site.gold)
    assert.equal(p.xp, site.xp)
    assert.deepEqual(w.seals, [false, false, false])
    assert.ok(!w.completed && !w.won)
    assert.deepEqual(p.armors, [0])
    assert.ok(!w.enemies.some((e) => e.rift != null))
    assert.ok(!w.bolts.some((b) => b.rift != null))
    const restored = loadWorld(saveWorld(w))
    assert.deepEqual(profileOf(restored.players.me), profileOf(p))
    assert.match(begin(restored, i)[0].message, /recovering/)
  })

  test(
    site.name + ' warns before damaging stationary targets, protects dodgers and resumes a live warning',
    () => {
      const [w, p] = setup(i)
      begin(w, i)
      step(w, {}, 1)
      assert.ok(!w.enemies.some((e) => e.rift != null))
      step(w, {}, 1)
      const wave = w.enemies.filter((e) => e.rift === i)
      assert.ok(wave.length >= 2 && wave.every((e) => clearShot(p, e)))
      for (const e of wave) e.frozen = 10
      for (let n = 0; n < 15 && !w.rifts[i].hazards.length; n++) step(w, {}, 0.1)
      const marks = w.rifts[i].hazards
      assert.equal(marks.length, [1, 3, 7][i])
      assert.ok(marks[0].end - marks[0].start >= 1.5)
      assert.equal(p.hp, p.maxHp)
      const saved = saveWorld(w)
      const dodge = loadWorld(saved)
      const original = marks[0].end - w.time
      advanceTime(dodge, 1000)
      assert.ok(Math.abs(dodge.rifts[i].hazards[0].end - dodge.time - original) < 1e-6)
      for (const world of [w, dodge]) {
        const mage = world.players.me
        const log = []
        for (let n = 0; n < 25 && world.rifts[i]?.hazards.length; n++)
          log.push(...step(world, world === dodge ? { me: { x: 1 } } : {}, 0.1))
        assert.equal(log.filter((e) => e.stage === 'strike').length, 1)
        if (world === dodge) assert.equal(mage.hp, mage.maxHp)
        else assert.ok(mage.hp < mage.maxHp)
      }
      saved.world.rifts[i].hazards[0].radius = 100
      assert.equal(loadWorld(saved), null)
    },
  )
}

test('Nearby contributors share one payout, while spectators, fallen and distant mages earn none', () => {
  const [w, p] = setup(0, 7)
  const ally = join(w, 'ally', 'Erin', { level: 4 })
  const observer = join(w, 'spectator', 'Tyr')
  const departed = join(w, 'away', 'Nora')
  const fallen = join(w, 'dead', 'Shyla')
  move(ally, 0, 1)
  move(observer, 0, 4)
  move(departed, 0, 3)
  move(fallen, 0, -4)
  begin(w, 0)
  step(w, {}, 1)
  step(w, {}, 1)
  step(w, { away: { cast: 0, auto: true }, dead: { cast: 0, auto: true } }, 0.4)
  assert.ok(departed.riftRun && fallen.riftRun)
  fallen.hp = 0
  move(departed, 0, RIFT_RANGE + 1)
  const log = fight(w, 0, ['me', 'ally'])
  assert.deepEqual(
    log
      .filter((e) => e.type === 'riftReward')
      .map((e) => e.id)
      .sort(),
    ['ally', 'me'],
  )
  for (const hero of [p, ally]) assert.equal(hero.riftMarks, 1)
  for (const hero of [observer, departed, fallen]) assert.equal(hero.riftMarks, 0)
  assert.match(act(w, 'attune:-1')[0].message, /combat/)
  assert.equal(p.attunement, 0)
  for (let i = 0; i < 6; i++) step(w, {}, 1)
  advanceTime(w, RIFT_COOLDOWN)
  assert.equal(w.rifts[0], null)
  act(w, 'attune:-1')
  assert.equal(p.attunement, -1)
  begin(w, 0)
  const again = fight(w, 0).filter((e) => e.type === 'riftReward')
  assert.deepEqual(
    again.map((e) => [e.id, e.first, e.gold, e.xp]),
    [['me', false, 8, 7]],
  )
  assert.equal(p.attunement, -1, 'a repeat clear must respect a deliberately empty slot')
})

test('Independent attempts reset on retreat or defeat and leave no hostile shots or hazards', () => {
  const [w, p] = setup(0)
  const other = join(w, 'ally', 'Valen', { level: 14 })
  move(other, 2)
  other.z += 3
  step(w, { me: { action: 'rift:0' }, ally: { action: 'rift:2' } })
  step(w, {}, 1)
  step(w, {}, 1)
  step(w, {}, 1)
  step(w, {}, 0.1)
  assert.ok(w.rifts[0].hazards.length && w.rifts[2].hazards.length)
  assert.ok(w.bolts.some((b) => b.rift === 2))
  move(other, 2, RIFT_RANGE + 2)
  step(w)
  assert.equal(w.rifts[2], null)
  assert.ok(!w.bolts.some((b) => b.rift === 2))
  assert.ok(w.rifts[0])
  p.hp = 0
  step(w)
  assert.deepEqual(w.rifts, [null, null, null])
  assert.ok(!w.enemies.some((e) => e.rift != null))
  assert.equal(p.gold, 25)
})

test('Party checkpoints restore a wave, contributor, and reward without preserving a partial combo', (t) => {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-rifts-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const room = store.create()
  const { id, token } = enterParty(room, { name: 'Iona' })
  const w = room.world
  const p = w.players[id]
  move(p, 0)
  step(w, { [id]: { action: 'rift:0' } })
  step(w, {}, 1)
  step(w, {}, 1)
  step(w, { [id]: { cast: 0, auto: true } }, 0.5)
  assert.equal(p.riftRun, w.rifts[0].run)
  p.weaveUntil = w.time + 4
  store.save(room)
  const restored = store.read(room.code)
  assert.equal(enterParty(restored, { token }).id, id)
  const mage = restored.world.players[id]
  assert.equal(mage.riftRun, p.riftRun)
  assert.equal(mage.weaveUntil, 0)
  fight(restored.world, 0, [id])
  store.save(restored)
  const settled = store.read(room.code)
  enterParty(settled, { token })
  assert.equal(settled.world.players[id].riftMarks, 1)
  assert.equal(settled.world.rifts[0].phase, 'cooldown')
})

test('Older campaigns default to closed rifts and invalid marks cannot equip a locked combo', () => {
  const [w] = setup(0)
  const save = saveWorld(w)
  delete save.world.rifts
  delete save.world.players.me.riftMarks
  delete save.world.players.me.attunement
  const old = loadWorld(save)
  assert.deepEqual(old.rifts, [null, null, null])
  assert.equal(old.players.me.attunement, -1)
  assert.equal(old.players.me.riftMarks, 0)
  Object.assign(save.world.players.me, { riftMarks: 7, attunement: 2 })
  const restored = loadWorld(save)
  assert.equal(restored.players.me.riftMarks, 1)
  assert.equal(restored.players.me.attunement, -1)
})

for (const blocked of [false, true]) test(
  blocked ? 'A failed rift save withholds the victory from both sockets and admission until one successful retry' :
  'An older public checkpoint accepts a rift, streams its boss to both players and keeps rewards private',
  { timeout: 20000 },
  async (t) => {
    const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-rift-stream-'))
    const server = createServer()
    let stop
    t.after(() => {
      stop?.()
      if (server.listening) server.close()
      rmSync(dir, { recursive: true, force: true })
    })
    const store = partyStore(dir)
    const room = store.realm()
    room.members = new Set()
    indexCitizens(room)
    const password = randomUUID()
    const admit = admitCitizens()
    const login = async (name, ip) => {
      const guest = { ip, ws: { readyState: 1 } }
      const result = await admit(
        room,
        guest,
        { action: 'register', name, password, conduct: true },
        () => true,
      )
      const p = room.world.players[result.id]
      move(p, 0)
      delete p.riftRun
      delete p.riftMarks
      delete p.attunement
      delete p.weaveUntil
      return p
    }
    const a = await login('Runa', '192.0.2.1')
    const b = await login('Hale', '192.0.2.2')
    delete room.world.rifts
    store.save(room)
    const migrated = store.realm()
    assert.deepEqual(migrated.world.rifts, [null, null, null])

    // Resume this older save and checkpoint immediately before the final
    // blow. Everything after this point runs on the real socket host.
    indexCitizens(migrated)
    migrated.members = new Set()
    await admit(
      migrated,
      { ip: '192.0.2.1', ws: { readyState: 1 } },
      { action: 'login', name: a.name, password },
      () => true,
    )
    const w = migrated.world,
      p = w.players[a.id]
    assert.equal(p.attunement, -1)
    step(w, { [p.id]: { action: 'rift:0' } })
    for (let n = 0; n < 200 && !w.enemies.some((e) => e.riftBoss); n++)
      step(w, w.rifts[0]?.phase === 'wave' ? { [p.id]: actionFor(p) } : {}, 0.1)
    Object.assign(
      w.enemies.find((e) => e.riftBoss),
      { hp: 1, frozen: 10 },
    )
    store.save(migrated)
    stop = attachRooms(server, { dataDir: dir })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const host = '127.0.0.1:' + server.address().port
    async function client(name) {
      const ws = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host })
      await once(ws, 'open')
      ws.send(JSON.stringify({ type: 'account', name, password, action: 'login', stream: 1 }))
      const welcome = JSON.parse((await once(ws, 'message'))[0])
      assert.equal(welcome.type, 'welcome')
      assert.equal(welcome.world.rifts[0].wave, 3)
      assert.ok(welcome.world.enemies.some((e) => e.riftBoss && e.name === rifts[0].boss))
      const frames = []
      const warning = Promise.withResolvers()
      ws.on('message', buffer => {
        const m = JSON.parse(buffer)
        if (m.type === 'notice' && /save failed/i.test(m.message)) warning.resolve()
        if (m.type === 'state') frames.push(m)
      })
      const won = new Promise((resolve) => {
        ws.on('message', (buffer) => {
          const m = JSON.parse(buffer)
          if (m.type === 'state' && m.events.some((e) => e.stage === 'won')) resolve(m)
        })
      })
      return { ws, world: welcome.world, won, frames, warning: warning.promise }
    }
    const player = await client(a.name)
    const observer = await client(b.name)
    assert.equal(observer.world.players[a.id].riftRun, undefined)
    const blocker = pathJoin(dir, room.code + '.dd-world.json.tmp')
    if (blocked) mkdirSync(blocker)
    player.ws.send(JSON.stringify({ type: 'input', cast: 0, auto: true }))
    if (blocked) {
      await Promise.all([player.warning, observer.warning])
      const before = store.realm()
      indexCitizens(before)
      assert.equal(before.byId.get(a.id).hero.riftMarks, 0)
      assert.equal(before.world.rifts[0].phase, 'wave')
      await new Promise(resolve => setTimeout(resolve, 220))
      for (const peer of [player, observer])
        assert.ok(!peer.frames.some(m => m.hero.riftMarks || m.events.some(e => e.stage === 'won')))
      const late = new WebSocket('ws://' + host + '/party', { origin: 'http://' + host })
      await once(late, 'open')
      late.send(JSON.stringify({ type: 'account', name: a.name, password, action: 'login' }))
      const refused = JSON.parse((await once(late, 'message'))[0])
      assert.equal(refused.type, 'error')
      assert.match(refused.message, /paused/i)
      rmdirSync(blocker)
    }
    const [mine, theirs] = await Promise.all([player.won, observer.won])
    for (const frame of [mine, theirs]) assert.equal(frame.patch.world.rifts[0].phase, 'cooldown')
    assert.ok(mine.events.some((e) => e.type === 'riftReward' && e.id === a.id))
    assert.ok(!theirs.events.some((e) => e.type === 'riftReward'))
    assert.equal(mine.hero.riftMarks, 1)
    assert.equal(theirs.hero.riftMarks, 0)
    const saved = store.realm()
    indexCitizens(saved)
    assert.equal(saved.byId.get(a.id).hero.riftMarks, 1)
    assert.equal(saved.byId.get(b.id).hero.riftMarks, 0)
    if (blocked) {
      assert.ok(saved.progressId)
      await new Promise(resolve => setTimeout(resolve, 200))
      assert.equal(player.frames.flatMap(m => m.events).filter(e => e.type === 'riftReward').length, 1)
      assert.equal(saved.byId.get(a.id).hero.gold, mine.hero.gold)
      assert.equal(saved.byId.get(a.id).hero.xp, mine.hero.xp)
    }
  },
)
