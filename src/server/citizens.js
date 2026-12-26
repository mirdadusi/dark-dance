import { pauseNotice, progressPending, waitForAdmission } from './progress-commit.js'
import { mageLook } from '../core/lineage.js'
// Public characters have a separate admission path. A party code, invite or
// private mage file can never authenticate a citizen of the shared world.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { join } from '../core/sim.js'
import { activeSlot, chooseCharacter, loginName, namePattern } from './characters.js'
import { acceptableContent, validSafety } from './moderation.js'
import { matchesRecovery, recoveryBudget, rotateRecovery } from './account-recovery.js'

export const PUBLIC_CODE = 'ashen-vale'
export const REALM_SIZE = 1000
export const MAX_ACCOUNTS = 2048
const derive = promisify(scrypt)
const settings = { N: 32768, r: 8, p: 3, maxmem: 48 * 1024 * 1024 }
const random = (length) => randomBytes(length).toString('hex')
const key = (pass, salt) => derive(pass, Buffer.from(salt, 'hex'), 32, settings)
const passwordOK = (pass) => typeof pass === 'string' && pass.trim().length >= 12 && pass.length <= 128
const lists = ['friends', 'requests', 'blocked']
const limit = 64
const defaults = { chat: 'all', invites: 'all' }
const visible = (choice) => ['all', 'friends', 'off'].includes(choice)
const validPrivacy = (privacy) => visible(privacy?.chat) && visible(privacy?.invites)
export function validProfile(profile, name) {
  return (
    namePattern.test(name) &&
    profile?.version === 1 &&
    (profile.privacy === undefined || validPrivacy(profile.privacy)) &&
    validSafety(profile) &&
    (profile.recoveryHash === undefined ||
      (typeof profile.recoveryHash === 'string' && /^[a-f0-9]{64}$/.test(profile.recoveryHash))) &&
    /^[a-f0-9]{32}$/.test(profile.salt) &&
    /^[a-f0-9]{64}$/.test(profile.verifier) &&
    lists.every(
      (list) =>
        Array.isArray(profile[list]) &&
        profile[list].length <= limit &&
        profile[list].every((id) => /^p[a-f0-9]{16}$/.test(id)),
    )
  )
}

export function indexCitizens(room) {
  room.byName = new Map()
  room.byId = new Map()
  for (const [hash, entry] of room.accounts) {
    for (const { hero } of [entry, ...(entry.bench ?? [])]) room.byName.set(hero.name.toLowerCase(), hash)
    room.byId.set(entry.hero.id, entry)
  }
}

