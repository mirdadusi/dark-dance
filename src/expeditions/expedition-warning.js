import * as T from 'three'

// A hazard strip is sized from the gameplay bounds. Thin stripes repeat
// along the floor to keep the warning legible under a colour filter.
export function warning(root, strips, y, z, length) {
  const geometry = new T.BufferGeometry(),
    verts = [],
    index = [],
    uv = []
  for (const [x, width] of strips) {
    const start = verts.length / 3
    for (const a of [-0.5, 0.5])
      for (const b of [-0.5, 0.5]) {
        verts.push(x + a * width, y, z + b * length)
        uv.push(a * width, b * length)
      }
    index.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.61,
    color: 0xff7c21,
    depthWrite: false,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 tile;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n tile=uv;')
    shader.fragmentShader =
      'varying vec2 tile;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float seam=sin(5.*tile.x + 3.*tile.y);
     outgoingLight=mix(outgoingLight,vec3(3.12,2.15,1.3),smoothstep(.88,.93,seam));
     #include <opaque_fragment>
   `,
      )
  }
  const mesh = new T.Mesh(geometry, mat)
  mesh.visible = false
  mesh.renderOrder = 2
  root.add(mesh)
  return (remaining) => {
    mesh.visible = remaining > 0
    mat.opacity = 0.45 + 0.15 * Math.cos(remaining * 14)
  }
}
