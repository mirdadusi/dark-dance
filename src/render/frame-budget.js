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

// Choose once at startup. Changing the number of point lights during
// combat would recompile every lit surface, even those with no light nearby.
export function lightBudget(settings) {
  return settings?.mobile && settings.quality < 1
    ? { fires: 2, missiles: 1 }
    : { fires: 4, missiles: 3 }
}

// Keep a CSS pixel per label pixel on mobile Low. The text layer gets
// cleared and composited every frame, even when the 3D buffer is tiny.
export function labelScale(width, height, dpr, reduced = false) {
  return Math.min(reduced ? 1 : 2, dpr, Math.sqrt(4_000_000 / Math.max(1, width * height)))
}
