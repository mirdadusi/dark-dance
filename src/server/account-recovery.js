import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

// Keep this independent of IP admission, which also applies. Failed guesses
// from multiple networks cannot consume the player's ordinary sign-in budget.
export function recoveryBudget() {
  const attempts = new Map()
  return {
    allow(name, now) {
      for (const [key, record] of attempts) if (now >= record.until) attempts.delete(key)
      const current = attempts.get(name)
      if (current) return ++current.count <= 6
      if (attempts.size >= 4096) return false
      attempts.set(name, { count: 1, until: now + 60_000 })
      return true
    },
    clear: name => attempts.delete(name),
  }
}

// A 160-bit random secret, independent of the human password. Display groups
// for transcription. The only persisted representation is its SHA-256 digest.
const digest = value => createHash('sha256').update(value).digest()
export function matchesRecovery(value, profile) {
  const code = typeof value === 'string' ? value.replace(/[\s-]/g, '').toUpperCase() : ''
  const expected = profile?.recoveryHash
  const same = timingSafeEqual(digest(code), expected ? Buffer.from(expected, 'hex') : Buffer.alloc(32))
  return !!expected && same && /^[A-F0-9]{40}$/.test(code)
}

// The caller rechecks identity and proof after async password derivation. No
// yield between rotating both credentials, saving, and releasing the new code.
export function rotateRecovery(room, hash, credentials, checkpoint) {
  const account = room.accounts.get(hash)
  if (room.world.players[account.hero.id])
    return { error: 'Already playing. Sign out on your other device first.' }
  const code = randomBytes(20).toString('hex').toUpperCase()
  const previous = account.profile
  account.profile = { ...previous, ...credentials, recoveryHash: digest(code).toString('hex') }
  let saved = false
  try {
    saved = checkpoint(room)
  } finally {
    if (!saved) account.profile = previous
  }
  if (!saved) return { error: 'Could not save your account. Try again later.' }
  return { recovery: true, hash, reset: !!credentials, code: code.match(/.{5}/g).join('-') }
}
