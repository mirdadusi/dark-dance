export function* destinationWork(request, outdoors, buildings, land, forest, current) {
  const { x, z } = request
  const tasks = [buildings.prime(x, z)]
  // Only terrain issues a worker wait. Waterfall geometry can use those
  // slices without claiming another deadline or touching the live scene.
  if (outdoors) tasks.push(land.prime(x, z), land.primeFalls(x, z), forest.prime(x, z))
  let waiting
  try {
    while (current() && tasks.length) {
      const job = tasks.shift()
      // While the ground worker runs, spend the slice on buildings and
      // trees. Park the whole preview only when terrain is the last task.
      if (job === waiting?.job && waiting.pending()) {
        tasks.push(job)
        if (tasks.length === 1) {
          yield waiting
          waiting = undefined
        }
        continue
      }
      const step = job.next()
      if (!step.done) tasks.push(job)
      if (step.value?.wait) waiting = { job, ...step.value }
      yield
    }
  } finally {
    for (const task of tasks) task.return()
  }
}
