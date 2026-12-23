import { gpuProfile } from '../render/gpu-profile.js'

// Allocate only on Start. Six distributions use 46,176 bytes together.
// Resolve sub-millisecond work below 100 ms and whole milliseconds above.
function timings() {
  const bins = new Uint32Array(1924)
  let count = 0, total = 0
  function add(ms) {
    if (!Number.isFinite(ms) || ms < 0) return
    const bucket = ms < 100 ? Math.round(ms * 10) : Math.round(ms) + 900
    bins[Math.min(bins.length - 1, bucket)]++
    total += ms
    count++
  }
  function read() {
    if (!count) return null
    let remaining = Math.ceil(count * .95), bucket = 0
    while (bucket < bins.length - 1 && (remaining -= bins[bucket]) > 0) bucket++
    const p95 = bucket < 1000 ? bucket / 10 : bucket - 900
    return { count, mean: Math.round(total * 10 / count) / 10, p95: p95 === 1023 ? '≥1023' : p95 }
  }
  return { add, read }
}

// Deliberately separate from frameReport and its serialized history. Only
// active game frames reach this clock. No player, route or packet content.
export function localProfile(clock = () => performance.now()) {
  let running = false, data, timer
  let lastFrame, lastUpdate, lastGap, frameStart, sceneStart, sceneEnd, drawStart, drawEnd, hudStart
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
    scene() { sceneStart = clock() },
    beginDraw(gl) {
      sceneEnd = clock()
      timer ??= gpuProfile(gl, data.gpu.add)
      timer.begin(sceneEnd)
      drawStart = clock()
    },
    endDraw() {
      drawEnd = clock()
      timer.end()
      hudStart = clock()
    },
    finish(end) {
      if (frameStart === undefined) return
      // Include the HUD after submission and controls before scene assembly.
      data.client.add(sceneStart - frameStart + (end - hudStart))
      data.scene.add(sceneEnd - sceneStart)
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
      gpu: data.gpu.read(), updates: data.updates.read(),
      jitterMs: data.changes ? Math.round(data.jitter * 10 / data.changes) / 10 : null,
    }
  }
  return { get running() { return running }, start, stop, reset, pause, frame, received, read }
}