export function admitCitizens(capacity = REALM_SIZE) {
  // Bound memory use without blocking combat, and rate-limit independently
  // from party invitations. Limit sign-ups by address, even after logout.
  const buckets = new Map()
  const recovery = recoveryBudget()
  let busy = 0
  function prune() {
    const now = Date.now()
    for (const [id, b] of buckets) if (b.until <= now) buckets.delete(id)
  }
  async function authenticate(room, peer, data, checkpoint) {
    const create = data.action === 'register'
    const deleting = data.action === 'delete'
    const reset = data.action === 'resetPassword'
    const recovering = reset || data.action === 'issueRecovery'
    // A connected player can only erase the account bound to this socket.
    const input = peer.room ? loginName(room.byId.get(peer.id)) : data.name
    const name = typeof input === 'string' ? input.trim() : ''
    if (!namePattern.test(name))
      return { error: 'Use 3–16 letters, numbers, underscores or dashes. Start with a letter.' }
    if (!create && !deleting && !recovering && data.action !== 'login')
      return { error: 'Choose Sign in or Create account.' }
    if (!passwordOK(data.password)) return { error: 'Choose a password with 12–128 characters.' }
    if (create && data.conduct !== true) return { error: 'Accept the rules of conduct to create an account.' }
    if (create && !acceptableContent(name)) return { error: 'Choose a different mage name.' }
    const now = Date.now()
    prune()
    if (!buckets.has(peer.ip) && buckets.size >= 4096) return { error: 'Please try later.' }
    const b = buckets.get(peer.ip) || { until: now + 3600_000, created: 0, tries: [] }
    buckets.set(peer.ip, b)
    b.tries = b.tries.filter((t) => now - t < 60_000)
    if (b.tries.length >= 12 || (create && b.created >= 6))
      return { error: 'Account limit reached. Try again later.' }
    b.tries.push(now)
    if (busy >= 3) return { error: 'Sign-in is busy. Please try again in a moment.' }
    const canonical = name.toLowerCase()
    if (recovering && !recovery.allow(canonical, now)) return { error: 'Please try later.' }
    const previous = room.byName.get(canonical)
    const prior = room.accounts.get(previous)?.profile
    const salt = reset ? random(16) : prior?.salt || random(16)
    let proof
    busy++
    try {
      proof = await key(data.password, salt)
    } finally {
      busy--
    }
    // A different gameplay save can begin during password derivation.
    // Wait with the original proof and recheck all mutable state below.
    if ((create || data.action === 'login') && progressPending(room) && !await waitForAdmission(room))
      return { error: pauseNotice, reason: 'saving' }
    if (peer.ws.readyState !== 1 || (peer.room && (!deleting || peer.hash !== previous)))
      return { error: 'Connection closed.' }
    // Authentication can finish during a pending gameplay write.
    if (progressPending(room)) return { error: pauseNotice, reason: 'saving' }
    // From here through checkpoint do not yield. A concurrent registration
    // or a second browser signing into the same character may have won.
    if (create && room.byName.has(canonical))
      return { error: 'That mage name is taken. Sign in or choose another.' }
    // Re-read by immutable account key after scrypt. Deletion or re-registration
    // under the same name must invalidate any in-flight proof.
    const account = room.accounts.get(previous)
    if (reset) {
      // Check the *current* digest, so at most one racing request can use
      // this code. Never publish the password proof before that check.
      if (!matchesRecovery(data.recoveryCode, account?.profile) || loginName(account).toLowerCase() !== canonical)
        return { error: 'Check your account name and recovery code.' }
      recovery.clear(canonical)
      return rotateRecovery(room, previous, { salt, verifier: proof.toString('hex') }, checkpoint)
    }
    if (
      !create &&
      (!account ||
        !timingSafeEqual(proof, Buffer.from(account.profile.verifier, 'hex')) ||
        loginName(account).toLowerCase() !== canonical)
    )
      return { error: 'Check your account name and password.' }
    if (deleting) return { deleting: true, hash: previous, id: account.hero.id }
    if (recovering) {
      if (prior !== account.profile) return { error: 'Sign in again.' }
      recovery.clear(canonical)
      return rotateRecovery(room, previous, null, checkpoint)
    }
    if (!create && account.profile.suspendedUntil > Date.now())
      return { error: 'This account has been temporarily suspended for a conduct violation.' }
    if (room.members.size >= capacity) return { error: 'The Ashen Vale is full. Try again soon.' }
    const { world } = room
    if (!create) {
      if (data.characters === true) {
        if (world.players[account.hero.id])
          return { error: 'Already playing. Sign out on your other device first.' }
        return { characters: true, hash: previous }
      }
      // Older bundles save the returned mage name as the next login. They
      // must always receive the original mage so that credential stays valid.
      const slot = data.characters === false ? activeSlot(account) : 0
      const result = chooseCharacter(room, previous, { action: 'enter', slot }, capacity, checkpoint)
      return result.retry ? { error: result.retry } : result
    }
    if (room.accounts.size >= MAX_ACCOUNTS || b.created >= 6)
      return { error: 'Registration is full. Try again later.' }
    const id = 'p' + random(8),
      hash = random(32)
    const hero = join(world, id, name, mageLook(data))
    const profile = {
      version: 1,
      salt,
      verifier: proof.toString('hex'),
      friends: [],
      requests: [],
      blocked: [],
    }
    const record = { hero, profile, cycle: world.cycle, drops: [] }
    room.accounts.set(hash, record)
    if (!checkpoint(room)) {
      room.accounts.delete(hash)
      delete world.players[id]
      return { error: 'Could not save your account. Try again later.' }
    }
    b.created++
    room.byName.set(canonical, hash)
    room.byId.set(id, record)
    return { id, hash }
  }
  return authenticate
}

