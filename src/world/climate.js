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
