import { randomUUID } from 'node:crypto'
import { hasCharacterChoice, isPuzzleHint, recordCharacterChoice } from '../core/progress.js'

// This boundary is shared by the public realm and private parties. A catch-up
// batch can award more than one item. Save its final state in a single write.
const durableEvents = new Set([
  'purchase', 'upgrade', 'claim', 'war', 'restart', 'gold', 'xp', 'loot', 'level', 'vigil',
  'wing', 'riftReward', 'spire', 'reborn', 'quest', 'seal', 'win', 'dungeon', 'hunt', 'hunted',
])
// Tideweave's healing animation shares the potion event without consuming one.
// A rift can enter cooldown after its last contributor falls.
function requiresSave(e) {
  if (e.type === 'quest' && isPuzzleHint(e)) return false
  return durableEvents.has(e.type) ||
    (e.type === 'potion' && !e.relic) ||
    (e.type === 'travel' && e.scroll != null) ||
    (e.type === 'rift' && e.stage === 'won')
}
const durableBatch = events => hasCharacterChoice(events) || events.some(requiresSave)

// Public play can get four steps ahead of the immutable image on disk.
// Keep the events behind the same publication fence as the updated heroes.
// Stop on the first new durable change so there can be only one follow-up.
export function advancePending(room, steps, simulate) {
  const pending = room.savingProgress
  if (!room.world.publicRealm || !pending || room.blockedProgress ||
      pending.paused || pending.followUp) return 0
  let taken = 0
  while (taken < steps && pending.advanced < 4) {
    const changes = simulate()
    appendProgress(pending.events, changes)
    taken++
    pending.advanced++
    if (durableBatch(changes)) {
      pending.followUp = true
      break
    }
  }
  return taken
}

export const pauseNotice = 'Play is paused while the server saves progress. Please wait.'

export const SAVE_MS = 3000
export function writeCheckpoint(room, save, trace, now = Date.now) {
  // A slow flush can outlast the entire retry interval. Start the next
  // interval on completion so neither outcome immediately schedules more I/O.
  try {
    save(room, trace)
  } finally {
    room.nextSave = now() + SAVE_MS
  }
}

// Catch-up can include an otherwise silent talent or mastery choice in any
// step. Keep its signal and the original event objects until commit.
export function appendProgress(batch, changes) {
  if (!batch) return changes
  if (hasCharacterChoice(changes)) recordCharacterChoice(batch)
  for (const event of changes) batch.push(event)
  return batch
}

export function progressPending(room) {
  return !!(room.savingProgress || room.blockedProgress)
}

// Only an ordinary short gameplay write may delay a new public login.
// Eight arrivals per batch bound the number of listeners even if the
// underlying disk promise never settles. Never follow a replacement batch.
export const PROGRESS_PAUSE_MS = 300
export async function waitForAdmission(room) {
  const pending = room.savingProgress
  if (!pending || room.blockedProgress || pending.paused) return false
  const deadline = pending.started + PROGRESS_PAUSE_MS
  const left = deadline - performance.now()
  if (!(left > 0) || pending.arrivals >= 8) return false
  pending.arrivals = (pending.arrivals ?? 0) + 1
  let timer
  try {
    const timeout = new Promise(resolve => {
      timer = setTimeout(resolve, Math.ceil(left), false)
    })
    const published = await Promise.race([pending.done, timeout])
    return published === true && !pending.paused && performance.now() < deadline && !progressPending(room)
  } finally {
    clearTimeout(timer)
  }
}

export function discardCommands(room) {
  for (const peer of room.members) {
    peer.input = {}
    peer.actions.length = 0
    peer.pendingCast = peer.pendingSeq = undefined
    peer.pendingJump = false
    peer.lastInput = 0
  }
}

// A synchronous result is useful to offline callers. A Promise never permits
// publication in the current tick. Its completion owns exactly one batch.
function attempt(room, events, checkpoint, settled) {
  const result = checkpoint(room)
  if (result === true) {
    room.blockedProgress = null
    return true
  }
  if (result && typeof result.then === 'function') {
    const pending = room.savingProgress = { started: performance.now(), steps: 0, events, advanced: 0 }
    const finish = (ok, error) => {
      if (room.savingProgress !== pending) return // superseded by shutdown
      room.savingProgress = null
      room.blockedProgress = ok ? null : events
      if (!ok) discardCommands(room)
      settled(ok ? events : null, error, pending)
      return ok
    }
    pending.done = Promise.resolve(result).then(published => {
      if (room.savingProgress !== pending || published !== true || !pending.followUp) return published
      // The first result is now recoverable by itself. The live world has
      // moved on, so its next change needs a distinct, ordered checkpoint.
      room.progressId = randomUUID()
      return checkpoint(room)
    }).then(published => finish(published === true), error => finish(false, error))
  } else {
    room.blockedProgress = events
    discardCommands(room)
  }
  return false
}

export function commitProgress(room, events, checkpoint, settled) {
  if (progressPending(room)) return false
  if (!durableBatch(events)) return true
  room.progressId = randomUUID()
  return attempt(room, events, checkpoint, settled)
}

export function retryProgress(room, checkpoint, settled) {
  const events = room.blockedProgress
  if (!events || room.savingProgress) return null
  return attempt(room, events, checkpoint, settled) ? events : null
}
