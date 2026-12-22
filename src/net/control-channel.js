// Sample controls every render interval. The server holds direction until the
// next sample for up to 300 ms. Gentle stick drift can share that lease. A
// tap, a sharp turn, a release or an order must reach the next simulation tick.
export function controlChannel() {
  let last = -Infinity,
    x = 0,
    z = 0
  return (sample, now) => {
    const dx = sample.x || 0,
      dz = sample.z || 0
    const moving = dx !== 0 || dz !== 0
    if (!(sample.jump || sample.cast >= 0 || sample.action) && moving === (x !== 0 || z !== 0)) {
      if (!moving) return false
      if ((dx - x) ** 2 + (dz - z) ** 2 < 0.04 && now - last < 160) return false
    }
    x = dx
    z = dz
    last = now
    return true
  }
}
