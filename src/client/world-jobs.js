// Feed a single device worker one request at a time. This keeps urgent
// directions ahead of speculative tiles without running two copies of the map.
const openWorker = () => new Worker(new URL('./world-worker.js', import.meta.url), { type: 'module' })
export function worldJobs(open = openWorker, timeout = 4000) {
  let worker, active, timer, serial = 0, disabled = false
  let queue = []

  // Disabled Worker, blocked fetch, lost response or stale bundle. Let each
  // caller use the same local builder while the current session continues.
  function stop() {
    disabled = true
    clearTimeout(timer)
    worker?.terminate()
    worker = undefined
    active?.resolve()
    active = undefined
    for (const entry of queue) entry.resolve()
    queue = []
  }
  function next() {
    if (active || disabled) return
    while (queue.length) {
      const entry = queue.shift()
      if (!entry.current()) {
        entry.resolve()
        continue
      }
      active = entry
      try {
        if (!worker) {
          worker = open()
          worker.onerror = worker.onmessageerror = stop
          worker.onmessage = ({ data }) => {
            if (!active || active.id !== data?.id) return
            clearTimeout(timer)
            active.resolve(active.current() ? data.result : undefined)
            active = undefined
            next()
          }
        }
        timer = setTimeout(stop, timeout)
        worker.postMessage({ id: entry.id, job: entry.job })
      } catch {
        stop()
      }
      return
    }
  }
  return (job, current) => {
    if (disabled) return
    return new Promise(resolve => {
      queue = queue.filter(entry => {
        if (entry.current()) return true
        entry.resolve()
        return false
      })
      const entry = { id: ++serial, job, current, resolve }
      if (job.kind === 'route') queue.unshift(entry)
      else queue.push(entry)
      next()
    })
  }
}
export const prepareOnDevice = worldJobs()
