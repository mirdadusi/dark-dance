import { finishNow } from '../slices.js'

// Keep a single unfinished rig across frames. The iterator owns temporary
// geometry, so release it when its actor disappears or the session changes.
export function approachingActor(milliseconds = 1, now = () => performance.now()) {
  let pending, seen, deadline, started
  function clear() {
    pending?.work.return()
    pending = null
  }
  return {
    begin() {
      seen = false
      started = 0
    },
    prepare(id, build, urgent) {
      const current = pending?.id === id
      if (urgent) {
        const job = current ? pending.work : build()
        if (current) pending = null
        return finishNow(job)
      }
      // Warm costumes can finish in a few steps. Share the deadline
      // across all arrivals, even on a coarse browser clock.
      if (started >= 4 || (pending && !current)) return
      if (!started) deadline = now() + milliseconds
      else if (now() >= deadline) return
      started++
      pending ??= { id, work: build() }
      seen = true
      do {
        const step = pending.work.next()
        if (step.done) {
          pending = null
          return step.value
        }
      } while (now() < deadline)
    },
    end() {
      if (!seen) clear()
    },
    clear,
  }
}
