import { prepareWorldJob } from './world-preparation.js'

// No game state, GPU resources, or account information crosses this boundary.
self.onmessage = ({ data: { id, job } }) => {
  const result = prepareWorldJob(job)
  const transfer = job.kind === 'tile' ? Object.values(result).map(a => a.buffer) : []
  self.postMessage({ id, result }, transfer)
}
