import { finishNow } from '../slices.js'

// Keep a single unfinished rig across frames. The iterator owns temporary
// geometry, so release it when its actor disappears or the session changes.
export function approachingActor(milliseconds = 1, now = () => performance.now()) {
  let pending, seen, spent
  function clear() {
    pending?.work.return()
    pending = null
  }
  return {
    begin() {
      seen = spent = false
    },
    prepare(id, build, urgent) {
      const current = pending?.id === id
      if (urgent) {
        const job = current ? pending.work : build()
        if (current) pending = null
        return finishNow(job)
      }
      if (spent || (pending && !current)) return
      pending ??= { id, work: build() }
      seen = spent = true
      const end = now() + milliseconds
      do {
        const step = pending.work.next()
        if (step.done) {
          pending = null
          return step.value
        }
      } while (now() < end)
    },
    end() {
      if (!seen) clear()
    },
    clear,
  }
}
