// Paired, socket-free public stream replay. See vault/design/network-profile.md.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const script = fileURLToPath(import.meta.url)
const current = fileURLToPath(new URL('../', import.meta.url))
const [reference, count = '200', frames = '60', side] = process.argv.slice(2)
const size = Number(count)
const rounds = Number(frames)
const warmup = 20
const workloads = ['city', 'distributed', 'boss', 'siege', 'slow-reset']
const round = (x) => Number(x.toFixed(3))
const mean = (a) => round(a.reduce((sum, x) => sum + x, 0) / a.length)
function times(samples) {
  samples.sort((a, b) => a - b)
  return { mean: mean(samples), p95: round(samples[Math.ceil(samples.length * 0.95) - 1]), max: round(samples.at(-1)) }
}

if (!reference || !Number.isInteger(size) || size < 2 || size > 1000 ||
    !Number.isInteger(rounds) || rounds < 4 || rounds > 120 || (side && !['reference', 'candidate'].includes(side)))
  throw new Error('Usage: node tests/network-profile.mjs OLD_ROOT [players 2..1000] [frames 4..120]')

if (!side) {
  // A fresh process per build keeps imports, JIT warmup and replica caches independent.
  const run = (root, label) => {
    const json = execFileSync(process.execPath, [script, resolve(root), count, frames, label], { encoding: 'utf8' })
    process.stdout.write(json)
    return json.trim().split('\n').map((line) => JSON.parse(line))
  }
  const old = run(reference, 'reference')
  const next = run(current, 'candidate')
  for (const [i, before] of old.entries()) {
    const after = next[i]
    assert.equal(after.workload, before.workload)
    assert.equal(after.outcome, before.outcome, before.workload + ' changed authoritative simulation')
    assert.equal(after.packets, before.packets)
    console.log(JSON.stringify({
      workload: before.workload,
      deltaBytes: after.bytes - before.bytes,
      deltaMbps: round(after.Mbps - before.Mbps),
      deltaDeliveryP95ms: round(after.deliveryMs.p95 - before.deliveryMs.p95),
    }))
  }
} else {
  const load = (name) => import(pathToFileURL(resolve(reference, 'src', name + '.js')))
  const { createWorld, join, step } = await load('core/sim')
  const { warAction } = await load('core/siege')
  const { CASTLES, WAYPOINTS } = await load('world/places')
  const { expeditions, expeditionAt, regionKeys } = await load('expeditions/regions')
  const { selkaCommand, selkaFight, selkaLord } = await load('expeditions/selka/selka')
  const { reeds } = await load('expeditions/selka/selka-plan')
  const { realmBroadcast, privateEvent } = await load('server/realm-stream')
  const { acceptInput, inputForStep, withAck } = await load('server/realm-input')
  const { decodeEffects } = await load('net/packed')
  const { readState } = await load('net/stream')

  function place(p, point, i = 0) {
    const angle = 2.4 * i
    const radius = (i % 19) / 4
    p.x = point.x + radius * Math.cos(angle)
    p.z = point.z + radius * Math.sin(angle)
  }

  function fixture(workload) {
    const world = createWorld()
    world.publicRealm = true
    world.lootSeed = 1234567
    const members = []
    const byId = new Map()
    const distributed = [...WAYPOINTS, ...expeditions.map((r) => ({ x: r.cx, z: r.entryZ }))]
    for (let i = 0; i < size; i++) {
      const id = 'p' + (1000000000000000 + i)
      const p = join(world, id, 'Guest' + i, {
        level: 29, talents: [9, 10, 9], weapons: [5], armors: [5], version: 2, selkaQuest: 2,
      })
      members.push({ id, packed: true, stream: 2, input: {}, actions: [] })
      byId.set(id, { profile: { friends: [] } })
      if (workload === 'city') place(p, WAYPOINTS[1], i)
      else if (workload === 'boss') place(p, reeds[5], i)
      else if (workload === 'siege') place(p, CASTLES[0], i)
      else place(p, distributed[i % distributed.length], i)
    }
    const heroes = Object.values(world.players)
    if (workload === 'boss') {
      const [a, b] = heroes
      const use = (player, i) => {
        place(player, reeds[i])
        step(world, { [player.id]: { action: selkaCommand(world, i) } }, 0.05)
      }
      place(b, reeds[7])
      use(a, 5)
      use(a, 6)
      const fight = selkaFight(world, 1)
      assert.ok(fight.duo && fight.phase === 'drain' && selkaLord(world, 1))
      use(b, 7)
      assert.equal(fight.phase, 'strike')
    }
    if (workload === 'siege') {
      const clans = ['caaaaaaaaaaaa', 'cbbbbbbbbbbbb']
      world.clans = { [clans[0]]: { name: 'Sable' }, [clans[1]]: { name: 'Gleam' } }
      const fighters = heroes.slice(0, 32)
      fighters.forEach((hero, i) => (hero.clan = clans[i % 2]))
      const act = (p, action) => warAction(world, p, 'war:' + action, [], (err) => assert.fail(err))
      act(fighters[0], 'challenge:0:' + clans[1])
      act(fighters[1], 'accept:' + world.war.id)
      for (const p of fighters.slice(2)) act(p, 'rally:' + world.war.id)
      assert.equal(world.war.roster.length, fighters.length)
    }
    return { world, members, byId }
  }

  function profile(workload) {
    const room = fixture(workload)
    const { world, members } = room
    const inputs = {}
    const views = new Map()
    const slow = workload === 'slow-reset' && members.at(-1)
    const sim = [], shared = [], recipients = [], delivery = [], cycle = []
    let bytes = 0, packets = 0, resets = 0, skipped = 0, bases = 0, players = 0, enemies = 0, bolts = 0
    let tick = 0
    for (let frame = -warmup; frame < rounds; frame++) {
      // Skip one socket for two updates, change room and private gold while
      // blocked, then restart its delta baseline as the gateway would.
      const offset = (frame + warmup) % 10
      const blocked = slow && (offset === 1 || offset === 2) && frame + (3 - offset) < rounds
      if (blocked) {
        slow.rows = null
        slow.synced = false
        const hero = world.players[slow.id]
        if (offset === 1) place(hero, expeditionAt(hero.x) ? WAYPOINTS[0] : reeds[5])
        hero.gold++
      }
      const events = []
      const start = performance.now()
      for (let j = 0; j < 2; j++) {
        tick++
        for (const [i, peer] of members.entries()) {
          const a = i * 2.39 + tick / 20
          // Two leaders focus Vessa. The others cover the approach so the
          // same encounter can be profiled with either 2 or 1000 mages.
          acceptInput(peer, {
            x: Math.cos(a), z: Math.sin(a), cast: (i + tick) % 10 === 0 ? 0 : -1, seq: tick,
            auto: workload !== 'boss' || i < 2, ax: reeds[4].x, az: reeds[4].z,
          }, tick * 50)
          inputs[peer.id] = inputForStep(peer, tick * 50)
        }
        events.push(...step(world, inputs, 0.05))
      }
      const ready = performance.now()
      const send = realmBroadcast(room, events)
      const projected = performance.now()
      const messages = members.map((peer) => blocked && peer === slow ? null : withAck(peer, send(peer)))
      const sent = performance.now()
      if (frame >= 0) {
        sim.push(ready - start)
        shared.push(projected - ready)
        recipients.push(sent - projected)
        delivery.push(sent - ready)
        cycle.push(sent - start)
      }

      // Check every receiver outside the timed interval, including warmup.
      const groups = new Set()
      for (const [i, peer] of members.entries()) {
        const packet = messages[i]
        if (packet === null) {
          if (frame >= 0) skipped++
          continue
        }
        const msg = JSON.parse(packet)
        assert.equal(msg.ack, tick)
        assert.equal(msg.patch.v, 2)
        assert.equal(msg.patch.reset, !views.has(peer) || (peer === slow && offset === 3))
        decodeEffects(msg)
        const view = readState(views.get(peer), msg, peer.id)
        views.set(peer, view)
        assert.equal(view.online, size)
        assert.equal(view.time, world.time)
        const owner = view.players[peer.id]
        for (const field of ['x', 'z', 'hp', 'mp', 'gold']) assert.equal(owner[field], world.players[peer.id][field])
        const active = expeditionAt(owner.x)?.key
        for (const key of regionKeys) assert.equal(!!view[key], active === key)
        const visible = Object.values(view.players)
        for (const other of visible)
          if (other !== owner) assert.ok(!('gold' in other || 'weapons' in other || 'armors' in other))
        for (const drop of view.drops) assert.equal(drop.owner, peer.id)
        for (const event of msg.events) if (privateEvent.has(event.type)) assert.equal(event.id, peer.id)
        if (workload === 'boss') {
          assert.equal(view.selka.mill.phase, world.selka.mill.phase)
          const boss = selkaLord(world, 1)
          assert.ok(boss && view.enemies.some((e) => e.id === boss.id && e.hp === boss.hp))
        }
        if (workload === 'siege' && world.war.roster.includes(peer.id))
          for (const id of world.war.roster) assert.ok(view.players[id])
        if (frame < 0) continue
        groups.add(peer.rows.base)
        bytes += Buffer.byteLength(packet)
        packets++
        resets += Number(msg.patch.reset)
        players += visible.length
        enemies += view.enemies.length
        bolts += view.bolts.length
      }
      bases += groups.size
    }
    const outcome = createHash('sha256').update(JSON.stringify(world)).digest('hex')
    return {
      side, workload, size, rounds, warmup, packets, skipped, resets, bytes, Mbps: round(bytes * 80 / rounds / 1e6),
      meanBases: round(bases / rounds), viewersPerBase: round(packets / bases),
      visible: { players: round(players / packets), enemies: round(enemies / packets), bolts: round(bolts / packets) },
      simulationMs: times(sim), sharedMs: times(shared), recipientsMs: times(recipients),
      deliveryMs: times(delivery), cycleMs: times(cycle), outcome,
    }
  }

  for (const workload of workloads) console.log(JSON.stringify(profile(workload)))
}
