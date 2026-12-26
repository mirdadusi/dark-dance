// One process hosts persistent worlds. The simulation only sees online mages.
// The invitation code identifies a world. A private key identifies one mage.
import {
  advancePending, appendProgress, commitProgress, discardCommands, pauseNotice, progressPending,
  retryProgress, SAVE_MS, writeCheckpoint, PROGRESS_PAUSE_MS, waitForAdmission,
} from './server/progress-commit.js'
import { deliveryDue, realmClock, STEP_MS } from './server/realm-clock.js'
import { encounter, sceneZone } from './server/world-zones.js'
import { MageOwners } from './server/realm-ownership.js'
import { publicScope } from './server/region-stream.js'
import { streamFrame } from './net/stream.js'
import { realmBroadcast, privateEvent, publicMage, publicEnemy, publicBolt, visibleEffect, worldNews } from './server/realm-stream.js'
import { isIP } from 'node:net'
import { randomBytes } from 'node:crypto'
import { crossing } from './expeditions/expedition-actions.js'
import { trade, trading, checkTrades } from './server/trade.js'
import { WebSocket, WebSocketServer } from 'ws'
import { market, refreshMarket } from './server/market.js'
import { deleteAccount } from './server/account-deletion.js'
import { activeSlot, characterList, chooseCharacter, loginName } from './server/characters.js'
import { moderate, pruneSafety, reportPlayer } from './server/moderation.js'
import { reviewInbox } from './server/review-inbox.js'
import {
  acceptsInvite,
  hiddenFrom,
  admitCitizens,
  chat,
  friendship,
  indexCitizens,
  presence,
  privacy,
  PUBLIC_CODE,
  REALM_SIZE,
  retryFriends,
  sendPeer,
} from './server/citizens.js'
import { advanceTime, step } from './core/sim.js'
import { dueling, endDuel } from './core/arena.js'
import { partyView } from './net/hero-snapshot.js'
import { partyBroadcast } from './net/party-stream.js'
import { returnTickets } from './server/return-tickets.js'
import { acceptInput, inputForStep } from './server/realm-input.js'
import { canDeliver, MAX_BUFFER, sendState, sendWelcome } from './server/delivery-gateway.js'
import { commitClan, depart, enterParty, partyStore } from './server/party-store.js'

const ROOM_LIMIT = 24
const PARTY_SIZE = 8

function reject(ws, message, reason) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'error', message, reason }))
    ws.close(1008, message)
  }
}

function notice(ws, message) {
  if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < MAX_BUFFER) {
    ws.send(JSON.stringify({ type: 'notice', message }))
  }
}

// Encode the large battlefield once per tick. Clients merge their own
// inventory and drops into the map. Only equipped gear is public.
const outdoors = (a) => !sceneZone(a.x)
function battlefield(world, id) {
  const players = Object.create(null)
  const me = world.players[id]
  const zone = me ? sceneZone(me.x) : null
  const region = encounter(zone)
  const local = zone ? (a) => sceneZone(a.x) === zone : outdoors
  const all = Object.values(world.players)
  let count = 0
  for (const p of all) {
    if (!local(p)) continue
    if (me && all.length > 64 && (p.x - me.x) ** 2 + (p.z - me.z) ** 2 > 48 ** 2) continue
    if (me && count++ >= 64) break
    players[p.id] = publicMage(p)
  }
  return {
    ...publicScope(world, region),
    online: all.length,
    worldNews: worldNews(world.enemies),
    players,
    enemies: world.enemies.filter(local).map(publicEnemy),
    bolts: world.bolts.filter(local).map(publicBolt),
    drops: [],
    lootSeed: undefined,
  }
}

// Social preferences and trade sessions live outside the deterministic world.
// Check the original invite direction again on acceptance and after blocking.
function checkDuel(room, peer, input) {
  const { world } = room
  const p = world.players[peer.id]
  if (!p) return
  if (world.publicRealm && p.duel) {
    const other = p.duel.peer
    const blocked = dueling(p)
      ? hiddenFrom(room, p.id, other)
      : p.duel.phase === 'received' && !acceptsInvite(room, other, p.id)
    if (blocked) endDuel(world, p, [], '')
  }
  if (!input.action?.startsWith('duel:')) return
  const [, verb, arg] = input.action.split(':')
  if (verb === 'decline' || verb === 'yield') return
  const target = verb === 'ask' ? arg : verb === 'accept' ? p.duel?.peer : null
  let message
  if (verb === 'ask' && world.publicRealm && !acceptsInvite(room, p.id, target))
    message = 'Mage unavailable.'
  else if (trading(room, p.id) || (target && trading(room, target)))
    message = 'Finish trading before visiting the ring or duelling.'
  if (message) {
    input.action = undefined
    notice(peer.ws, message)
  }
}

