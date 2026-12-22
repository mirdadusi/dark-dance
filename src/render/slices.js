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
export function runSlices(work, milliseconds = 4) {
  return new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = port2.onmessage = ({ target }) => {
      try {
        const end = performance.now() + milliseconds
        let step
        do step = work.next()
        while (!step.done && performance.now() < end)
        if (!step.done) return target.postMessage(null)
        resolve(step.value)
      } catch (error) {
        reject(error)
      }
      port1.close()
      port2.close()
    }
    port2.postMessage(null)
  })
}
