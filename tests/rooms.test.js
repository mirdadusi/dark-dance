import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { throne } from '../src/world/places.js'
import { partyStore } from '../src/server/party-store.js'
import { attachRooms } from '../src/rooms.js'

// Listen only on a temporary loopback port. Queue packets immediately so tests
// don't miss events if several frames arrive in the same socket read.
function tempData(t) {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-tests-'))
  t.after(() => {
    t.shutdown?.()
    rmSync(dir, { recursive: true, force: true })
  })
  return dir
}

async function sessions(t, dataDir = tempData(t), options = {}) {
  const http = createServer()
  const stop = attachRooms(http, { dataDir, ...options })
  const clients = new Set()
  let stopped = false
  connect.stop = () => {
    if (stopped) return
    stopped = true
    stop()
    for (const ws of clients) ws.terminate()
    http.close()
  }
  t.shutdown = connect.stop
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const host = '127.0.0.1:' + http.address().port
  return connect
  async function connect(origin = 'http://' + host) {
    const ws = new WebSocket('ws://' + host + '/party', { origin })
    clients.add(ws)
    const packets = []
    let notify
    ws.on('message', (raw) => {
      packets.push(JSON.parse(raw.toString()))
      notify?.()
    })
    const send = (data) => ws.send(typeof data === 'string' ? data : JSON.stringify(data))
    const receive = async (check) => {
      for (;;) {
        while (packets.length) {
          const packet = packets.shift()
          if (typeof check === 'string' ? check === packet.type : check(packet)) return packet
        }
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Missing party update: ' + check)), 2000)
          notify = () => {
            clearTimeout(timer)
            resolve()
          }
        })
      }
    }
    await once(ws, 'open')
    return {
      ws,
      send,
      receive,
      async join(name, code = '', token = undefined, profile = undefined) {
        send({ type: 'join', name, code, token, profile })
        return receive('welcome')
      },
      async close() {
        ws.close()
        await once(ws, 'close')
      },
    }
  }
}

