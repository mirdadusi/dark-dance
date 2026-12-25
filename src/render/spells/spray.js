import * as T from 'three'

// Keep the random velocities at the precision of the original JS numbers.
// The private position buffer alone needs to cross to the graphics driver.
export function createSpray(effect, glowMap, random = Math.random) {
  return function spray(where, color, count, radius, life = 0.58) {
    const velocities = new Float64Array(3 * count)
    for (let i = 0; i < velocities.length; i += 3) {
      const angle = random() * (2 * Math.PI)
      const reach = 0.18 + random() * 0.82
      velocities[i] = Math.cos(angle) * radius * reach
      velocities[i + 1] = 0.2 + random() * radius
      velocities[i + 2] = Math.sin(angle) * radius * reach
    }
    const position = new T.BufferAttribute(new Float32Array(velocities.length), 3).setUsage(T.DynamicDrawUsage)
    const points = new T.Points(
      new T.BufferGeometry().setAttribute('position', position),
      new T.PointsMaterial({
        color,
        size: 0.185,
        map: glowMap,
        transparent: true,
        toneMapped: false,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    points.frustumCulled = false
    points.userData.ownGeometry = true
    effect(points, where, life, (obj, f) => {
      const fall = 1.6 * f * f
      const { array } = position
      for (let i = 0; i < array.length; i += 3) {
        array[i] = velocities[i] * f
        array[i + 1] = velocities[i + 1] * f - fall
        array[i + 2] = velocities[i + 2] * f
      }
      position.needsUpdate = true
      obj.material.opacity = 1 - f
    })
  }
}
