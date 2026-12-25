import { recoveryGate, steadyThirty } from './adaptation.js'

// Reuse a completed shadow depth texture between draws. Always refresh
// on a cut or quality change, and avoid bursts of catch-up renders.
export function shadowClock() {
  let next = -Infinity
  let dark = false
  return (time, refresh, fullRate = false, intensity = 1) => {
    // At totality or the horizon a zero key has no direct contribution.
    // Keep an initialized target and refresh it before any light returns.
    if (intensity === 0) {
      dark = true
      if (!refresh && next !== -Infinity) return false
    } else if (dark) {
      dark = false
      refresh = true
    }
    if (!refresh && !fullRate && time + 1e-6 < next) return false
    next = (refresh || fullRate || time - next >= 1 / 30 ? time : next) + 1 / 30
    return true
  }
}

export function shadowSize(quality, mobile, override) {
  if ([0, 1024, 1536, 2048].includes(override)) return override
  return quality < 1 ? 0 : quality >= 2 ? 2048 : quality >= 1.25 && !mobile ? 1536 : 1024
}

// Film adds reflections at Balanced. Shadow resolution only changes the
// depth target, but enabling the light's shadow changes the shader itself.
export function lightingChanged(previous, hadShadows, quality, shadows) {
  return previous !== undefined && ((previous < 1) !== (quality < 1) || hadShadows !== shadows)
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

// Resolve overrides from the live device preferences. Never put render
// settings into a world snapshot, collision rule or climate simulation.
export function weatherQuality(settings = {}) {
  const { weather, quality, mobile } = settings
  if (weather === 'minimal' || weather === 'light' || weather === 'full') return weather
  return !mobile || !(quality < 1) ? 'full' : quality < 0.75 ? 'minimal' : 'light'
}

export function sceneryQuality(settings = {}) {
  if (settings.scenery === 'light') return 0.6
  if (settings.scenery === 'full') return Math.max(1, settings.quality ?? 1)
  return settings.mobile ? settings.quality ?? 1 : Math.max(1, settings.quality ?? 1)
}

// Build-time mesh selection is separate from changing the live index range.
// A Full preference should apply equally to residents, monsters and the mage.
export function reducedActors(settings = {}) {
  return !!settings.mobile && settings.quality < 1 && settings.characters !== 'full'
}

export function compactActors(settings = {}) {
  return settings.characters === 'light' ||
    (settings.characters !== 'full' && settings.mobile && settings.quality < 0.75)
}

// Sample once when the view is created. Adaptive resolution changes must
// never move the camera or override a pinch gesture.
export function initialZoom(settings = {}) {
  return settings.mobile && settings.quality < 1 ? 0.73 : 0.96
}

// Only the covered online view is paced. The socket and active panel still
// process every state message. Animation gets elapsed time, never catch-up draws.
export function menuClock() {
  let elapsed = 0
  return (dt, covered, settings) => {
    if (!covered) {
      elapsed = 0
      return dt
    }
    elapsed += dt
    const fps = settings.mobile ? settings.quality < 1 ? 10 : 15 : 20
    if (elapsed + 1e-6 < 1 / fps) return 0
    const step = Math.min(0.1, elapsed)
    elapsed = 0
    return step
  }
}

// A secondary canvas can otherwise have more pixels than the entire world.
// Retain the detailed head for face inspection even on a small device.
export function portraitBudget(settings, framing, dpr) {
  const low = settings.mobile && settings.quality < 1
  const inspect = framing === 'face' || framing === 'armor'
  return {
    scale: Math.min(dpr, low && !inspect ? 0.75 : low ? 1 : 1.5),
    interval: 1000 / (low ? 12 : 30),
    reduced: !inspect && settings.characters !== 'full' && (low || settings.characters === 'light'),
    shadows: settings.shadow !== 0 && !low,
    probe: !low,
  }
}

// At the last adaptive step, first simplify the scene without lowering
// the number of pixels. Give it a complete window to reach a playable
// cadence. A single cut or pause should not soften the image.
export function adaptiveBuffer() {
  const middle = 2 / 3
  const recovery = recoveryGate()
  let scale = 0.75, elapsed = 0, frames = 0, capped = 0, sinceHitch = Infinity
  function reset() {
    scale = 0.75
    elapsed = frames = capped = 0
    sinceHitch = Infinity
    recovery.reset()
  }
  function quality(settings) {
    if (!settings.adaptive) return settings.quality
    if (settings.priority === 'sharp') return settings.preset
    if (settings.priority === 'speed' || !settings.mobile) return settings.quality
    return Math.max(scale, settings.quality)
  }
  function sample(delta, settings) {
    if (!settings.adaptive || !settings.mobile || settings.quality >= 0.75 ||
        settings.priority === 'sharp' || settings.priority === 'speed') {
      reset()
      return false
    }
    if (!(delta > 0) || delta > 2) {
      elapsed = frames = capped = 0
      sinceHitch = Infinity
      recovery.interrupt()
      return false
    }
    // A single tab switch or camera cut must not spend the pixel budget.
    // Count repeated interruptions within four seconds as real pressure.
    sinceHitch += delta
    if (delta >= 0.25) {
      const isolated = sinceHitch > 4
      sinceHitch = 0
      if (isolated) {
        elapsed = frames = capped = 0
        recovery.interrupt()
        return false
      }
    }
    elapsed += delta
    frames++
    if (delta >= 0.031 && delta <= 0.036) capped++
    if (elapsed < 2) return false
    const fps = frames / elapsed
    const limited = steadyThirty(fps, capped, frames)
    frames = elapsed = capped = 0
    // Auto gets a middle step for sustained 20–26 fps. A tablet that has
    // fallen to 0.60 can recover without needing three windows at 44 fps.
    // Require spare headroom and successive windows before adding pixels.
    let next = scale
    if (scale === 0.75 && fps < 27) next = fps < 20 ? 0.6 : middle
    else if (scale === middle && fps < 18.5) next = 0.6
    else {
      const emergency = scale === 0.6
      const target = emergency ? middle : 0.75
      const windows = fps >= (emergency ? 24 : 36) ? 2 : limited ? 4 : 0
      if (recovery.ready(scale, target, scale < target ? windows : 0)) next = target
    }
    if (next === scale) return false
    if (next < scale) recovery.drop(scale)
    scale = next
    return true
  }
  return { quality, sample, reset }
}