const unavailable = ws => ws.readyState !== 1 || ws.bufferedAmount >= 256 * 1024

export function sendPeer(peer, data) {
  if (unavailable(peer.ws)) return false
  peer.ws.send(JSON.stringify(data))
  return true
}

export function sendFriends(peer, message = '') {
  if (unavailable(peer.ws)) {
    peer.friendsPending = true
    return
  }
  const { room, id } = peer
  const { profile } = room.byId.get(id)
  function person(key) {
    const p = room.world.players[key] || room.byId.get(key).hero
    return { id: key, name: p.name, online: Boolean(room.world.players[key]), level: p.level }
  }
  const sent = []
  for (const [key, record] of room.byId) if (record.profile.requests.includes(id)) sent.push(person(key))
  peer.friendsPending = !sendPeer(peer, {
    type: 'friends',
    friends: profile.friends.map(person),
    requests: profile.requests.map(person),
    blocked: profile.blocked.map(person),
    privacy: profile.privacy ?? defaults,
    sent,
    message,
  })
}

// Coalesce missed changes into one current roster on the next writable
// state. Never queue private notifications or keep an old profile snapshot.
export function retryFriends(peer) {
  if (peer.friendsPending && peer.room) sendFriends(peer)
}

export function presence(room, id) {
  for (const member of room.members) {
    const p = room.byId.get(member.id).profile
    if (member.id === id || p.friends.includes(id) || p.requests.includes(id)) sendFriends(member)
  }
}

export function hiddenFrom(room, id, target) {
  const a = room.byId.get(id),
    b = room.byId.get(target)
  return !a || !b || a.profile.blocked.includes(target) || b.profile.blocked.includes(id)
}

function accepts(profile, type, sender) {
  const choice = (profile.privacy ?? defaults)[type]
  return choice === 'all' || (choice === 'friends' && profile.friends.includes(sender))
}

export function acceptsInvite(room, sender, target) {
  return !hiddenFrom(room, sender, target) && accepts(room.byId.get(target).profile, 'invites', sender)
}

export function privacy(peer, data, checkpoint) {
  const { room, id } = peer
  const error = (message) => sendPeer(peer, { type: 'socialError', message })
  if (!validPrivacy(data)) return error('Choose who can chat and send invitations.')
  const p = room.byId.get(id).profile
  const { privacy, requests } = p
  if (privacy?.chat === data.chat && privacy.invites === data.invites)
    return sendFriends(peer, 'Privacy settings saved.')
  p.privacy = { chat: data.chat, invites: data.invites }
  if (data.invites !== 'all') p.requests = []
  if (!checkpoint(room)) {
    Object.assign(p, { privacy, requests })
    return error('Could not save your privacy settings.')
  }
  sendFriends(peer, 'Privacy settings saved.')
  if (requests !== p.requests)
    for (const other of room.members) if (requests.includes(other.id)) sendFriends(other)
}

