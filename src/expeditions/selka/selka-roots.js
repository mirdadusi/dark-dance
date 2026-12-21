import * as T from 'three'
import { stream } from '../../render/world/grove.js'
import { patina } from '../../render/patina.js'

const { sin, cos, PI, max, min, abs } = Math

// Parallel-transport the cross sections around the bend so the flutes
// and grain run continuously from the flared foot to the crown.
export function cedarRoots(root, b, sap) {
  const random = stream(81204),
    position = [],
    color = [],
    uv = [],
    index = []
  const vector = new T.Vector3()
  function branch(points, radius, shoot = false) {
    const curve = new T.CatmullRomCurve3(points)
    curve.arcLengthDivisions = 68
    const rows = shoot ? 10 : 29,
      sides = shoot ? 7 : 22
    const { normals, binormals } = curve.computeFrenetFrames(rows, false)
    const phase = 2 * PI * random(),
      warm = 0.46 + 0.39 * random()
    const bark = new T.Color(0x9d6546).lerp(new T.Color(0xb7a783), warm)
    for (let j = 0; j <= rows; j++) {
      const v = j / rows,
        center = curve.getPointAt(v)
      const thick = radius * (1 - v * 0.97) * (1 + 0.44 * Math.exp(-v * 10) + 0.1 * sin(v * 13 + phase))
      for (let i = 0; i <= sides; i++) {
        const angle = (2 * PI * i) / sides
        const theta = angle + 0.13 * sin(7 * v + phase) + 0.91 * v
        const ridge = 0.61 * sin(angle * 5 + phase) + 0.39 * cos(angle * 8 + phase + v * 3)
        const r = thick * (1 + 0.24 * ridge + 0.067 * sin(3 * angle + v * 6))
        vector
          .copy(center)
          .addScaledVector(normals[j], r * cos(theta))
          .addScaledVector(binormals[j], r * sin(theta))
        // Soften distant boughs behind the open dial and darken damp roots.
        const aperture = T.MathUtils.smoothstep(Math.hypot(vector.x, vector.y - 10.24), 6.5, 13)
        const light =
          (0.56 + 0.42 * ridge) * (0.4 + 0.6 * min(1, max(0, vector.y * 0.38))) * (0.23 + 0.77 * aperture)
        const k = position.length / 3
        position.push(vector.x, vector.y, vector.z)
        color.push(bark.r * light, bark.g * light, bark.b * light)
        uv.push(((shoot ? 1 : 3) * i) / sides, v * (shoot ? 0.54 : 1.55))
        if (i && j) index.push(k - sides - 2, k - sides - 1, k, k - sides - 2, k, k - 1)
      }
    }
    return curve
  }

  for (let i = 0; i < 17; i++) {
    const a = PI * (0.32 + i * 0.085)
    const phase = 2 * PI * random()
    const path = []
    for (let j = 0; j <= 9; j++) {
      const v = j / 9
      const angle = a + 0.16 * sin(10 * v + phase) + 0.31 * v
      const radius = 26 - 21 * v ** 1.95 + 1.82 * sin(phase + v * 7)
      const x = radius * sin(angle),
        y = -2.9 + 29.7 * v
      let z = -42 + 0.87 * radius * cos(angle)
      // Leave the entire bronze dial clear even at a shoulder-height pitch.
      if (z < -42 && abs(x) < 13 && y < 20) z = min(z, -60.4)
      path.push(new T.Vector3(x, y, z))
    }
    const size = 2.75 + random() * 1.23
    const trunk = branch(path, size)
    for (let j = 0; j < 5; j++) {
      const v = 0.12 + j * 0.149 + 0.084 * random(),
        point = trunk.getPointAt(v)
      const sign = j % 2 ? 1 : -1
      const inward = new T.Vector3(-sin(a), 0, -cos(a))
      const offset = new T.Vector3(cos(a), 0, -sin(a))
      const fork = []
      const fall = j > 1 && random() < 0.63
      for (let m = 0; m <= 5; m++) {
        const f = m / 5
        const reach = 2.9 * f + 1.63 * sin(f * PI)
        const sideways = sign * (f * 6.6 + sin(f * 6 + phase) * f * 1.54)
        const p = point.clone().addScaledVector(inward, reach).addScaledVector(offset, sideways)
        p.y += fall ? f * 1.1 - f * f * 7.9 : sin(f * 5) * 1.62 + f * 6.4
        if (p.z < -49 && abs(p.x) < 11 && p.y < 20) p.z = min(p.z, -58.3)
        fork.push(p)
      }
      branch(fork, (fall ? 0.24 : 0.42) * size * (1 - v), true)
      if (fall) {
        const end = fork[5]
        b.sphere('glow', sap, end.x, end.y, end.z, 0.104, 0.32, 0.115)
        b.light(end.x, end.y, end.z, sap, 4, 1.52)
      }
    }
  }

  const g = new T.BufferGeometry()
  for (const [name, values, n] of [
    ['position', position, 3],
    ['uv', uv, 2],
    ['color', color, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(values, n))
  g.setIndex(index)
  g.computeVertexNormals()
  const bark = new T.MeshStandardMaterial({ roughness: 0.81, map: patina(), vertexColors: true })
  const focus = { value: new T.Vector3() }
  bark.onBeforeCompile = (s) => {
    s.uniforms.focus = focus
    s.fragmentShader =
      'uniform vec3 focus;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     vec3 toMage=(viewMatrix*vec4(focus,1.)).xyz+vViewPosition;
     float overhead=smoothstep(.35,.52,viewMatrix[1].z);
     float occlusion=1.-smoothstep(.0,1.3,toMage.z);
     float fleck=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(max(overhead,occlusion)>fleck)discard;
     vec3 twist=texture2D(map,vMapUv*vec2(.36,.79)).rgb;
     vec2 barkUV=vMapUv+vec2(.092*twist.x,.036*twist.y);
     vec3 fibre=texture2D(map,barkUV*vec2(2.84,.77)).rgb;
     float grooves=smoothstep(.22,.62,.48*fibre.r+.52*fibre.g);
     diffuseColor.rgb*=(.28+.84*grooves)*(.62+.85*twist.y+.31*(fibre.b-.5));
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     float rim=1.-abs(dot(normal,normalize(vViewPosition)));
     outgoingLight+=diffuseColor.rgb*vec3(.079,.101,.12)+vec3(.013,.062,.054)*rim*rim;
     #include <opaque_fragment>
   `,
        )
  }
  const mesh = new T.Mesh(g, bark)
  mesh.name = 'Fluted cedar canopy'
  root.add(mesh)
  return (hero) => focus.value.set(hero.x, 1.18, hero.z)
}
