import * as T from 'three'

// A low-frequency prefiltered sky and soft bounce from below the horizon.
// The key light supplies the only sharp celestial highlight on armour.
// Orient its broad, north-facing skylight at the same azimuth in weather.js.
export function reflectionProbe(scene, compact) {
  const size = compact ? 64 : 128
  const pixels = new Uint16Array(size * size * 2 * 4)
  const half = T.DataUtils.toHalfFloat
  for (let i = 0; i < size * 2; i++) {
    const angle = Math.PI * (i / size - 1)
    const z = Math.sin(angle)
    const ridge = 0.057 + 0.06 * Math.sin(angle * 7) + 0.032 * Math.sin(angle * 17)
    for (let j = 0; j < size; j++) {
      const lat = Math.PI * (j / size - 0.5)
      const y = Math.sin(lat)
      const sky = T.MathUtils.smoothstep(y, ridge, ridge + 0.05)
      const glow = Math.exp(-Math.abs(y - 0.14) * 4.2)
      const light = 0.04 + sky * (0.58 + glow * 0.83)
      const overcast = 1.65 * Math.pow(Math.max(0, -0.75 * z * Math.cos(lat) + 0.66 * y), 4)
      const rim = 1.35 * glow * sky
      const bounce = 0.32 * (1 - sky) * (1 + y)
      const k = (i + j * size * 2) * 4
      pixels[k] = half(0.53 * light + overcast + rim * 0.38 + bounce)
      pixels[k + 1] = half(0.76 * light + overcast * 0.94 + rim * 0.66 + bounce * 0.52)
      pixels[k + 2] = half(light + overcast * 0.89 + rim + bounce * 0.23)
      pixels[k + 3] = half(1)
    }
  }
  const texture = new T.DataTexture(pixels, size * 2, size, T.RGBAFormat, T.HalfFloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  scene.environment = texture
}
