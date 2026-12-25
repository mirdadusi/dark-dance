import { BufferAttribute } from 'three'

// Indexed triangles with separate Float32 positions. Keep Three's cross
// product and summation order for the fine face seams and cave lighting.
// Callers can yield after each 8192 triangles or vertices.
export function* stageNormals(g) {
  const pos = g.attributes.position.array
  const indices = g.index.array
  const normals = new Float32Array(pos.length)
  for (let i = 0; i < indices.length; i += 3) {
    if (i && i % 24576 === 0) yield
    const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3
    const x = pos[c] - pos[b], y = pos[c + 1] - pos[b + 1], z = pos[c + 2] - pos[b + 2]
    const u = pos[a] - pos[b], v = pos[a + 1] - pos[b + 1], w = pos[a + 2] - pos[b + 2]
    const nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u
    normals[a] += nx
    normals[a + 1] += ny
    normals[a + 2] += nz
    normals[b] += nx
    normals[b + 1] += ny
    normals[b + 2] += nz
    normals[c] += nx
    normals[c + 1] += ny
    normals[c + 2] += nz
  }
  for (let i = 0; i < normals.length; i += 3) {
    if (i && i % 24576 === 0) yield
    const x = normals[i], y = normals[i + 1], z = normals[i + 2]
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    normals[i] *= scale
    normals[i + 1] *= scale
    normals[i + 2] *= scale
  }
  g.setAttribute('normal', new BufferAttribute(normals, 3))
}
