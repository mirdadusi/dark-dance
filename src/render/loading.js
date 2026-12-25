import { runSlices } from './slices.js'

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

// Only shrink the tiling ground and masonry maps before their first GPU
// upload. Keep face atlases, normal orientation and the HTTP cache intact.
async function shrinkTile(texture, image) {
  if (!texture.userData?.landscapeTile || image.width !== 1024 || image.height !== 1024 ||
      typeof createImageBitmap !== 'function') return
  let bitmap
  try {
    bitmap = await createImageBitmap(image, {
      resizeWidth: 512, resizeHeight: 512, resizeQuality: 'medium',
      imageOrientation: texture.flipY ? 'flipY' : 'none',
      colorSpaceConversion: 'none',
    })
  } catch {
    // Older WebViews may not support bitmap resizing.
    return
  }
  if (texture.image !== image || bitmap.width !== 512 || bitmap.height !== 512) {
    bitmap.close()
    return
  }
  texture.image = bitmap
  texture.flipY = false
  texture.anisotropy = 1
  texture.needsUpdate = true
}

export function textureJobs(renderer, reduced = false) {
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
    const compact = reduced
    // Decode as soon as possible. Submit uploads serially between tasks.
    const decoded = Promise.resolve().then(() => image.decode?.()).catch(() => {})
    queue = queue.then(async () => {
      await decoded
      await yieldTurn()
      if (compact) await shrinkTile(texture, image)
      return renderer.initTexture(texture)
    }).catch(error => {
      // Keep the shared tail usable. Only the drain owning this submission
      // reports its failure, and the next request can retry the same map.
      submitted.delete(texture)
      batch.push({ texture, error })
    })
  }

  async function drain({ retry = false } = {}) {
    // No source replacements once the game can draw from a live texture.
    reduced = false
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
export function* stagePrograms(renderer, programs = [...(renderer.info?.programs ?? [])]) {
  for (const entry of programs) {
    if (entry.program && entry.isReady?.()) entry.getUniforms?.()
    yield
  }
}

// Three submits links synchronously inside compileAsync, then polls the
// driver. Capture just that submission before another room can add links.
// The first getUniforms also caches attributes. Do this between frames.
export function previewPrograms(renderer, compile, warn = error => console.warn('Scene preview', error)) {
  return async (root, current = () => true) => {
    try {
      await yieldTurn()
      if (!current()) return
      const known = new Set(renderer.info?.programs)
      const ready = compile(root)
      const fresh = renderer.info?.programs?.filter(program => !known.has(program))
      await ready
      if (fresh?.length && current()) await runSlices(stagePrograms(renderer, fresh), 1, current)
    } catch (error) {
      // Optional preparation must never reject a live game action. Three
      // will prepare the material normally when the object comes into view.
      if (current()) warn(error)
    }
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
