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
export function climate(w, p) {
  const h = solarHour(w)
  const k = fronts.findLastIndex(([hour]) => h >= hour),
    [from, base] = fronts[k]
  const until = fronts[k + 1]?.[0] ?? 24
  let kind = base
  if (h >= 7 && h < 19 && worldDay(w) % 2 === 0)
    kind = { clear: 'rain', storm: 'clear', rain: 'storm' }[kind] ?? kind
  if (p && ((p.z < -98 && p.x < 6) || northZone(p.x) === 0) && kind !== 'blood') kind = 'snow'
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
  const intensity = kind === 'clear' ? 0 : Math.min(1, age / 5, (until - h) * 6)
  const strike = (w.time + 3) % 13
  return {
    kind,
    intensity,
    until,
    strike,
    flash:
      kind === 'storm'
        ? intensity * (Math.exp(-strike * 6) + 0.45 * Math.exp(-Math.abs(strike - 0.34) * 16))
        : 0,
  }
}
