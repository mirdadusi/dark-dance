import { othrysZone, starfallAt } from '../expeditions/othrys/othrys-plan.js'
import { mirethZone } from '../expeditions/mireth/mireth-plan.js'
import { mirethAir } from '../expeditions/mireth/mireth-air.js'
import { avaraZone, windAt } from '../expeditions/avara/avara-plan.js'
import { lethraZone, eclipseAt } from '../expeditions/lethra/lethra-plan.js'
import { dhoramZone, flashTimes, STORM_SECONDS } from '../expeditions/dhoram/dhoram-plan.js'
import { selkaZone, waterPhase } from '../expeditions/selka/selka-plan.js'
import { northZone } from '../expeditions/norrveil/norrveil-plan.js'
import { inOrsava } from '../expeditions/orsava/orsava-plan.js'
import { solarHour, worldDay } from '../core/almanac.js'

// These fronts run on realm time. Weather continues consistently across reconnects.
const fronts = [
  [0, 'fog'],
  [3, 'snow'],
  [5, 'fog'],
  [7, 'clear'],
  [9, 'rain'],
  [11, 'storm'],
  [13, 'clear'],
  [15, 'rain'],
  [17, 'clear'],
  [19, 'fog'],
  [21, 'blood'],
]
export const skyNames = {
  clear: 'Fair skies',
  rain: 'Rain',
  storm: 'Thunderstorm',
  fog: 'Fog',
  blood: 'Blood moon',
  snow: 'Snowfall',
}
export const bloodMoon = (w) => solarHour(w) >= 21

// Labels choose one front. The landscape, precipitation and audio can
// contain two at once. Keep ordinary samples and regional forecasts cheap.
export function weatherAmount(air, kind) {
  if (air?.mix) return air.mix[kind] ?? 0
  return air?.kind === kind ? air.intensity ?? 0 : 0
}

// Walk either road into the snowy quadrant. A position-based fade gives
// travellers, cameras and reconnects the same result without frame history.
function snowLine(p) {
  if (!p) return 0
  if (northZone(p.x) === 0) return 1
  const u = Math.min(1, Math.max(0, .5 + Math.min(6 - p.x, -98 - p.z) / 16))
  return u * u * (3 - 2 * u)
}

export function climate(w, p) {
  const h = solarHour(w)
  const k = fronts.findLastIndex(([hour]) => h >= hour),
    [from, base] = fronts[k]
  const until = fronts[k + 1]?.[0] ?? 24
  let kind = base
  if (h >= 7 && h < 19 && worldDay(w) % 2 === 0)
    kind = { clear: 'rain', storm: 'clear', rain: 'storm' }[kind] ?? kind
  if (p && inOrsava(p.x) && kind !== 'blood') kind = 'clear'
  if (p && selkaZone(p.x) === 0 && kind !== 'blood') {
    if (kind === 'snow' || waterPhase(w.time) !== 'low') kind = 'rain'
  }
  if (p && othrysZone(p.x) === 0) {
    const { t } = starfallAt(w.time)
    const glow = Math.max(0, Math.min(1, (t - 132) / 12, (180 - t) / 5))
    const starGlow = glow * glow * (3 - 2 * glow)
    return { kind: 'clear', intensity: 0, near: 54 - starGlow * 10, far: 204 - starGlow * 32,
      starGlow, until, strike: 0, flash: 0 }
  }
  if (p && mirethZone(p.x) === 0) return { ...mirethAir(w.time,p.x,p.z),until }
  if (p && avaraZone(p.x) === 0 && kind !== 'blood') {
    // The gust raises a fast cloud bank during the white pennant warning.
    // The 120 s period also divides the day, so stars remain on the sky clock.
    const { t } = windAt(w.time)
    const front = Math.max(0, Math.min(1, (t - 69) / 17, (120 - t) / 12))
    return { kind: front ? 'rain' : 'clear', intensity: front * 0.74, until, strike: 0, flash: 0 }
  }
  if (p && lethraZone(p.x) === 0) {
    // The local eclipse dims light but leaves the realm's solar hour alone.
    const { progress } = eclipseAt(w.time)
    const phase = Math.min(1, progress * 8, (1 - progress) * 8)
    return { kind: 'clear', intensity: 0, until, strike: 0, flash: 0, eclipse: phase * phase * (3 - 2 * phase) }
  }
  if (p && dhoramZone(p.x) === 0) {
    // Bridge lamps and lightning strikes use the same timeline as damage.
    // Avoid a false flash from the generic 13-second weather cycle.
    const t = w.time % STORM_SECONDS
    const first = flashTimes[0], last = flashTimes.at(-1)
    if (t >= first - 8 && t < last + 6) {
      const strike = t - (flashTimes.findLast((s) => t >= s) ?? last - STORM_SECONDS)
      const intensity = Math.min(1, (t - first + 8) / 5, (last + 6 - t) / 4)
      return { kind: 'storm', intensity, until, strike, flash: Math.exp(-strike * 5.2) }
    }
    if (kind === 'storm' || kind === 'snow') kind = 'fog'
  }
  const age = (h - from) * 30
  let intensity = kind === 'clear' ? 0 : Math.min(1, age / 5, (until - h) * 6)
  const cold = kind === 'blood' ? 0 : snowLine(p)
  let mix
  if (cold > 0) {
    // The local snowfall continues through lowland front changes. Only
    // the blood moon displaces it, with a five-second fade at either end.
    const snow = cold * Math.min(1, h * 6, (21 - h) * 6)
    const lowland = intensity * (1 - cold)
    intensity = lowland + snow
    if (cold < 1 && kind !== 'snow') mix = { [kind]: lowland, snow }
    if (cold > .5) kind = 'snow'
  }
  const strike = (w.time + 3) % 13
  const thunder = mix ? mix.storm ?? 0 : kind === 'storm' ? intensity : 0
  return {
    kind,
    intensity,
    mix,
    until,
    strike,
    flash: thunder ? thunder * (Math.exp(-strike * 6) + 0.45 * Math.exp(-Math.abs(strike - 0.34) * 16)) : 0,
  }
}
