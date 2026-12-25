import { uploadVisages } from './actors/visages.js'
import { finishUploads, textureJobs } from './loading.js'

// A yielded task can still run before the browser paints. Give the panel a
// frame and return to the event loop before submitting the next full atlas.
function afterPaint() {
  return new Promise(resolve => {
    const frame = requestAnimationFrame(() => {
      clearTimeout(timeout)
      setTimeout(resolve, 0)
    })
    // An occluded tab can stop receiving animation callbacks.
    const timeout = setTimeout(() => {
      cancelAnimationFrame(frame)
      resolve()
    }, 100)
  })
}

export async function uploadPortrait(renderer, register = uploadVisages, paint = afterPaint) {
  const gl = renderer.getContext()
  let cancelled = false
  function active() {
    if (!renderer.domElement.isConnected || gl.isContextLost()) cancelled = true
    return !cancelled
  }
  const jobs = textureJobs({
    async initTexture(texture) {
      if (!active()) return
      await paint()
      if (active()) renderer.initTexture(texture)
    },
  })
  register(jobs)
  await jobs.drain({ retry: true })
  if (!active()) return false
  await finishUploads(gl)
  return active()
}