export function friendship(peer, data, checkpoint) {
  const { room, id } = peer
  const error = (message) => sendPeer(peer, { type: 'socialError', message })
  const other =
    typeof data.name === 'string'
      ? room.accounts.get(room.byName.get(data.name.trim().toLowerCase()))
      : room.byId.get(data.id)
  if (!other || id === other.hero.id) return error('Choose another mage in this world.')
  const target = other.hero.id
  const a = room.byId.get(id).profile,
    b = other.profile
  const action = data.action
  if (action !== 'unblock' && action !== 'block' && hiddenFrom(room, id, target))
    return error('That mage is unavailable.')
  const old = [a, b].map((p) => Object.fromEntries(lists.map((k) => [k, [...p[k]]])))
  const remove = (p, list, who) => {
    p[list] = p[list].filter((v) => v !== who)
  }
  let message
  if (action === 'request') {
    if (!acceptsInvite(room, id, target)) return error('That mage is unavailable.')
    if (a.friends.includes(target) || a.requests.includes(target) || b.requests.includes(id))
      return error('You are already connected or have a pending request.')
    if (
      b.requests.length >= limit ||
      [...room.byId.values()].filter((r) => r.profile.requests.includes(id)).length >= limit
    )
      return error('Too many pending requests.')
    b.requests.push(id)
    message = 'Request sent to ' + other.hero.name + '.'
  } else if (action === 'accept' && a.requests.includes(target)) {
    if (a.friends.length >= limit || b.friends.length >= limit) return error('A friends list is full.')
    remove(a, 'requests', target)
    a.friends.push(target)
    b.friends.push(id)
    message = other.hero.name + ' is now a friend.'
  } else if (action === 'decline' && a.requests.includes(target)) {
    remove(a, 'requests', target)
    message = 'Request declined.'
  } else if (action === 'cancel' && b.requests.includes(id)) {
    remove(b, 'requests', id)
    message = 'Request withdrawn.'
  } else if ((action === 'remove' && a.friends.includes(target)) || action === 'block') {
    if (action === 'block') {
      if (a.blocked.length >= limit || a.blocked.includes(target)) return error('Cannot block this mage.')
      a.blocked.push(target)
    }
    for (const k of ['requests', 'friends']) {
      remove(a, k, target)
      remove(b, k, id)
    }
    message = action === 'block' ? 'Blocked chat and invitations.' : 'Friend removed.'
  } else if (action === 'unblock' && a.blocked.includes(target)) {
    remove(a, 'blocked', target)
    message = 'Mage unblocked.'
  } else return error('That request is no longer available.')
  if (!checkpoint(room)) {
    Object.assign(a, old[0])
    Object.assign(b, old[1])
    return error('Could not save this change.')
  }
  sendFriends(peer, message)
  const recipient = [...room.members].find((m) => m.id === target)
  if (recipient)
    sendFriends(recipient, action === 'request' ? room.world.players[id].name + ' wants to be friends.' : '')
  return target
}

// Only a submitted report can persist a message. The server keeps a small
// buffer per recipient so clients cannot fabricate evidence or read past chat.
export function chat(peer, data) {
  const { room, id } = peer
  const hero = room.world.players[id]
  const error = (message) => sendPeer(peer, { type: 'socialError', message })
  const channel = data.channel
  const { profile } = room.byId.get(id)
  if (profile.mutedUntil > Date.now())
    return error('Chat has been temporarily muted for a conduct violation.')
  if (profile.privacy?.chat === 'off') return error('Enable chat in privacy settings first.')
  if (channel !== 'world' && channel !== 'clan') return error('Choose World or Clan.')
  if (channel === 'clan' && !hero.clan) return error('Join a clan to use clan chat.')
  const text =
    typeof data.text === 'string'
      ? data.text
          .normalize('NFC')
          .replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')
          .trim()
      : ''
  if (!text || text.length > 200) return error('Enter 1–200 characters.')
  const at = Date.now()
  peer.recent = (peer.recent || []).filter((ts) => at - ts < 10_000)
  if (peer.recent.length >= 6) return error('Chat is moving too quickly. Wait a few seconds.')
  peer.recent.push(at)
  if (!acceptableContent(text)) return error('Keep chat respectful and free of links or contact details.')
  const message = {
    type: 'chat',
    messageId: random(12),
    channel,
    id,
    name: hero.name,
    at,
    text,
    clan: channel === 'clan' ? hero.clan : null,
  }
  for (const recipient of room.members) {
    if (channel === 'clan' && room.world.players[recipient.id].clan !== hero.clan) continue
    if (recipient.id === id) {
      sendPeer(recipient, message)
      continue
    }
    if (hiddenFrom(room, id, recipient.id) || !accepts(room.byId.get(recipient.id).profile, 'chat', id))
      continue
    if (!sendPeer(recipient, message)) continue
    recipient.received ??= []
    recipient.received.push(message)
    if (recipient.received.length > 150) recipient.received.shift()
  }
}
