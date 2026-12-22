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
  let queue = Promise.resolve(), failures = []
  const enqueue = (texture, batch = failures) => {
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
    const decoded = Promise.resolve().then(() => image.decode?.()).catch(() => {})
    queue = queue.then(async () => {
      await decoded
      await yieldTurn()
      return renderer.initTexture(texture)
    }).catch(error => {
      // Keep the shared tail usable. Only the drain owning this submission
      // reports its failure, and the next request can retry the same map.
      submitted.delete(texture)
      batch.push({ texture, error })
    })
  }

  async function drain({ retry = false } = {}) {
    let batch = failures
    failures = []
    await queue
    if (retry && batch.length) {
      const second = []
      for (const { texture } of batch) enqueue(texture, second)
      await queue
      batch = second
    }
    if (batch.length) throw batch[0].error
  }
  return {
    initTexture: (texture) => enqueue(texture),
    stage(root) {
      root.traverseVisible((node) => {
        if (!node.material) return
        const materials = Array.isArray(node.material) ? node.material : [node.material]
        for (const m of materials) {
          enqueue(m.map)
          enqueue(m.normalMap)
          enqueue(m.alphaMap)
          enqueue(m.emissiveMap)
          enqueue(m.roughnessMap)
          enqueue(m.metalnessMap)
          enqueue(m.aoMap)
        }
      })
    },
    drain,
  }
}

// Three can defer uniform and attribute discovery until the first draw.
// Warm the driver's bindings in slices when this renderer exposes them.
// A pending or retired program must never be forced through the driver.
export function* stagePrograms(renderer) {
  for (const entry of [...(renderer.info?.programs ?? [])]) {
    if (entry.program && entry.isReady?.()) entry.getUniforms?.()
    yield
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
