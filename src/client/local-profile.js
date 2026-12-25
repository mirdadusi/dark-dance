import { gpuProfile } from '../render/gpu-profile.js'

// Allocate only on Start. Ten distributions use 76,960 bytes together.
// Resolve sub-millisecond work below 100 ms and whole milliseconds above.
function timings() {
  const bins = new Uint32Array(1924)
  let count = 0, total = 0, peak = 0
  function add(ms) {
    if (!Number.isFinite(ms) || ms < 0) return
    const bucket = ms < 100 ? Math.round(ms * 10) : Math.round(ms) + 900
    bins[Math.min(bins.length - 1, bucket)]++
    total += ms
    peak = Math.max(peak, ms)
    count++
  }
  function percentile(fraction) {
    let remaining = Math.ceil(count * fraction), bucket = 0
    while (bucket < bins.length - 1 && (remaining -= bins[bucket]) > 0) bucket++
    if (bucket === bins.length - 1) return '≥1023'
    return bucket < 1000 ? bucket / 10 : bucket - 900
  }
  function read() {
    if (!count) return null
    return { count, mean: Math.round(total * 10 / count) / 10, p95: percentile(.95),
      p99: percentile(.99), max: Math.round(peak * 10) / 10 }
  }
  return { add, read }
}

// Deliberately separate from frameReport and its serialized history. Only
// active game frames reach this clock. No player, route or packet content.
export function localProfile(clock = () => performance.now()) {
  let running = false, data, timer
  let lastFrame, lastUpdate, lastGap, frameStart, sceneStart, sceneEnd, drawStart, drawEnd, hudStart
  let actorStart, effectStart, transformStart
  function pause() {
    lastFrame = lastUpdate = lastGap = frameStart = undefined
  }
  function stop() {
    running = false
    timer?.dispose()
    timer = undefined
    pause()
  }
  function reset() {
    stop()
    data = undefined
  }
  function start() {
    reset()
    data = {
      frame: timings(), client: timings(), scene: timings(), draw: timings(), gpu: timings(), updates: timings(),
      world: timings(), actors: timings(), effects: timings(), transforms: timings(),
      draws: 0, calls: 0, triangles: 0, textures: 0, geometries: 0,
      elapsedMs: 0, hitches50: 0, hitches250: 0, jitter: 0, changes: 0,
    }
    running = true
  }
  function received(now) {
    if (!running) return
    const gap = now - lastUpdate
    lastUpdate = now
    if (!(gap >= 0)) return
    data.updates.add(gap)
    if (lastGap !== undefined) {
      data.jitter += Math.abs(gap - lastGap)
      data.changes++
    }
    lastGap = gap
  }
  const sample = {
    scene() {
      sceneStart = clock()
      actorStart = effectStart = transformStart = undefined
    },
    actors() { actorStart = clock() },
    effects() { effectStart = clock() },
    transforms() { transformStart = clock() },
    beginDraw(gl) {
      sceneEnd = clock()
      timer ??= gpuProfile(gl, data.gpu.add)
      timer.begin(sceneEnd)
      drawStart = clock()
    },
    endDraw(info) {
      drawEnd = clock()
      timer.end()
      // Renderer counters are already maintained for the full frame. Do
      // not query WebGL or retain references to renderers or resources.
      if (info) {
        data.draws++
        data.calls += info.render.calls
        data.triangles += info.render.triangles
        data.textures = Math.max(data.textures, info.memory.textures)
        data.geometries = Math.max(data.geometries, info.memory.geometries)
      }
      hudStart = clock()
    },
    finish(end) {
      if (frameStart === undefined) return
      // Include the HUD after submission and controls before scene assembly.
      data.client.add(sceneStart - frameStart + (end - hudStart))
      data.scene.add(sceneEnd - sceneStart)
      if (actorStart !== undefined && effectStart !== undefined && transformStart !== undefined) {
        data.world.add(actorStart - sceneStart)
        data.actors.add(effectStart - actorStart)
        data.effects.add(transformStart - effectStart)
        data.transforms.add(sceneEnd - transformStart)
      }
      data.draw.add(drawEnd - drawStart)
      frameStart = undefined
    },
  }
  function frame(now, began) {
    if (!running) return
    const interval = now - lastFrame
    lastFrame = now
    if (interval > 0) {
      data.frame.add(interval)
      data.elapsedMs += interval
      if (interval >= 50) data.hitches50++
      if (interval >= 250) data.hitches250++
      if (data.elapsedMs >= 60000) return stop()
    }
    frameStart = began
    return sample
  }
  function read() {
    if (!data) return null
    return {
      elapsedMs: Math.round(data.elapsedMs), hitches50: data.hitches50, hitches250: data.hitches250,
      frame: data.frame.read(), client: data.client.read(), scene: data.scene.read(), draw: data.draw.read(),
      world: data.world.read(), actors: data.actors.read(), effects: data.effects.read(), transforms: data.transforms.read(),
      resources: data.draws ? {
        calls: Math.round(data.calls / data.draws), triangles: Math.round(data.triangles / data.draws),
        textures: data.textures, geometries: data.geometries,
      } : null,
      gpu: data.gpu.read(), updates: data.updates.read(),
      jitterMs: data.changes ? Math.round(data.jitter * 10 / data.changes) / 10 : null,
    }
  }
  return { get running() { return running }, start, stop, reset, pause, frame, received, read }
}