test('two actual sockets see the same fight, rewards and departure', { timeout: 5000 }, async (t) => {
  const connect = await sessions(t)
  const a = await connect(),
    b = await connect()
  const leader = await a.join('Mara')
  assert.match(leader.code, /^[ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/)
  const ally = await b.join('Václav', leader.code.toLowerCase(), undefined, {
    level: 25,
    gold: 1000000,
    hp: 500,
    clan: 'admin',
    weapons: [0, 1, 2, 3],
    weapon: 3,
  })
  assert.notEqual(leader.id, ally.id)
  const hero = ally.world.players[ally.id]
  assert.equal(hero.level, 1)
  assert.equal(hero.gold, 25)
  assert.equal(hero.clan, null)
  assert.equal(hero.weapon, 0)
  assert.ok(!JSON.stringify(ally).includes(leader.token))
  assert.equal(ally.world.players[ally.id].name, 'Václav')
  assert.equal(Object.keys(ally.world.players).length, 2)
  for (const c of [a, b]) {
    c.send({ type: 'input', cast: 1, auto: true })
    c.send({ type: 'input', cast: -1 })
  }
  const died = (p) => p.type === 'state' && p.events.some((e) => e.type === 'death')
  const [first, second] = await Promise.all([a.receive(died), b.receive(died)])
  assert.deepEqual(first, second)
  assert.ok(!JSON.stringify(first).includes(leader.token))
  assert.ok(!JSON.stringify(first).includes(ally.token))
  assert.ok(first.world.players[leader.id].xp > 0)
  assert.equal(first.world.players[ally.id].xp, first.world.players[leader.id].xp)
  assert.ok(first.world.drops.some((d) => d.owner === leader.id))
  assert.ok(first.world.drops.some((d) => d.owner === ally.id))
  await b.close()
  const next = await a.receive(
    (p) => p.type === 'state' && p.world.time > first.world.time && !p.world.players[ally.id],
  )
  assert.ok(next.world.drops.every((d) => d.owner === leader.id))
  const back = await connect()
  const resume = await back.join('Other', leader.code, ally.token)
  assert.equal(resume.id, ally.id)
  assert.equal(resume.world.players[ally.id].xp, hero.xp + 35)
  assert.ok(resume.world.drops.some((d) => d.owner === ally.id))
})

test(
  'a world holds eight mages, permits replacement and reopens after everyone leaves',
  { timeout: 5000 },
  async (t) => {
    const connect = await sessions(t)
    const party = [await connect()]
    const { code } = await party[0].join('Host')
    for (let i = 1; i < 8; i++) {
      const member = await connect()
      await member.join('Mage' + i, code)
      party.push(member)
    }
    const ninth = await connect()
    ninth.send({ type: 'join', code })
    assert.match((await ninth.receive('error')).message, /full/)
    await party.pop().close()
    const replacement = await connect()
    await replacement.join('New', code)
    party.push(replacement)
    await Promise.all(party.map((member) => member.close()))
    const fresh = await connect()
    const next = await fresh.join('Vera', code)
    assert.equal(next.code, code)
    assert.deepEqual(Object.keys(next.world.players), [next.id])
  },
)

test(
  'rooms are isolated and do not accept state changes inside input packets',
  { timeout: 5000 },
  async (t) => {
    const connect = await sessions(t)
    const a = await connect(),
      b = await connect()
    const first = await a.join('First')
    const second = await b.join('Second')
    assert.notEqual(first.code, second.code)
    a.send({ type: 'input', x: 100, z: 'error', hp: 0, power: 1000, weapon: 3, action: 'armor:3' })
    const frame = await a.receive((msg) => msg.type === 'state' && msg.world.players[first.id].x > 0)
    const p = frame.world.players[first.id]
    assert.equal(p.hp, p.maxHp)
    assert.ok(p.x <= 0.3 && p.z === 0)
    assert.equal(p.weapon, 0)
    assert.equal(p.armor, 0)
    assert.equal(p.power, 22)
    const other = await b.receive('state')
    assert.equal(other.world.players[second.id].x, 0)
    assert.equal(other.world.players[first.id], undefined)
  },
)

test('invalid inputs, mismatched origins and message floods are rejected', { timeout: 5000 }, async (t) => {
  const connect = await sessions(t)
  const malformed = await connect()
  malformed.send('{')
  assert.match((await malformed.receive('error')).message, /JSON/)
  const premature = await connect()
  premature.send({ type: 'input', cast: 1 })
  assert.match((await premature.receive('error')).message, /Unexpected/)
  const otherOrigin = await connect('https://example.org')
  assert.match((await otherOrigin.receive('error')).message, /this server/)
  const spam = await connect()
  await spam.join('Thunder')
  for (let i = 0; i < 120; i++) spam.send({ type: 'input', cast: 1 })
  assert.match((await spam.receive('error')).message, /Too many/)
})

test('a level earned in combat grants one server-validated talent point', { timeout: 7000 }, async (t) => {
  const connect = await sessions(t)
  const a = await connect(),
    b = await connect()
  const { id, code } = await a.join('Mara')
  await b.join('Rook', code)
  a.send({ type: 'input', action: 'talent:2' })
  const start = await b.receive('state')
  assert.equal(start.world.players[id].talents[2], 0)
  for (const c of [a, b]) c.send({ type: 'input', cast: 1, auto: true })
  const shoot = setInterval(() => {
    for (const c of [a, b]) c.send({ type: 'input', cast: 0, auto: true })
  }, 65)
  try {
    await b.receive((msg) => msg.type === 'state' && msg.world.players[id].level >= 2)
  } finally {
    clearInterval(shoot)
  }
  a.send({ type: 'input', action: 'talent:2' })
  a.send({ type: 'input', action: '' })
  const spent = await b.receive((msg) => msg.type === 'state' && msg.world.players[id].talents[2] === 1)
  a.send({ type: 'input', action: 'talent:1' })
  const after = await b.receive((msg) => msg.type === 'state' && msg.world.time > spent.world.time + 0.1)
  assert.deepEqual(after.world.players[id].talents, [0, 0, 1])
  assert.equal(after.world.players[id].mpRegen, 8.75)
})

test('the last disconnect and a full host restart preserve world, drops and the private mage', async (t) => {
  const dir = tempData(t)
  const first = await sessions(t, dir)
  const a = await first()
  const { id, code, token } = await a.join('Aster')
  assert.match(token, /^[a-zA-Z0-9_-]{43}$/)
  a.send({ type: 'input', cast: 1, auto: true, x: 1, action: 'hue:1:4' })
  const killed = await a.receive(
    (msg) => msg.type === 'state' && msg.events.some((e) => e.type === 'death'),
  )
  await a.close()
  first.stop()
  const files = readdirSync(dir)
  assert.deepEqual(files, [code + '.dd-world.json'])
  const filename = pathJoin(dir, files[0])
  const file = readFileSync(filename, 'utf8')
  assert.ok(!file.includes(token))
  if (process.platform !== 'win32') assert.equal(statSync(filename).mode & 0o077, 0)
  const second = await sessions(t, dir)
  const newcomer = await second()
  const fresh = await newcomer.join('Aster', code)
  assert.notEqual(fresh.id, id)
  assert.equal(fresh.world.players[id], undefined)
  assert.ok(!fresh.world.drops.some((d) => d.owner === id))
  const restored = await second()
  const welcome = await restored.join('Spoof', code, token, { level: 25, gold: 1e9 })
  const p = welcome.world.players[id]
  assert.equal(welcome.id, id)
  assert.equal(p.name, 'Aster')
  assert.equal(p.level, 1)
  assert.equal(p.hues[1], 4)
  assert.ok(p.x > 0)
  assert.equal(p.xp, killed.world.players[id].xp)
  assert.equal(p.gold, killed.world.players[id].gold)
  assert.equal(welcome.world.enemies.length, killed.world.enemies.length)
  assert.ok(welcome.world.time >= killed.world.time)
  assert.ok(welcome.world.drops.some((d) => d.owner === id))
  // Simulate SIGTERM while both sockets are still playing.
  second.stop()
  const third = await sessions(t, dir)
  const traveler = await third()
  const final = await traveler.join('Aster', code, token)
  assert.equal(final.id, id)
  assert.deepEqual(Object.keys(final.world.players), [id])
  assert.equal(final.world.players[id].hues[1], 4)
  assert.ok(final.world.drops.some((d) => d.owner === id))
})

test('tokens are world-scoped and a second tab cannot take over an active mage', async (t) => {
  const connect = await sessions(t)
  const leader = await connect()
  const { token, code, id } = await leader.join('Sael')
  const other = await connect()
  const remote = await other.join('Wren')
  for (const [party, key, reason] of [
    [code, token, 'inUse'],
    [code, id, 'invalidToken'],
    [remote.code, token, 'invalidToken'],
    [code, {}, 'invalidToken'],
  ]) {
    const c = await connect()
    c.send({ type: 'join', code: party, token: key })
    assert.equal((await c.receive('error')).reason, reason)
  }
  const guest = await connect()
  guest.send({ type: 'join', name: '<b>Sael</b>', code })
  assert.match((await guest.receive('error')).message, /name/)
  const state = await leader.receive('state')
  assert.deepEqual(Object.keys(state.world.players), [id])
})

test('persistent clans and castle banners follow members through disconnects and dissolution', async (t) => {
  const dir = tempData(t)
  const first = await sessions(t, dir)
  const a = await first(),
    b = await first()
  const x = await a.join('Aster')
  const y = await b.join('Birch', x.code)
  const create = { type: 'clan', action: 'create', name: 'Veil of Ash', color: '#615AFE' }
  a.send({ ...create, name: '<script>' })
  assert.match((await a.receive('notice')).message, /name/)
  a.send({ ...create, color: 'url(x)' })
  assert.match((await a.receive('notice')).message, /color/)
  a.send(create)
  const state = await b.receive((m) => m.type === 'state' && m.world.players[x.id].clan)
  const id = state.world.players[x.id].clan
  assert.deepEqual(state.world.clans[id], { id, name: create.name, color: create.color, members: [x.id] })
  b.send({ ...create, name: 'veil OF aSh' })
  assert.match((await b.receive('notice')).message, /taken/)
  b.send({ type: 'clan', action: 'join', id: '__proto__' })
  assert.match((await b.receive('notice')).message, /not found/)
  b.send({ type: 'clan', action: 'join', id })
  await a.receive((m) => m.type === 'state' && m.world.players[y.id]?.clan === id)
  await Promise.all([a.close(), b.close()])
  first.stop()
  // Start the party in a cleared throne room for the ownership check.
  const store = partyStore(dir)
  const room = store.read(x.code)
  room.world.entered[0] = true
  for (const { hero } of room.accounts.values()) Object.assign(hero, throne(0))
  store.save(room)
  const second = await sessions(t, dir)
  const mage = await second()
  const rejoin = await mage.join('Aster', x.code, x.token)
  assert.equal(rejoin.world.players[x.id].clan, id)
  assert.deepEqual(rejoin.world.clans[id].members, [x.id, y.id])
  mage.send({ type: 'input', action: 'claim' })
  const claim = await mage.receive((m) => m.type === 'state' && m.world.crowns[0])
  assert.equal(claim.world.crowns[0].clan, id)
  assert.equal(claim.world.crowns[0].color, create.color)
  mage.send({ type: 'clan', action: 'leave' })
  const left = await mage.receive((m) => m.type === 'state' && !m.world.players[x.id].clan)
  assert.deepEqual(left.world.clans[id].members, [y.id])
  second.stop()
  const third = await sessions(t, dir)
  const ally = await third()
  const back = await ally.join('Birch', x.code, y.token)
  assert.equal(back.world.crowns[0].clan, id)
  ally.send({ type: 'clan', action: 'leave' })
  const dissolved = await ally.receive((m) => m.type === 'state' && !m.world.clans[id])
  assert.equal(dissolved.world.crowns[0], null)
})

test('a failed clan save never sends a success notice or publishes a new banner to a peer', async (t) => {
  const dir = tempData(t)
  const connect = await sessions(t, dir)
  const a = await connect(), b = await connect()
  const { code, id } = await a.join('Aster')
  await b.join('Birch', code)
  const blocker = pathJoin(dir, code + '.dd-world.json.tmp')
  const request = { type: 'clan', action: 'create', name: 'Ravens', color: '#304080' }
  mkdirSync(blocker)
  a.send(request)
  assert.match((await a.receive('notice')).message, /save failed/)
  assert.match((await a.receive('notice')).message, /Could not save your clan/)
  await b.receive('notice')
  const state = await b.receive('state')
  assert.equal(state.world.players[id].clan, null)
  assert.deepEqual(state.world.clans, {})
  assert.deepEqual(partyStore(dir).read(code).world.clans, {})
  rmdirSync(blocker)
  a.send(request)
  assert.equal((await a.receive('notice')).message, 'Server progress saved.')
  assert.equal((await a.receive('notice')).message, 'Joined Ravens.')
  const committed = await b.receive(m => m.type === 'state' && m.world.players[id].clan)
  assert.deepEqual(committed.world.clans, partyStore(dir).read(code).world.clans)
})

test('corrupt worlds are rejected without overwriting their files', async (t) => {
  const dir = tempData(t)
  const file = pathJoin(dir, 'ABCDE.dd-world.json')
  writeFileSync(file, 'broken')
  const connect = await sessions(t, dir)
  const a = await connect()
  a.send({ type: 'join', code: 'ABCDE' })
  assert.match((await a.receive('error')).message, /could not be opened/)
  assert.equal(readFileSync(file, 'utf8'), 'broken')
  const good = await connect()
  assert.ok((await good.join('New')).code)
})

test(
  'two mages see the same boss clock, animated cast and purchased upgrades after a restart',
  { timeout: 8000 },
  async (t) => {
    const dir = tempData(t)
    const connect = await sessions(t, dir)
    const lead = await connect()
    const { code, id, token } = await lead.join('Vale')
    await lead.close()
    connect.stop()
    // Move an isolated party checkpoint near its first world event.
    const store = partyStore(dir)
    const record = store.read(code)
    record.world.time = 36.5
    store.save(record)
    const host = await sessions(t, dir)
    const a = await host(),
      b = await host()
    await a.join('Vale', code, token)
    const ally = await b.join('Rook', code)
    const has = (type) => (msg) => msg.type === 'state' && msg.events.some((e) => e.type === type)
    const send = (action) => a.send({ type: 'input', action })
    send('rest:0')
    await a.receive(has('notice'))
    send('travel:1')
    send('upgrade:armor:0')
    send('hue:1:4')
    send('style:1:2')
    const styled = await b.receive((m) => m.type === 'state' && m.world.players[id].styles[1] === 2)
    assert.equal(styled.world.players[id].gold, 1)
    assert.equal(styled.world.players[id].defense, 1)
    assert.equal(styled.world.players[ally.id].gold, 25)
    a.send({ type: 'input', cast: 1, auto: true })
    const cast = await b.receive(has('cast'))
    assert.equal(cast.events.find((e) => e.type === 'cast').style, 2)
    assert.ok(cast.world.bolts.some((shot) => shot.hue === 4 && shot.style === 2))
    const left = await a.receive(has('hunt')),
      right = await b.receive(has('hunt'))
    assert.equal(left.world.time, right.world.time)
    const boss = left.world.enemies.find((e) => e.hunt === 0)
    assert.equal(boss.name, 'Ashwing')
    assert.deepEqual(
      right.world.enemies.find((e) => e.hunt === 0),
      boss,
    )
    send('scroll:2:0')
    const arrived = await b.receive(
      (m) => m.type === 'state' && m.events.some((e) => e.type === 'travel' && e.scroll === 2),
    )
    assert.equal(arrived.world.players[id].scrolls[2], 0)
    assert.equal(arrived.world.players[ally.id].scrolls[2], 1)
    host.stop()
    const more = await sessions(t, dir)
    const resumed = await (await more()).join('Vale', code, token)
    const p = resumed.world.players[id]
    assert.equal(p.forged.armor[0], 1)
    assert.equal(p.styles[1], 2)
    assert.equal(p.scrolls[2], 0)
    assert.ok(resumed.world.time >= arrived.world.time)
    assert.deepEqual(
      resumed.world.enemies.filter((e) => e.hunt === 0).map((e) => e.id),
      [boss.id],
    )
  },
)

test('private hosts require full invitations, separate mage keys and stable invitations across restarts', async (t) => {
  const dir = tempData(t)
  const options = { hostKey: 'test-only-host-key', getOrigin: () => 'https://test.example' }
  const connect = await sessions(t, dir, options)
  const blocked = await connect()
  blocked.send({ type: 'join', name: 'Guest' })
  assert.match((await blocked.receive('error')).message, /Only the host/)
  const a = await connect()
  a.send({ type: 'join', name: 'Dawn', hostKey: options.hostKey })
  const first = await a.receive('welcome')
  const { invite, code } = first
  assert.match(invite, /^[A-Za-z0-9_-]{43}$/)
  assert.equal(first.publicOrigin, options.getOrigin())
  assert.equal(first.capacity, 8)
  for (const key of [undefined, first.token, true, {}]) {
    const b = await connect()
    b.send({ type: 'join', code, invite: key, name: 'Guest' })
    assert.match((await b.receive('error')).message, /full invitation/)
  }
  const guest = await connect()
  guest.send({ type: 'join', code, invite, name: 'Crow' })
  const saved = await guest.receive('welcome')
  assert.notEqual(saved.id, first.id)
  assert.notEqual(saved.token, first.token)
  const state = JSON.stringify(await guest.receive('state'))
  for (const secret of [invite, saved.token, first.token, options.hostKey])
    assert.ok(!state.includes(secret))
  connect.stop()
  const resume = await sessions(t, dir, { ...options, hostKey: 'rotated-when-host-restarts' })
  const restored = await (await resume()).join('Return', code, saved.token)
  assert.equal(restored.id, saved.id)
  assert.equal(restored.invite, invite)
  const guest2 = await resume()
  guest2.send({ type: 'join', code, invite, name: 'Guest' })
  assert.equal((await guest2.receive('welcome')).code, code)
})
test('empty worlds catch up after a long downtime, with no offline damage, rewards or duplicate bosses', async (t) => {
  const dir = tempData(t)
  const connect = await sessions(t, dir)
  const first = await (await connect()).join('Wren')
  connect.stop()
  const file = pathJoin(dir, first.code + '.dd-world.json')
  const raw = JSON.parse(readFileSync(file, 'utf8'))
  const hero = raw.roster[0].hero
  raw.savedAt -= 5 * 24 * 3600 * 1000
  writeFileSync(file, JSON.stringify(raw))
  const store = partyStore(dir)
  for (let n = 0; n < 3; n++) {
    const room = store.read(first.code)
    assert.equal(room.world.enemies.filter((e) => e.hunt != null).length, 3)
    assert.ok(room.world.time > 430000 && room.world.time < 433000)
    assert.deepEqual([...room.accounts.values()][0].hero, hero)
    store.save(room)
  }
  // Old 0.3 parties do not contain timestamps or invitation metadata.
  delete raw.savedAt
  delete raw.invite
  writeFileSync(file, JSON.stringify(raw))
  assert.equal(store.read(first.code).world.time, raw.snapshot.world.time)
})

test('Private party accepts appearance on creation and preserves it on rejoin', async (t) => {
  const connect = await sessions(t)
  const a = await connect()
  a.send({ type: 'join', name: 'Aria', appearance: 'woman' })
  const { world, id, code, token } = await a.receive('welcome')
  assert.equal(world.players[id].appearance, 'woman')
  await a.close()
  const b = await connect()
  b.send({ type: 'join', name: 'Aria', code, token, appearance: 'man' })
  assert.equal((await b.receive('welcome')).world.players[id].appearance, 'woman')
})

test('private parties negotiate deltas per receiver and return on a fresh baseline', async t => {
  const connect = await sessions(t)
  const a = await connect(), b = await connect()
  a.send({ type: 'join', name: 'Alia', partyStream: 3 })
  const { code, id, token } = await a.receive('welcome')
  assert.ok((await a.receive('state')).world)
  assert.equal((await a.receive('state')).patch.v, 3)
  await b.join('Rune', code)
  assert.ok((await b.receive('state')).world.players[id])
  assert.ok((await b.receive('state')).world.players[id])
  a.ws.terminate()
  await once(a.ws, 'close')
  await b.receive(packet => packet.type === 'state' && !packet.world.players[id])
  const returned = await connect()
  returned.send({ type: 'join', code, token, partyStream: 3 })
  assert.equal((await returned.receive('welcome')).id, id)
  assert.ok((await returned.receive('state')).world)
  assert.equal((await returned.receive('state')).patch.v, 3)
})

test('public return tickets cannot take over a live mage, replay or survive logout', async t => {
  const connect = await sessions(t)
  const a = await connect()
  a.send({type:'account', action:'register', name:'Salix', conduct:true, password:'local-test-only', stream:2, packed:1, reconnect:1})
  const { id, ticket } = await a.receive('welcome')
  assert.match(ticket, /^[a-zA-Z0-9_-]{43}$/)
  assert.ok(!JSON.stringify(await a.receive('state')).includes(ticket))
  const resume = async ticket => {
    const client = await connect()
    client.send({ type: 'resume', ticket })
    return client
  }
  assert.equal((await (await resume(ticket)).receive('error')).reason, 'inUse')
  a.ws.terminate()
  await once(a.ws, 'close')
  const b = await resume(ticket)
  const welcome = await b.receive('welcome')
  assert.equal(welcome.id, id)
  assert.ok(welcome.world.players[id])
  assert.notEqual(welcome.ticket, ticket)
  assert.ok((await b.receive('state')).patch.reset)
  await (await resume(ticket)).receive('error')
  await b.close()
  await (await resume(welcome.ticket)).receive('error')
})