function tick(room, now, steps, ops) {
  const start = ops?.simulation ? performance.now() : 0
  const trace = ops?.trace
  trace?.beginRoom(start)
  const inputs = Object.create(null)
  let events
  for (let i = 0; i < steps; i++) {
    for (const peer of room.members) {
      const input = inputForStep(peer, now)
      if (room.world.players[peer.id]?.duel || input.action?.startsWith('duel:')) checkDuel(room, peer, input)
      if (input.action && crossing(input.action) && trading(room, peer.id)) {
        input.action = undefined
        notice(peer.ws, 'Finish the trade before boarding or passing a gate.')
      }
      inputs[peer.id] = input
    }
    trace?.phase('inputsMs')
    const changes = step(room.world, inputs, STEP_MS / 1000, trace?.phase)
    events = appendProgress(events, changes)
    trace?.phase('eventsMs')
  }
  // Keep the reward checkpoint out of both room timings.
  ops?.simulation?.(performance.now() - start)
  return events
}

function deliver(room, events, steps, deadline, ops) {
  checkTrades(room)
  const shared = room.world.publicRealm
  // Keep the 20 Hz simulation clock during rush hour. Combine every pair
  // of frames, including one-shot input effects, for a 10 Hz network feed.
  const lateness = performance.now() - deadline
  if (shared && room.members.size > 128 && !deliveryDue(room, steps, lateness >= 0, lateness)) {
    room.pending = room.pending ? room.pending.concat(events) : events
    return
  }
  broadcast(room, events, ops)
}

function withoutPrivateEvents(events, id) {
  return events.filter(e => e.id !== id ||
    !(privateEvent.has(e.type) || e.type === 'level' || e.type === 'travel'))
}

function broadcast(room, events, ops) {
  const start = performance.now()
  const shared = room.world.publicRealm
  const visible = room.pending ? room.pending.concat(events) : events
  room.pending = null
  room.pendingSteps = 0
  let modern, party
  let view, frame, packet
  let separated
  for (const peer of room.members) {
    if (!canDeliver(peer, start, ops)) continue
    if (!shared) {
      party ??= partyBroadcast(room, events)
      sendState(peer, party(peer), ops)
      continue
    }
    modern ??= realmBroadcast(room, visible)
    if (peer.stream === 2) sendState(peer, modern(peer), ops)
    else if (room.members.size > 64 || (separated ??= Object.values(room.world.players).some(p => sceneZone(p.x)))) {
      peer.synced = false
      sendState(peer, modern(peer, true), ops)
    } else {
      // Only older clients negotiate the original full-map stream.
      if (!view) {
        view = battlefield(room.world)
        frame = streamFrame(view, room.priorRows)
        room.priorRows = frame.next
      }
      const personal = {
        type: 'state',
        hero: room.world.players[peer.id],
        drops: room.world.drops.filter((d) => d.owner === peer.id),
        events: visible.filter((e) =>
          privateEvent.has(e.type) ? e.id === peer.id : (e.type === 'level' && e.id === peer.id) || visibleEffect(e, outdoors),
        ),
      }
      const suffix =
        peer.stream && peer.synced
          ? ',"patch":' + frame.patch
          : ',"world":' + (packet ??= JSON.stringify(view))
      peer.synced = true
      sendState(peer, JSON.stringify(personal).slice(0, -1) + suffix + '}', ops)
    }
    if (peer.friendsPending) retryFriends(peer)
  }
  ops?.broadcast?.(performance.now() - start)
}

