import * as T from 'three'

// A small HDR studio sky. Three prefilters the probe once for surface
// roughness, so polished armour and wet stone catch a sharper silver rim
// than fabric. Its ground hemisphere is dark, with two warm torch lobes.
export function reflectionProbe(scene, compact) {
  const size = compact ? 64 : 128
  const pixels = new Uint16Array(size * size * 2 * 4)
  const half = T.DataUtils.toHalfFloat
  for (let i = 0; i < size * 2; i++) {
    const angle = Math.PI * (i / size - 1)
    const x = Math.cos(angle),
      z = Math.sin(angle)
    const ridge = 0.057 + 0.06 * Math.sin(angle * 7) + 0.032 * Math.sin(angle * 17)
    for (let j = 0; j < size; j++) {
      const lat = Math.PI * (j / size - 0.5)
      const y = Math.sin(lat)
      const sky = T.MathUtils.smoothstep(y, ridge, ridge + 0.05)
      const glow = Math.exp(-Math.abs(y - 0.14) * 4.2)
      const light = 0.04 + sky * (0.58 + glow * 0.83)
      const sun = 42 * Math.pow(Math.max(0, (-0.63 * x - 0.41 * z) * Math.cos(lat) + 0.659 * y), 129)
      const edge = 13 * Math.pow(Math.max(0, (0.72 * x - 0.59 * z) * Math.cos(lat) + 0.365 * y), 29)
      const warm = 8 * Math.pow(Math.max(0, (0.13 * x + 0.978 * z) * Math.cos(lat) + 0.159 * y), 80)
      const k = (i + j * size * 2) * 4
      pixels[k] = half(0.53 * light + sun + edge * 0.29 + warm)
      pixels[k + 1] = half(0.76 * light + sun * 0.83 + edge * 0.71 + warm * 0.47)
      pixels[k + 2] = half(light + sun * 0.72 + edge + warm * 0.18)
      pixels[k + 3] = half(1)
    }
  }
  const texture = new T.DataTexture(pixels, size * 2, size, T.RGBAFormat, T.HalfFloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  scene.environment = texture
}
