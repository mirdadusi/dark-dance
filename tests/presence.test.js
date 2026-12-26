import test from 'node:test'
import assert from 'node:assert/strict'
import { playerPresence, visibleCompany } from '../src/client/presence.js'
import { createWorld, join, leave } from '../src/core/sim.js'
import { readState } from '../src/net/stream.js'
import { presence, retryFriends, sendFriends } from '../src/server/citizens.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { entrance } from '../src/world/places.js'

test('a friend behind the crypt door stays online without disclosing their destination', () => {
  const world = createWorld()
  world.publicRealm = true
  const byId = new Map()
  for (const [id, friend] of [['Alice', 'Bob'], ['Bob', 'Alice']]) {
    const hero = join(world, id, id)
    byId.set(id, { hero, profile: { friends: [friend], blocked: [], requests: [] } })
  }
  const room = { byId, world }
  let friend, view
  const peer = {
    id: 'Alice', room, packed: true,
    ws: { readyState: 1, bufferedAmount: 0, send(text) { friend = JSON.parse(text).friends[0] } },
  }
  const status = () => {
    const frame = JSON.parse(realmBroadcast(room, [])(peer))
    view = readState(view, frame, peer.id)
    return playerPresence(friend, view.players.Bob)
  }
  sendFriends(peer)
  assert.equal(status().online, true)
  assert.deepEqual(visibleCompany(view.players, 'Alice', []), [view.players.Bob])
  assert.deepEqual(visibleCompany(view.players, 'Alice', [{ id: 'Bob' }]), [])
  Object.assign(world.players.Bob, entrance(2))
  assert.deepEqual(status(), { online: true, label: 'Online' })
  assert.equal(view.players.Bob, undefined)
  assert.deepEqual(visibleCompany(view.players, 'Alice', []), [])
  assert.equal(view.online, 2)
  Object.assign(world.players.Alice, entrance(2))
  assert.deepEqual(status(), { online: true, label: 'Ashen Crypt' })
  leave(world, 'Bob')
  sendFriends(peer)
  assert.deepEqual(status(), { online: false, label: 'Offline' })
  assert.equal(view.online, 1)
})

test('a slow reader recovers current friend presence once without replaying past notices', () => {
  const players = { Alice: { name: 'Alice', level: 2 }, Bob: { name: 'Bob', level: 3 } }
  const byId = new Map(Object.entries(players).map(([id, hero]) => [
    id, { hero, profile: { friends: [id === 'Alice' ? 'Bob' : 'Alice'], blocked: [], requests: [] } },
  ]))
  const messages = []
  const peer = {
    id: 'Alice',
    ws: { readyState: 1, bufferedAmount: 0, send(text) { messages.push(JSON.parse(text)) } },
  }
  peer.room = { world: { players }, byId, members: [peer] }
  presence(peer.room, 'Bob')
  assert.equal(messages[0].friends[0].online, true)
  peer.ws.bufferedAmount = 256 * 1024
  sendFriends(peer, 'Privacy settings saved.')
  delete players.Bob
  presence(peer.room, 'Bob')
  assert.equal(peer.friendsPending, true)
  retryFriends(peer)
  assert.equal(messages.length, 1)
  assert.equal(peer.friendsPending, true)
  byId.get('Bob').hero.level = 4
  peer.ws.bufferedAmount = 0
  retryFriends(peer)
  retryFriends(peer)
  assert.equal(messages.length, 2)
  assert.equal(messages[1].friends[0].online, false)
  assert.equal(messages[1].friends[0].level, 4)
  assert.equal(messages[1].message, '')
  assert.equal(peer.friendsPending, false)

  peer.ws.bufferedAmount = 256 * 1024
  players.Bob = byId.get('Bob').hero
  presence(peer.room, 'Bob')
  assert.equal(peer.friendsPending, true)
  peer.ws.bufferedAmount = 0
  sendFriends(peer)
  retryFriends(peer)
  assert.equal(messages.length, 3)
  assert.equal(messages[2].friends[0].online, true)
})
