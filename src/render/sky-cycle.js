import { solarHour } from '../core/almanac.js'
import { weatherAmount } from '../world/climate.js'
import { cloudAlong } from './sky-clouds.js'
import { MathUtils } from 'three'

const { smoothstep } = MathUtils
const tilt = 0.53

// X is east, -Z is north. The moon rises opposite the setting sun.
// Direct intensity reaches zero before the light changes hemispheres.
export function skyCycle(world, air = {}, out = {}) {
  const arc = ((solarHour(world) - 6) * Math.PI) / 12
  const elevation = Math.sin(arc)
  const night = elevation < 0
  const x = Math.cos(arc) * (night ? -1 : 1)
  const y = Math.abs(elevation) * Math.cos(tilt)
  const z = -elevation * Math.sin(tilt)
  const day = smoothstep(elevation, -0.32, 0.37)
  const twilight = 1 - smoothstep(Math.abs(elevation), 0.012, 0.45)
  const eclipse = air.eclipse ?? 0
  const cover = weatherAmount(air, 'storm') + .72 * weatherAmount(air, 'rain') +
    .65 * weatherAmount(air, 'snow') + .34 * weatherAmount(air, 'fog')
  const drift = world.time * 0.0048
  const cloud = cloudAlong(x, y, z, drift, cover)
  const direct = smoothstep(y, 0.018, 0.162) * (1 - eclipse) * (1 - 0.84 * cover) * (1 - 0.974 * cloud)
  return Object.assign(out, { x, y, z, day, twilight, night, eclipse, arc, direct, cover, cloud, drift })
}
