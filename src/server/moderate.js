// Run only in a private terminal on the host. Never write the realm file from
// this process. The game applies queued decisions to its live state.
import { indexCitizens } from './citizens.js'
import { pruneSafety } from './moderation.js'
import { partyStore } from './party-store.js'
import { reviewInbox } from './review-inbox.js'

function run(action, id) {
  if (!['list', 'mute', 'suspend', 'dismiss', 'restore'].includes(action))
    throw new Error('Use list, mute CASE, suspend CASE, dismiss CASE or restore PLAYER.')
  const store = partyStore()
  const inbox = reviewInbox(store.directory)
  if (!inbox.existing()) throw new Error('No realm save here. Check VELTHRAIN_DATA_DIR or the legacy DARK_DANCE_DATA_DIR.')
  const room = store.realm()
  indexCitizens(room)
  pruneSafety(room)
  const pending = room.reports ?? []
  const active = []
  for (const [player, { hero, profile }] of room.byId) {
    const { mutedUntil, suspendedUntil } = profile
    if (mutedUntil || suspendedUntil) active.push({ player, name: hero.name, mutedUntil, suspendedUntil })
  }
  if (action === 'list') {
    // Whitelist the output. Do not copy credentials, social graphs or other
    // profile details into the moderation console or server logs.
    const cases = pending.map(({ id, at, target, reason, message }) => ({
      id, at, target, name: room.byId.get(target).hero.name, reason, message,
    }))
    return console.log(JSON.stringify({ cases, active }, null, 2))
  }
  if (action === 'restore' ? !active.some((r) => r.player === id) : !pending.some((r) => r.id === id))
    throw new Error('No matching case or active restriction. Run list again.')
  inbox.queue(action, id)
  console.log('Queued for the running game server. Run list again to verify.')
}

try {
  run(...process.argv.slice(2))
} catch (error) {
  console.error(error.code === 'EEXIST' ? 'A decision is pending. Wait for the game server.' : error.message)
  process.exitCode = 1
}