export function attachRooms(
  httpServer,
  { dataDir, hostKey, getOrigin, published, trustProxy = false, capacity = REALM_SIZE, ops, store } = {},
) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > REALM_SIZE)
    throw new RangeError('VELTHRAIN_REALM_SIZE must be an integer between 1 and ' + REALM_SIZE)
  store ??= partyStore(dataDir)
  const inbox = reviewInbox(store.directory)
  const rooms = new Map(),
    attempts = new Map()
  const createTimes = new Map()
  const authenticate = admitCitizens(capacity)
  const returns = returnTickets()
  const choosing = new Set()
  const realmEnabled = !hostKey && (!!published || !trustProxy)
  let realm, server, clock, timer, reviews, heartbeat
  let stopped = false, restoreFailed = false
  httpServer.realmStatus = () => ({
    available: !!server && !stopped && realmEnabled && !restoreFailed && !realm?.blockedProgress,
    online: realm?.members.size || 0,
    capacity,
  })
  // Public clients opt into pre-encoded local frames. Disable websocket
  // compression negotiation here to avoid thousands of zlib contexts.
  function publicTransport(request) {
    if (request.url === '/party?stream=2') delete request.headers['sec-websocket-extensions']
  }

  // Keep unsaved rooms in memory for retries on transient disk failures.
  function saveFailed(room, error) {
    if (!room.failed) {
      console.error('Velthrain could not save a party:', error.code || error.message)
      for (const { ws } of room.members) notice(ws, 'Server save failed. Retrying shortly.')
    }
    room.failed = true
    return false
  }
  function saved(room) {
    if (room.failed) for (const { ws } of room.members) notice(ws, 'Server progress saved.')
    room.failed = false
    if (!room.members.size && !room.world.publicRealm && !room.departures) rooms.delete(room.code)
    return true
  }
  // Transactions, admission, final disconnect and shutdown are barriers.
  // Never publish a success acknowledgement before the commit reaches disk.
  function checkpoint(room) {
    // The last public account can be deleted. Replace the old checkpoint
    // with an empty roster so that restarting cannot resurrect it.
    if (!room.accounts.size && !room.world.publicRealm) {
      room.nextSave = Date.now() + SAVE_MS
      return false
    }
    const trace = ops ? { start: performance.now(), gameplay: false } : undefined
    try {
      writeCheckpoint(room, store.save, trace)
    } catch (error) {
      ops?.save(room.code, 'barrier', performance.now() - trace.start, false, trace)
      return saveFailed(room, error)
    }
    ops?.save(room.code, 'barrier', performance.now() - trace.start, true, trace)
    return saved(room)
  }

  // Neither a slow disk nor an attempted retry can suspend the host loop.
  // Only the room whose result is unpublished must wait for this Promise.
  function publishProgress(room, events, steps, deadline) {
    const write = async () => {
      const trace = ops ? { start: performance.now(), gameplay: true } : undefined
      let ok = false
      try {
        ok = await store.commitProgress(room, trace)
        return ok
      } finally {
        if (!stopped) ops?.save(room.code, 'progress', performance.now() - trace.start, ok === true, trace)
      }
    }
    const settled = (committed, error, pending) => {
      room.nextSave = Date.now() + SAVE_MS
      if (!committed) {
        saveFailed(room, error ?? Error('Gameplay write superseded'))
        if (!pending.paused) for (const { ws } of room.members) notice(ws, pauseNotice)
        return
      }
      if (pending.paused && !room.failed)
        for (const { ws } of room.members) notice(ws, 'Server progress saved.')
      saved(room)
      if (room.departures) {
        for (const id of room.departures) {
          if (room === realm) presence(room, id)
          committed = withoutPrivateEvents(committed, id)
        }
        room.departures = null
        if (!room.members.size) return backgroundSave(room)
        room.nextSave = Date.now() + 150
      }
      if (!room.members.size) return
      if (!pending.paused) room.debt = Math.min(4, (room.debt || 0) + pending.steps)
      if (!steps || pending.paused || pending.advanced) {
        checkTrades(room)
        broadcast(room, committed, ops)
      } else {
        deliver(room, committed, steps, deadline, ops)
      }
      for (const resume of pending.deferred ?? []) resume()
    }
    if (!events) retryProgress(room, write, settled)
    else if (commitProgress(room, events, write, settled)) deliver(room, events, steps, deadline, ops)
  }
  const scheduled = new WeakMap()
  function backgroundSave(room) {
    room.nextSave = Date.now() + SAVE_MS
    const start = performance.now()
    const pending = store.schedule(room, { gameplayOnly: true })
    if (scheduled.get(room) === pending) return
    scheduled.set(room, pending)
    pending.then(
      published => {
        if (!published || stopped) return
        ops?.save(room.code, 'background', performance.now() - start, true)
        saved(room)
      },
      error => {
        if (stopped) return
        ops?.save(room.code, 'background', performance.now() - start, false)
        saveFailed(room, error)
      },
    )
  }

  function openRealm() {
    if (realm) return
    const candidate = store.realm()
    candidate.members = new MageOwners()
    indexCitizens(candidate)
    const changed = pruneSafety(candidate)
    candidate.at = Date.now()
    candidate.nextSave = candidate.at + SAVE_MS
    realm = candidate
    rooms.set(PUBLIC_CODE, realm)
    if (changed) checkpoint(realm)
  }

  async function enterRealm(peer, data) {
    const { ws } = peer
    if (!realmEnabled || !peer.safeOrigin) return reject(ws, 'Join the Ashen Vale on inspaired.tech.')
    if (restoreFailed) return reject(ws, 'The shared world could not be opened. Try again later.')
    openRealm()
    if (progressPending(realm)) {
      if ((data.action !== 'login' && data.action !== 'register') || !await waitForAdmission(realm))
        return reject(ws, pauseNotice, 'saving')
      if (stopped || ws.readyState !== WebSocket.OPEN) return
      if (progressPending(realm)) return reject(ws, pauseNotice, 'saving')
    }
    const accountOnly = ['delete', 'issueRecovery', 'resetPassword'].includes(data.action)
    if (!accountOnly && data.stream !== 2 && realm.members.size >= 64)
      return reject(ws, 'Refresh the game to join a busy realm.')
    const result = await authenticate(realm, peer, data, checkpoint)
    // A previous password may still have an authenticated roster on another
    // device. Revoke those choices even if the resetting client disconnected.
    if (result.recovery && result.reset) {
      returns.revoke(result.hash)
      for (const pending of choosing)
        if (pending.choice.hash === result.hash) reject(pending.ws, 'Sign in again.')
    }
    if (ws.readyState !== WebSocket.OPEN) return
    const fail = (message) =>
      peer.room ? sendPeer(peer, { type: 'socialError', message }) : reject(ws, message, result.reason)
    if (result.error) return fail(result.error)
    const { hash } = result
    if (result.recovery) {
      ws.send(JSON.stringify({ type: 'recovery', code: result.code, reset: result.reset }), { compress: false })
      ws.close(1000)
      return
    }
    if (result.deleting) {
      const signedIn = !!peer.room
      if (!deleteAccount(realm, hash, checkpoint))
        return fail('Could not delete the account. Try again later.')
      returns.revoke(hash)
      // A roster picker is authenticated but has no in-world player to
      // disconnect. Close these sockets too, only after the save succeeds.
      for (const pending of choosing) {
        if (pending.choice.hash !== hash || pending.ws.readyState !== WebSocket.OPEN) continue
        pending.ws.send(JSON.stringify({ type: 'accountDeleted' }))
        pending.ws.close(1000)
      }
      // deleteAccount already notified and closed the signed-in socket.
      if (!signedIn) {
        ws.send(JSON.stringify({ type: 'accountDeleted' }))
        ws.close(1000)
      }
      return
    }
    if (result.characters) {
      // The socket holds the proof. Neither the password nor a bearer token
      // is needed for selection, and a pending choice takes no world slot.
      peer.choice = { hash, stream: data.stream, packed: data.packed, reconnect: data.reconnect }
      choosing.add(peer)
      peer.choiceTimeout = setTimeout(
        () => reject(ws, 'Character selection expired. Sign in again.'),
        180_000,
      ).unref()
      return sendPeer(peer, characterList(realm.accounts.get(hash)))
    }
    welcomeCitizen(peer, result, data)
  }

  function welcomeCitizen(peer, { id, hash }, data) {
    const { ws } = peer
    const account = realm.accounts.get(hash)
    const accountName = loginName(account)
    const characterSlot = activeSlot(account)
    peer.id = id
    if (!realm.members.claim(peer)) return reject(ws, 'This mage is already playing.')
    const ticket = returns.issue(hash, characterSlot, data.stream === 2 && data.reconnect === 1)
    Object.assign(peer, {
      room: realm,
      hash,
      packed: data.stream === 2 && data.packed === 1,
      stream: data.stream === 2 ? 2 : data.stream === 1,
    })
    const world = battlefield(realm.world, id)
    world.players[id] = realm.world.players[id]
    world.drops = realm.world.drops.filter((d) => d.owner === id)
    const packet = JSON.stringify({ type: 'welcome', code: PUBLIC_CODE, id, world, capacity, accountName, characterSlot, ticket })
    if (!sendWelcome(peer, packet)) return
    presence(realm, id)
  }

  function resumeCitizen(peer, data) {
    const { ws } = peer
    if (!realmEnabled || !peer.safeOrigin || !realm) return reject(ws, 'Sign in again.')
    if (progressPending(realm)) return reject(ws, pauseNotice, 'saving')
    const ticket = returns.take(data.ticket)
    if (ticket?.busy) return reject(ws, 'Sign in again.', 'inUse')
    const account = ticket && realm.accounts.get(ticket.hash)
    if (!account || activeSlot(account) !== ticket.slot) return reject(ws, 'Sign in again.')
    // Admission rechecks suspension, capacity and exclusive ownership. A
    // reconnect cannot create a character, select a slot or issue an order.
    const result = chooseCharacter(realm, ticket.hash, { action: 'enter', slot: ticket.slot }, capacity, checkpoint)
    if (result.error || result.retry) return reject(ws, result.error || 'Sign in again.')
    ops?.reconnect()
    welcomeCitizen(peer, result, { stream: 2, packed: 1, reconnect: 1 })
  }

  function enter(peer, data, budget) {
    const { ws } = peer
    if (typeof data.code !== 'string' && data.code != null) return reject(ws, 'Invalid party code.')
    const code = (data.code || '').trim().toUpperCase()
    if (code && !/^[A-Z]{5}$/.test(code)) return reject(ws, 'Party not found. Check the five-letter code.')
    let room = rooms.get(code)
    if (!room) {
      if (rooms.size >= ROOM_LIMIT + Number(!!realm))
        return reject(ws, 'All parties are busy. Try again later.')
      if (!code && hostKey && data.hostKey !== hostKey)
        return reject(ws, 'Only the host can create a world here. Open an invitation to join.')
      if (!code && data.token != null) return reject(ws, 'A saved mage needs a party code.', 'invalidToken')
      if (!code && published) {
        const times = (createTimes.get(peer.ip) || []).filter((ts) => Date.now() - ts < 3600_000)
        if (times.length >= 6 || (createTimes.size >= 4096 && !createTimes.has(peer.ip)))
          return reject(ws, 'World creation limit reached. Resume a world or open a friend’s invitation.')
        times.push(Date.now())
        createTimes.set(peer.ip, times)
      }
      if (!code && ++budget.creates > 8) return reject(ws, 'Too many new parties. Try again later.')
      try {
        room = code ? store.read(code) : store.create()
      } catch {
        return reject(ws, 'This party save could not be opened. Contact the host.')
      }
      if (!room && code) return reject(ws, 'Party not found. Check the five-letter code.')
      if (!room) return reject(ws, 'No room for new worlds. Ask the host for space.')
      if (!code && (hostKey || peer.privateInvite)) room.invite = randomBytes(32).toString('base64url')
      room.members = new MageOwners()
      room.nextSave = Date.now() + SAVE_MS
    }

    if (code && room.invite && data.token == null && data.invite !== room.invite)
      return reject(ws, 'Open the full invitation link from a friend to join this private world.')
    if (progressPending(room)) return reject(ws, pauseNotice, 'saving')
    const result = enterParty(room, data, room.members.size >= PARTY_SIZE)
    if (result.error) return reject(ws, result.error, result.reason)
    const { id, hash, token } = result
    // Do not hand out an identity that hasn't reached disk.
    if (result.fresh && !checkpoint(room)) {
      room.accounts.delete(hash)
      delete room.world.players[id]
      return reject(ws, 'The server could not save a new mage. Try again later.')
    }
    peer.id = id
    if (!room.members.claim(peer)) return reject(ws, 'This mage is already playing.', 'inUse')
    peer.room = room
    peer.hash = hash
    peer.partyStream = data.partyStream === 3 ? 3 : 0
    rooms.set(room.code, room)
    sendWelcome(
      peer,
      JSON.stringify({
        type: 'welcome',
        code: room.code,
        id,
        token,
        world: partyView(room.world, id),
        invite: room.invite,
        publicOrigin: getOrigin?.(),
        capacity: PARTY_SIZE,
      }),
    )
  }

  function connect(ws, request) {
    ws.on('error', () => ws.terminate())
    if (server.clients.size > ROOM_LIMIT * PARTY_SIZE + capacity + 12) return reject(ws, 'Server is busy.')
    const { origin, host } = request.headers
    if (
      (published && origin !== published.origin) ||
      (origin && origin !== 'http://' + host && origin !== 'https://' + host)
    ) {
      return reject(ws, 'Open the game from this server.')
    }
    // Only the loopback proxy explicitly configured to overwrite this header
    // can supply the limiter address. Direct connections use the socket peer.
    const remote = request.socket.remoteAddress
    const ipHeader = request.headers['x-real-ip']
    const ip =
      trustProxy &&
      (remote === '127.0.0.1' || remote === '::1') &&
      typeof ipHeader === 'string' &&
      isIP(ipHeader)
        ? ipHeader
        : remote
    let budget = attempts.get(ip)
    if (!budget || budget.until <= Date.now()) {
      if (!budget && attempts.size >= 4096) return reject(ws, 'Server is busy.')
      budget = { joins: 0, creates: 0, until: Date.now() + 30000 }
      attempts.set(ip, budget)
    }
    if (++budget.joins > 60) return reject(ws, 'Too many connections. Try again later.')

    const peer = {
      ws,
      ip,
      safeOrigin:
        !!published ||
        (['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(remote) &&
          /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(origin)),
      privateInvite: origin?.startsWith('https://'),
      room: null,
      input: {},
      actions: [],
      lastInput: 0,
    }
    const deadline = setTimeout(() => {
      if (!peer.room) reject(ws, 'Join timed out.')
    }, 8000).unref()
    let windowStart = Date.now(),
      packets = 0,
      changes = 0
    ws.alive = true
    ws.on('pong', () => {
      ws.alive = true
    })
    ws.on('message', (buffer, binary) => {
      if (ws.readyState !== WebSocket.OPEN) return
      if (Date.now() - windowStart >= 1000) {
        windowStart = Date.now()
        packets = changes = 0
      }
      if (++packets > 90) return reject(ws, 'Too many input messages.')
      if (binary) return reject(ws, 'Expected JSON.')
      let data
      try {
        data = JSON.parse(buffer.toString())
      } catch {
        return reject(ws, 'Invalid JSON.')
      }
      if (peer.authorizing) return reject(ws, 'Sign in once.')
      const room = peer.room
      const pending = room?.savingProgress
      if (room?.blockedProgress || pending?.paused) {
        if (data?.type !== 'input' && ++changes === 1) notice(ws, pauseNotice)
        return
      }
      if (pending && data?.type !== 'input') {
        // Keep short menu interactions in arrival order. Never run one
        // against a hero whose reward is still waiting for storage.
        const counts = pending.counts ??= new Map()
        const count = counts.get(peer) ?? 0
        if (count >= 8) return notice(ws, pauseNotice)
        counts.set(peer, count + 1)
        const deferred = pending.deferred ??= []
        deferred.push(() => {
          if (peer.room === room && room.members.has(peer) && ws.readyState === WebSocket.OPEN) handle(data)
        })
        return
      }
      if (peer.choice && data?.type === 'character' && progressPending(realm)) {
        const choice = peer.choice
        peer.authorizing = true
        waitForAdmission(realm).then(ok => {
          peer.authorizing = false
          if (stopped || ws.readyState !== WebSocket.OPEN || peer.choice !== choice) return
          if (!ok) return reject(ws, pauseNotice, 'saving')
          handle(data)
        }).catch(() => reject(ws, 'Sign in again.'))
        return
      }
      handle(data)
    })
    function handle(data) {
      if (peer.room && !peer.room.members.has(peer)) return
      if (peer.choice) {
        if (progressPending(realm)) return reject(ws, pauseNotice, 'saving')
        if (data?.type !== 'character' || ++changes > 5) return reject(ws, 'Choose one character at a time.')
        const choice = peer.choice
        if (choice.stream !== 2 && realm.members.size >= 64)
          return reject(ws, 'Refresh the game to join a busy realm.')
        const result = chooseCharacter(realm, choice.hash, data, capacity, checkpoint)
        if (result.error) return reject(ws, result.error)
        if (result.retry) return sendPeer(peer, characterList(realm.accounts.get(choice.hash), result.retry))
        clearTimeout(peer.choiceTimeout)
        choosing.delete(peer)
        delete peer.choice
        welcomeCitizen(peer, result, choice)
      } else if (data?.type === 'account' && !peer.room) {
        peer.authorizing = true
        enterRealm(peer, data)
          .catch(() => reject(ws, 'The shared world could not be opened. Try again later.'))
          .finally(() => {
            peer.authorizing = false
            clearTimeout(deadline)
          })
      } else if (data?.type === 'resume' && !peer.room) {
        clearTimeout(deadline)
        resumeCitizen(peer, data)
      } else if (data?.type === 'join' && !peer.room) {
        clearTimeout(deadline)
        enter(peer, data, budget)
      } else if (data?.type === 'input' && peer.room) {
        acceptInput(peer, data)
      } else if (data?.type === 'deleteAccount' && peer.room?.world.publicRealm) {
        if (peer.deleting) return
        // Keep ordinary gameplay packets flowing while deriving the proof.
        peer.deleting = true
        enterRealm(peer, { action: 'delete', password: data.password })
          .catch(() => sendPeer(peer, { type: 'socialError', message: 'Could not delete the account.' }))
          .finally(() => {
            peer.deleting = false
          })
      } else if (data?.type === 'market' && peer.room?.world.publicRealm) {
        if (++changes > 12)
          return sendPeer(peer, { type: 'market', message: 'Slow down before the next change.' })
        market(peer.room, peer.id, data, checkpoint)
      } else if (data?.type === 'friends' && peer.room?.world.publicRealm) {
        if (++changes > 5)
          return sendPeer(peer, { type: 'socialError', message: 'Wait before changing friends again.' })
        const target = friendship(peer, data, checkpoint)
        if (typeof target !== 'string') return
        checkTrades(peer.room)
        if (data.action === 'block' || data.action === 'unblock') refreshMarket(peer.room, [peer.id, target])
      } else if ((data?.type === 'privacy' || data?.type === 'report') && peer.room?.world.publicRealm) {
        if (++changes > 8)
          return sendPeer(peer, { type: 'socialError', message: 'Wait a moment and try again.' })
        if (data.type === 'report') sendPeer(peer, reportPlayer(peer, data, checkpoint))
        else {
          privacy(peer, data, checkpoint)
          checkTrades(peer.room)
        }
      } else if (data?.type === 'chat' && peer.room?.world.publicRealm) {
        if (++changes > 8) return
        chat(peer, data)
      } else if (data?.type === 'trade' && peer.room) {
        if (++changes > 12) return notice(ws, 'Slow down before the next trade change.')
        trade(peer.room, peer.id, data, checkpoint)
      } else if (data?.type === 'clan' && peer.room) {
        if (++changes > 6) return notice(ws, 'Slow down before another clan change.')
        notice(ws, commitClan(peer.room, peer.id, data, checkpoint))
      } else reject(ws, 'Unexpected party message.')
    }
    ws.on('close', (code) => {
      clearTimeout(deadline)
      clearTimeout(peer.choiceTimeout)
      choosing.delete(peer)
      const room = peer.room
      if (!room?.members.delete(peer)) return
      peer.room = null
      ops?.disconnect(code)
      if (room.world.publicRealm) returns.release(peer.hash, code)
      depart(room, peer.id, peer.hash)
      // A new connection or character using the same account receives a
      // complete welcome. Do not send it the last session's reward popups.
      if (room.pending) room.pending = withoutPrivateEvents(room.pending, peer.id)
      if (!room.members.size) {
        room.pending = null
        room.pendingSteps = 0
      }
      if (progressPending(room)) {
        room.departures ??= new Set()
        room.departures.add(peer.id)
        room.nextSave = Math.min(room.nextSave, Date.now() + 150)
        return
      }
      if (room.world.publicRealm) presence(room, peer.id)
      checkTrades(room)
      // Collapse mass disconnects into a single atomic checkpoint. Always
      // save synchronously when the final player leaves.
      if (room.world.publicRealm && room.members.size > 32)
        room.nextSave = Math.min(room.nextSave, Date.now() + 150)
      else checkpoint(room)
    })
  }

  function simulate() {
    const { steps, deadline } = clock(performance.now())
    if (steps) update(steps, deadline)
    timer = setTimeout(simulate, Math.max(1, Math.ceil(deadline - performance.now()))).unref()
  }
  function update(steps, deadline) {
    const start = performance.now()
    ops?.beginTick?.(start)
    const now = Date.now()
    for (const room of rooms.values()) {
      if (progressPending(room)) {
        if (room === realm) room.at = now
        const pending = room.savingProgress
        if (pending) {
          if (!pending.paused && performance.now() - pending.started >= PROGRESS_PAUSE_MS) {
            pending.paused = true
            pending.deferred = pending.counts = null
            discardCommands(room)
            if (!room.blockedProgress) for (const { ws } of room.members) notice(ws, pauseNotice)
          }
          if (!pending.paused) {
            const advanced = room.members.size
              ? advancePending(room, steps, () => tick(room, now, 1, ops)) : 0
            pending.steps = Math.min(pending.steps + steps - advanced, 4)
          }
        } else if (now >= room.nextSave) publishProgress(room)
        continue
      }
      if (room === realm) {
        if (!room.members.size && (!room.failed || !room.accounts.size)) {
          room.pendingSteps = 0
          room.pending = room.visibleCells = room.spatialRows = room.globalRows = room.priorRows = null
          if (now - room.at >= 1000) {
            const seconds = (now - room.at) / 1000
            advanceTime(room.world, seconds)
            if (room.world.war?.phase === 'challenge') {
              room.world.war.remaining -= seconds
              if (room.world.war.remaining <= 0) room.world.war = null
            }
            room.at = now
          }
          continue
        }
        room.at = now
      }
      if (room.members.size) {
        const due = steps + (room.debt || 0)
        const batch = Math.min(4, due)
        room.debt = due - batch
        publishProgress(room, tick(room, now, batch, ops), batch, deadline)
      }
      if (!progressPending(room) && now >= room.nextSave) {
        if (room.members.size) backgroundSave(room)
        else checkpoint(room)
      }
    }
    if (ops) {
      const end = performance.now()
      ops.tick(steps, end - start, Math.max(0, end - deadline))
    }
  }
  // Owner decisions arrive through the private directory only. Keep the
  // queue moving and expire old evidence even while all mages are offline.
  let nextPrune = 0,
    reviewFailed = false
  function review() {
    if (!realm || progressPending(realm)) return
    try {
      if (Date.now() >= nextPrune) {
        nextPrune = Date.now() + 60_000
        if (pruneSafety(realm)) checkpoint(realm)
      }
      inbox.drain((decision) => {
        const result = moderate(realm, decision, checkpoint)
        if (!result) return false
        const peer = realm.members.get(result.target)
        if (peer && result.action === 'suspend') reject(peer.ws, 'Account suspended for a conduct violation.')
        if (peer && result.action === 'mute')
          notice(peer.ws, 'Chat muted for 24 hours for a conduct violation.')
        if (peer && result.action === 'restore') notice(peer.ws, 'Conduct restrictions removed.')
        return true
      })
      reviewFailed = false
    } catch (error) {
      if (!reviewFailed) console.error('Velthrain could not process moderation decisions.', error.code || '')
      reviewFailed = true
    }
  }
  function ping() {
    returns.prune()
    for (const [ip, budget] of attempts) if (budget.until <= Date.now()) attempts.delete(ip)
    for (const [ip, times] of createTimes) if (Date.now() - times.at(-1) >= 3600_000) createTimes.delete(ip)
    for (const ws of server.clients) {
      if (!ws.alive) ws.terminate()
      else if (ws.readyState === WebSocket.OPEN) {
        ws.alive = false
        ws.ping()
      }
    }
  }

  // Wait for ownership of the port. A rejected second launch must never
  // open, moderate or checkpoint the running server's world.
  function start() {
    if (stopped) return
    if (realmEnabled && inbox.existing()) {
      try {
        openRealm()
      } catch (error) {
        restoreFailed = true
        console.error('Public save could not be restored. Check the save before restarting.', error.code || '')
      }
    }
    httpServer.prependListener('upgrade', publicTransport)
    server = new WebSocketServer({
      server: httpServer,
      path: '/party',
      maxPayload: 4096,
      // Context takeover compresses repeated snapshots without a custom delta protocol.
      perMessageDeflate: { clientNoContextTakeover: true, zlibDeflateOptions: { level: 2 } },
    })
    server.on('connection', connect)
    clock = realmClock(performance.now())
    timer = setTimeout(simulate, STEP_MS).unref()
    reviews = setInterval(review, 1000).unref()
    heartbeat = setInterval(ping, 15000).unref()
  }

  function cleanup() {
    if (stopped) return
    stopped = true
    httpServer.off('listening', start)
    httpServer.off('close', cleanup)
    if (!server) return
    clearTimeout(timer)
    clearInterval(reviews)
    clearInterval(heartbeat)
    httpServer.off('upgrade', publicTransport)
    for (const room of rooms.values()) {
      // Snapshot online mages together. A delayed close callback must not
      // overwrite a checkpoint restored by the next server process.
      for (const peer of room.members) peer.room = null
      room.savingProgress = null
      if (room.accounts.size) checkpoint(room)
    }
    for (const ws of server.clients) ws.terminate()
    server.close()
    rooms.clear()
  }
  httpServer.once('close', cleanup)
  if (httpServer.listening) start()
  else httpServer.prependOnceListener('listening', start)
  return cleanup
}
