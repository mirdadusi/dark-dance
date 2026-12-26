import { MathUtils } from 'three'

// At contact the centre of a walking mage is 30 cm outside the solid
// footprint. Ease the cue away over the first half metre of retreat.
export const contactWeight = gap => 1 - MathUtils.smoothstep(gap, .42, .94)

export function boxContact(hero, x, z, w, d) {
  const dx = Math.max(0, Math.abs(x - hero.x) - w)
  const dz = Math.max(0, Math.abs(z - hero.z) - d)
  return dx >= .94 || dz >= .94 ? 0 : contactWeight(Math.sqrt(dx * dx + dz * dz))
}

// Shared by the translucent bark, granite and wall materials. Measure
// from the mage's boots in metres, independent of resolution and zoom.
// Fade the actual textured surface up from the base. No projected holes.
export const contactFooting = `
  float footing(float alpha, vec3 fromChest) {
    vec3 feet = fromChest + vec3(0., 1.08, 0.);
    // At a steep pitch the top of a boulder can project below the
    // boots. Keep that surface instead of looking through the rock.
    float height = min(feet.y, (mat3(viewMatrix) * feet).y);
    float low = 1. - smoothstep(.28, 1.02, height);
    float nearBase = 1. - smoothstep(5.76, 15.21, dot(feet.xz, feet.xz));
    return mix(alpha, 1., .98 * low * nearBase * smoothstep(0., .08, alpha));
  }
`
