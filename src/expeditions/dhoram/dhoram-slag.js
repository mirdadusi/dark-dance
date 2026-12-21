import * as T from 'three'
import { patina } from '../../render/patina.js'

// Each stream is a rectangular plane with UVs measured in metres.
// A single shared phase displaces the emissive channels inside a crust.
// A fall and the horizontal bed meet in a hot white seam.
export function slag(root) {
  const positions = [],
    uv = [],
    index = [],
    rate = [],
    clock = { value: 0 }
  function sheet(x, y, z, width, length, flow = 1, vertical = false, yaw = 0) {
    const start = positions.length / 3,
      a = Math.cos(yaw),
      b = Math.sin(yaw)
    for (const u of [-0.5, 0.5])
      for (const v of [-0.5, 0.5]) {
        const along = v * length
        positions.push(
          x + a * u * width + (vertical ? 0 : b * along),
          y - (vertical ? along : 0),
          z - b * u * width + (vertical ? 0 : a * along),
        )
        uv.push(u * width + x * 0.97, along + z * 0.87)
        rate.push(flow)
      }
    index.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
  }
  function compile() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('rate', new T.Float32BufferAttribute(rate, 1))
    geo.setIndex(index)
    const m = new T.MeshBasicMaterial({ side: T.DoubleSide, map: patina() })
    m.onBeforeCompile = (s) => {
      s.uniforms.slagTime = clock
      s.vertexShader =
        'attribute float rate;varying float vRate;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRate=rate;')
      s.fragmentShader =
        'uniform float slagTime;varying float vRate;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
       vec2 p=vMapUv;
       p.y-=slagTime*vRate;
       float spill=smoothstep(.8,2.,abs(vRate));
       p*=mix(vec2(.108,.113),vec2(.31,.035),spill);
       vec2 warp=texture2D(map,p*.57+vec2(.018*slagTime,.11)).rg-.5;
       p+=warp*.24;
       vec3 plates=texture2D(map,p).rgb;
       vec3 veins=texture2D(map,2.38*p+vec2(0.,-.032*slagTime)).rgb;
       float heat=.64*plates.r+.26*veins.r+.10*plates.g+spill*.092;
       vec3 c=mix(vec3(.026,.012,.018),vec3(.46,.036,.006),smoothstep(.275,.48,heat));
       c=mix(c,vec3(3.21,.26,.004),smoothstep(.445,.543,heat));
       c+=vec3(2.36,.74,.03)*smoothstep(.565,.733,heat);
       float crack=1.-smoothstep(.004,.023,abs(veins.g-.66));
       c+=crack*vec3(1.7,.19,.012)*smoothstep(.38,.54,heat);
       diffuseColor.rgb=c;
     `,
        )
    }
    const mesh = new T.Mesh(geo, m)
    mesh.name = 'Molten channels'
    root.add(mesh)
    return (t) => (clock.value = t)
  }
  return { sheet, compile }
}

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
