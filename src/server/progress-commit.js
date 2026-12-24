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

export function commitProgress(room, events, checkpoint) {
  if (room.blockedProgress) return false
  if (!hasCharacterChoice(events) && !events.some(requiresSave)) return true
  room.progressId = randomUUID()
  if (checkpoint(room)) return true
  // There is at most one unpublished result. Freeze the matching world too.
  // Never run gameplay a second time in order to retry storage.
  room.blockedProgress = events
  for (const peer of room.members) {
    peer.input = {}
    peer.actions.length = 0
    peer.pendingCast = peer.pendingSeq = undefined
    peer.pendingJump = false
    peer.lastInput = 0
  }
  return false
}

export function retryProgress(room, checkpoint) {
  const events = room.blockedProgress
  if (!events || !checkpoint(room)) return null
  room.blockedProgress = null
  return events
}
