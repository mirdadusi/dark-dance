import { fogAt, MIRETH } from './mireth-plan.js'
import { crown, ramp } from './mireth-terrain.js'

// One continuous envelope controls the sky, low mist, motes and view distance.
// A canopy landing descends into the same air as the neighbouring causeway.
export function mirethAir(time, x, z) {
  const { t, warning, fog } = fogAt(time)
  const veil = ramp(t, 105, 110) * (1 - ramp(t, 145, 150))
  const clearance = ramp(x - MIRETH, 5, 9) * ramp(crown(z), 0.6, 4)
  const density = veil * (1 - 0.88 * clearance)
  const spores = ramp(t, 95, 98) * (1 - ramp(t, 143, 150))
  return {
    kind: fog ? 'fog' : 'clear',
    intensity: density,
    spores,
    warning,
    near: 16 - 9 * density,
    far: 128 - 80 * density,
    flash: 0,
    strike: 0,
  }
}
