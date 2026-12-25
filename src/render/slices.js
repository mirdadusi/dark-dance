// The first frame can need a resource midway through startup. Drain the
// same iterator, never start a second copy or expose partial buffers.
export function finishNow(work) {
  let step
  do step = work.next()
  while (!step.done)
  return step.value
}

// Use browser tasks, not microtasks, so the loading indicator, inputs and
// image decoders can progress even on WebKit without requestIdleCallback.
export function runSlices(work, milliseconds = 4, current) {
  return new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = port2.onmessage = ({ target }) => {
      try {
        if (current && !current()) {
          // Closing a generator propagates through yield* and releases any
          // temporary resources held by an abandoned character selection.
          work.return()
          resolve()
        } else {
          const end = performance.now() + milliseconds
          let step
          do {
            step = work.next()
            // An optional worker result needs a turn off the render thread.
            // Resume once, through the cancellation check, even on failure.
            if (!step.done && step.value?.wait) {
              const { wait, deadline } = step.value
              let timer = setTimeout(resume, Math.max(0, deadline - performance.now()))
              function resume() {
                if (timer === undefined) return
                clearTimeout(timer)
                timer = undefined
                target.postMessage(null)
              }
              wait.then(resume, resume)
              return
            }
          } while (!step.done && performance.now() < end)
          if (!step.done) return target.postMessage(null)
          resolve(step.value)
        }
      } catch (error) {
        reject(error)
      }
      port1.close()
      port2.close()
    }
    port2.postMessage(null)
  })
}

// Share one deterministic builder between the approach, a map preview and
// the actual crossing. Never attach a partial mesh or build it twice if the
// player crosses the threshold while an asynchronous slice is queued.
export function stagedScene(build, onReady) {
  let work, value, pending
  let generation = 0
  function step() {
    work ??= build()
    const result = work.next()
    if (result.done) {
      value = result.value
      work = undefined
    }
  }
  function* prepare(owner) {
    while (owner === generation && !value) {
      step()
      if (value) onReady?.(value)
      else yield
    }
  }
  return {
    prepare: () => prepare(generation),
    prime: () => (pending ??= runSlices(prepare(generation), 2)),
    cancel() {
      // Capture ownership when a task is requested, even if its first
      // message hasn't run yet. A completed scene remains reusable.
      if (value) return
      generation++
      const abandoned = work
      pending = work = undefined
      abandoned?.return()
    },
    finish() {
      while (!value) step()
      return value
    },
  }
}
