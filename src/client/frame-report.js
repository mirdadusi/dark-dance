// Five seconds of local play, discarded on leaving the world. The ring
// stores frame durations only, with no network or persistent storage.
// Keep two totals so there is time to open Settings after a freeze.
export function frameReport() {
  const durations = new Float32Array(1200)
  // Four KiB, independent of session length. The final bucket is overflow.
  const histogram = new Uint32Array(1024)
  // Recent game-loop wall time includes driver waits during submission.
  // Never query GPU state synchronously or block on a fence for diagnostics.
  const costs = new Float32Array(60 * 3)
  let completed = 0
  function submitted(ms, info) {
    if (!info || !(ms >= 0)) return
    const base = (completed++ % 60) * 3
    costs[base] = ms
    costs[base + 1] = info.triangles
    costs[base + 2] = info.calls
  }
  function work() {
    const n = Math.min(60, completed)
    if (!n) return
    let ms = 0, triangles = 0, calls = 0
    for (let i = 0; i < n * 3; i += 3) {
      ms += costs[i]
      triangles += costs[i + 1]
      calls += costs[i + 2]
    }
    return { ms: Math.round(ms * 10 / n) / 10, triangles: Math.round(triangles / n / 1000), calls: Math.round(calls / n) }
  }
  let samples = 0, active = 0
  let cursor = 0,
    count = 0,
    previous,
    stalls = 0,
    longest = 0
  function reset() {
    previous = undefined
    cursor = count = stalls = longest = 0
    completed = samples = active = 0
    histogram.fill(0)
  }
  function sample(now, playing) {
    if (!playing) {
      previous = undefined
      return
    }
    const elapsed = now - previous
    previous = now
    if (!(elapsed > 0)) return
    histogram[Math.min(Math.round(elapsed), histogram.length - 1)]++
    samples++
    active += elapsed
    if (elapsed >= 250) stalls++
    longest = Math.max(longest, elapsed)
    durations[cursor] = elapsed
    count = Math.min(count + 1, durations.length)
    cursor = (cursor + 1) % durations.length
  }
  function read() {
    let span = 0,
      n = 0,
      worst = 0
    while (span < 5000 && n < count) {
      const value = durations[(cursor + durations.length - 1 - n) % durations.length]
      span += value
      worst = Math.max(worst, value)
      n++
    }
    return span >= 500 ? { fps: Math.round((n * 1000) / span), worst: Math.round(worst) } : null
  }
  function percentile(p) {
    let remaining = Math.ceil(samples * p)
    for (let ms = 0; ms < histogram.length - 1; ms++) {
      remaining -= histogram[ms]
      if (remaining <= 0) return ms
    }
    return '≥1023'
  }
  const tails = () => ({ seconds: Math.round(active / 1000), p95: percentile(.95), p99: percentile(.99) })
  return { reset, sample, read, tails, submitted, work, session: () => ({ stalls, longest: Math.round(longest) }) }
}
