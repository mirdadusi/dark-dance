import * as T from 'three'

// Shared faceted geometry and matrix scratch space. Each effect owns
// only the material and instanced draw, both released by the view.
const pose = new T.Object3D()
const crystal = new T.OctahedronGeometry(1)
const positions = crystal.attributes.position
const light = []
for (let i = 0; i < positions.count; i++) {
  const intensity =
    [1.54, 0.48, 1, 0.32, 0.82, 0.22, 1.38, 0.38][Math.floor(i / 3)] + Math.abs(positions.getY(i)) * 0.5
  light.push(intensity, intensity, intensity)
}
crystal.setAttribute('color', new T.Float32BufferAttribute(light, 3))
export function glowMaterial(color, side = T.FrontSide) {
  return new T.MeshBasicMaterial({
    color,
    side,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
  })
}

export function shards(color, n) {
  const mesh = new T.InstancedMesh(crystal, glowMaterial(color), n)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  return mesh
}
export function stamp(mesh, i, x, y, z, width, height, angle, lean) {
  pose.position.set(x, y, z)
  pose.rotation.set(lean, angle, 0, 'YXZ')
  pose.scale.set(width, height, width)
  pose.updateMatrix()
  mesh.setMatrixAt(i, pose.matrix)
}
