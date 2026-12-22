// Five seconds of local play, discarded on leaving the world. The ring
// stores frame durations only, with no network or persistent storage.
export function frameReport() {
  const durations = new Float32Array(1200)
  let cursor = 0,
    count = 0,
    previous
  function reset() {
    previous = undefined
    cursor = count = 0
  }
  function sample(now, playing) {
    if (!playing) {
      previous = undefined
      return
    }
    const elapsed = now - previous
    previous = now
    if (!(elapsed > 0)) return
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
  return { reset, sample, read }
}
