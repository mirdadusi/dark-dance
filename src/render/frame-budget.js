// Reuse a completed shadow depth texture between draws. Always refresh
// on a cut or quality change, and avoid bursts of catch-up renders.
export function shadowClock() {
  let next = -Infinity
  return (time, refresh, fullRate = false) => {
    if (!refresh && !fullRate && time + 1e-6 < next) return false
    next = (refresh || fullRate || time - next >= 1 / 30 ? time : next) + 1 / 30
    return true
  }
}

export function shadowSize(quality, mobile, override) {
  if ([0, 1024, 1536, 2048].includes(override)) return override
  return quality < 1 ? 0 : quality >= 2 ? 2048 : quality >= 1.25 && !mobile ? 1536 : 1024
}

// Text has its own budget. A resolution adjustment never resizes the
// label surface or changes the CSS coordinate system for picking.
export function labelScale(width, height, dpr) {
  return Math.min(2, dpr, Math.sqrt(4_000_000 / Math.max(1, width * height)))
}
