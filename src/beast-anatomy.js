// Bind-space fur strips share the character draw, skinning and pigment map.
// Keep the roots buried and dark. Fold each strip over its centreline, then let
// the last third droop. A single tapered strip carries many guard hairs.
export function tuft(g, dye, root, reach, across, lift) {
  const [x, y, z] = root
  const [dx, dy, dz] = reach
  const [w, h, d] = across
  g.grid([dye, 0.03, -12], 2, 4, (u, t) => {
    const bow = Math.sin(Math.PI * t)
    const span = (u * 2 - 1) * (1.01 - t ** 1.33)
    const ridge = (1 - 2 * Math.abs(u - 0.5)) * (0.32 + 0.68 * bow)
    return [
      x + dx * t + w * span + 0.073 * dx * ridge,
      y + dy * t + h * span + lift * (bow + 0.16 * ridge),
      z + dz * t + d * span - 0.059 * dz * ridge,
      0.23 + 0.61 * t + 0.48 * bow + 0.21 * ridge,
    ]
  })
}

// The dark corners of the open mouth bridge the skull and moving jaw.
// Blend in bind space to keep the cheeks closed during a howl or bite.
export function throat(g, width) {
  g.grid([0x391922, 0.06, -5], 16, 5, (u, t) => {
    const a = Math.PI * u
    return [
      width * Math.cos(a) * (1 - 0.22 * t),
      1.182 - 0.085 * t,
      1.117 - 0.157 * Math.sin(a),
      0.21 + 0.39 * Math.abs(Math.cos(a)),
      ['head', 'jaw', t],
    ]
  })
}

// Follow the four neighbouring control rings, including radius, so the tip
// and keratin ridges can curl without a hard elbow between every segment.
export function hornCurve(rings, steps = 3) {
  const last = rings.length - 1
  const result = []
  for (let i = 0; i < last; i++) {
    const a = rings[Math.max(i - 1, 0)]
    const b = rings[i]
    const c = rings[i + 1]
    const d = rings[Math.min(i + 2, last)]
    for (let j = 0; j < steps; j++) {
      const t = j / steps
      result.push(
        b.map((v, k) => {
          const rise = (c[k] - a[k]) * 0.5
          const fall = (d[k] - b[k]) * 0.5
          return v + (c[k] - v) * t * t * (3 - 2 * t) + t * (1 - t) * (rise * (1 - t) - fall * t)
        }),
      )
    }
  }
  result.push(rings[last])
  return result
}
