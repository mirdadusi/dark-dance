// Asset decode, WebGL submissions and shader completion are separate kinds
// of work. Never spin in a render callback waiting for a GPU command.
export function yieldTurn() {
  if (globalThis.scheduler?.yield) return globalThis.scheduler.yield()
  return new Promise((resolve) => setTimeout(resolve, 0))
}

// A loader can become idle multiple times while the scene is assembled.
// Capture the last batch after all constructors have submitted their jobs.
export function watchAssets(manager) {
  let idle = Promise.resolve(),
    complete
  const onStart = manager.onStart,
    onLoad = manager.onLoad
  manager.onStart = (...args) => {
    idle = new Promise((resolve) => {
      complete = resolve
    })
    onStart?.(...args)
  }
  manager.onLoad = (...args) => {
    complete?.()
    onLoad?.(...args)
  }
  return {
    settled: () => idle,
    release() {
      manager.onStart = onStart
      manager.onLoad = onLoad
    },
  }
}

export function textureJobs(renderer) {
  const submitted = new WeakSet()
  let queue = Promise.resolve()
  const enqueue = (texture) => {
    if (
      !texture?.isTexture ||
      texture.isRenderTargetTexture ||
      texture.isDepthTexture ||
      texture.isVideoTexture ||
      submitted.has(texture)
    )
      return
    const image = texture.image
    if (!image?.width || !image.height || image.complete === false) return
    submitted.add(texture)
    // Decode as soon as possible. Submit uploads serially between tasks.
    const decoded = image.decode?.().catch(() => {})
    queue = queue.then(async () => {
      await decoded
      await yieldTurn()
      renderer.initTexture(texture)
    })
  }
  return {
    initTexture: enqueue,
    stage(root) {
      root.traverseVisible((node) => {
        if (!node.material) return
        const materials = Array.isArray(node.material) ? node.material : [node.material]
        for (const m of materials) {
          enqueue(m.map)
          enqueue(m.normalMap)
          enqueue(m.alphaMap)
          enqueue(m.emissiveMap)
        }
      })
    },
    drain: () => queue,
  }
}

export async function finishUploads(gl, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return
  try {
    gl.flush()
    const until = performance.now() + 800
    while (!gl.isContextLost() && performance.now() < until) {
      if (gl.clientWaitSync(fence, 0, 0) !== gl.TIMEOUT_EXPIRED) break
      await wait(4)
    }
  } finally {
    gl.deleteSync(fence)
  }
}
