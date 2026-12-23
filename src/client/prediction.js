import { advanceWalking } from '../core/sim.js'
import { isFighter } from '../core/siege.js'

// Rebuild only the local walking pose from a confirmed server sample and
// the unacknowledged stick history. Times on this side are monotonic ms.
export function motionPrediction() {
  let seq = 0, ack = 0, lead = 0, confirmed, base, correction, disabled = false
  const queue = []
  const pose = {}
  function clear() {
    queue.length = 0
    base = correction = confirmed = undefined
    lead = 0
  }
  function sent(input, now) {
    const id = ++seq
    if (!disabled) {
      queue.push({seq:id, x:input.x || 0, z:input.z || 0, at:now})
      if (queue.length > 32) queue.shift()
    }
    return id
  }
  function position(now) {
    if (!base || disabled || (!confirmed && !queue.length)) return
    // Freeze the bounded projected position on a stalled link. Falling
    // back to the last received coordinates here would visibly rewind.
    now = Math.min(now, base.received + 300)
    const {x,z,yaw,stamp,received} = base
    // Display the acknowledged jump on this same bounded local timeline.
    Object.assign(pose, {x,z,yaw,time:stamp+Math.max(0, now-received+lead)/1000})
    let cursor = Math.max(now - 300, Math.min(received - lead, queue[0]?.at ?? Infinity))
    const start = cursor
    function apply(input, until) {
      if (input && (input.x || input.z)) {
        const end = Math.min(input.at + 300, until)
        // Same collision projection and 25 ms substeps used at 20 Hz.
        while (cursor < end) {
          const next = Math.min(cursor + 25, end)
          advanceWalking(pose, input, (next - cursor) / 1000, stamp + (next - start) / 1000)
          cursor = next
        }
      }
      cursor = Math.max(cursor, until)
    }
    let previous = confirmed
    for (const command of queue) {
      apply(previous, Math.min(command.at, now))
      previous = command
    }
    apply(previous, now)
    if (correction) {
      const weight = Math.max(0, 1 - (now - received) / 85)
      pose.x += correction.x * weight
      pose.z += correction.z * weight
    }
    return pose
  }
  function snapshot(world, id, applied, now) {
    const p = world.players[id]
    const stamp = world.time
    if (!p || p.hp <= 0 || p.frozen > 0 || p.gust || world.won ||
        (p.duel?.starts > stamp) || (isFighter(world,p) && (world.war.prep || world.war.paused))) {
      clear()
      return
    }
    const {x,z,yaw} = p
    if (base && (base.id !== id || stamp < base.stamp || stamp - base.stamp > .3 ||
        (base.x - x) ** 2 + (base.z - z) ** 2 > 4)) clear()
    // Legacy hosts lack an acknowledgement. Fall back to interpolation.
    if (!applied && queue.length && now - queue[0].at > 300) {
      disabled = true
      clear()
    }
    const prior = position(now), oldX = prior?.x, oldZ = prior?.z
    if (Number.isSafeInteger(applied) && applied > ack && applied <= seq) {
      disabled = false
      ack = applied
      while (queue.length && queue[0].seq <= ack) confirmed = queue.shift()
      if (confirmed?.seq === ack) {
        const estimate = Math.min(120, Math.max(0, now - confirmed.at - 50) / 2)
        lead += (estimate - lead) * .35
      }
    }
    correction = undefined
    base = {id,x,z,yaw,stamp,received:now}
    if (prior) {
      const next = position(now)
      if (!next) return
      const dx = oldX - next.x, dz = oldZ - next.z
      if (dx * dx + dz * dz < 1) correction = {x:dx, z:dz}
    }
    // Return to the ordinary track once stopped and settled.
    if (!queue.length && confirmed && !confirmed.x && !confirmed.z &&
        (!correction || Math.abs(correction.x)+Math.abs(correction.z)<.001)) confirmed = undefined
  }
  return {sent, snapshot, position, clear}
}

// Only the opening gesture is speculative. Hold it before release until
// the server confirms the matching spell or rejects the sampled input.
export function castPreview() {
  let pending
  return {
    press(spell, now) { pending = {spell, start:now} },
    sent(spell, seq) {
      if (pending?.spell === spell && pending.seq == null) pending.seq = seq
    },
    receive(ack, events, id) {
      if (!pending) return
      const cast = events.find(e => e.id === id && e.type === 'cast' && e.spell === pending.spell)
      if (cast && pending.seq != null && (ack == null || ack >= pending.seq)) {
        cast.anticipatedAt = pending.start
        pending = undefined
      } else if (pending.seq != null && pending.seq <= ack) pending = undefined
    },
    read(now) {
      if (pending && now - pending.start > 350) pending = undefined
      return pending
    },
    cancelUnsent() { if (pending?.seq == null) pending = undefined },
    clear() { pending = undefined },
  }
}
