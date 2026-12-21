import * as T from 'three'
import { stream } from '../../world/grove.js'
import { patina } from '../../render/patina.js'
import { ridge, grade } from './dhoram-terrain.js'
import { dhoramWidth, deckHalfLength } from './dhoram-obstacles.js'
import { stormSpans } from './dhoram-plan.js'
import { slag } from './dhoram-slag.js'
import { sides, basalt, iron, fire, copper, cable } from './dhoram-works.js'

const { sin, cos, abs, min, max, PI } = Math

// Join the two approaches precisely to the suspension deck at z ±18.
// The trailing three samples skirt the cliff down to the furnace floor.
export function shelfGeometry(from, to) {
  const pos = [],
    uv = [],
    idx = [],
    tints = []
  const width = 72,
    cols = width + 7
  for (let z = from; z <= to; z++) {
    const shelf = dhoramWidth(0, z)
    for (let i = -3; i <= width + 3; i++) {
      const side = Math.sign(i - width / 2)
      const edge = max(0, -i, i - width)
      const u = ((2 * max(0, min(i, width))) / width - 1) * shelf
      const x = u + side * [0, 0.34, 1.64, 4.52][edge]
      const y = ridge(u, z) - [0, 0.13, 4.59 + 0.47 * sin(z), 61][edge]
      pos.push(x, y, z)
      uv.push((x + (abs(u) > shelf - 0.01 ? edge * 0.32 : 0)) * 0.17, (z - y * 0.37) * 0.17)
      const tint = [1, 0.72, 0.56, 0.11][edge]
      tints.push(0.83 * tint, 0.74 * tint, 0.62 * tint)
      const a = pos.length / 3 - 1
      if (z > from && i > -3) idx.push(a - 1 - cols, a - 1, a, a - 1 - cols, a, a - cols)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
function floor(surface) {
  const mat = new T.MeshStandardMaterial({
    map: surface('cobblestone_floor_08'),
    normalMap: surface('cobblestone_floor_08', true),
    vertexColors: true,
    roughness: 0.71,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: patina() }
    s.uniforms.rock = { value: surface('rock_wall_08') }
    s.uniforms.rockN = { value: surface('rock_wall_08', true) }
    s.vertexShader =
      'varying vec3 bed;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bed=position;')
    s.fragmentShader =
      'uniform sampler2D grain,rock,rockN;varying vec3 bed;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 grit=texture2D(grain,bed.xz*.066).rg;
      vec2 seams=texture2D(grain,bed.zx*.017).rg;
      float city=max(smoothstep(220.,239.,bed.z),1.-smoothstep(-146.,-118.,bed.z));
      float shoulder=smoothstep(4.,8.,abs(bed.x)+1.85*(grit.r-.5));
      float rockWeight=shoulder*(1.-city)+.71*city*smoothstep(21.,41.,abs(bed.x));
      vec3 basalt=texture2D(rock,vMapUv*1.35).rgb;
      vec3 paving=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=mix(paving*vec3(.76,.80,.85),basalt*vec3(.58,.46,.41),rockWeight)*(.59+.56*seams.x+.46*grit.y);
      float wet=smoothstep(.43,.64,seams.x+.26*(grit.x-.5));
      diffuseColor.rgb*=1.-wet*.34;
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 n=mix(texture2D(normalMap,vNormalMapUv).rgb,texture2D(rockN,vMapUv*1.35).rgb,rockWeight);
      normal=normalize(tbn*(2.*n-1.));
    `,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.79-.56*wet;')
  }
  return mat
}
// Jointed, hexagonal basalt. One indexed surface per longitudinal sector,
// with hard edges between faces but continuous vertical bands of pigment.
export function flutes(seed, from, to) {
  const rand = stream(seed),
    pos = [],
    tints = [],
    uv = [],
    idx = []
  function stack(x, z, r, top, lean) {
    const h = top + 44
    const c = 0.16 + rand() * 0.21
    const a = rand() * 0.6
    const foot = rand() * 0.17
    for (let j = 0; j < 6; j++) {
      const tint = c * (0.6 + 0.55 * rand())
      const bottom = pos.length / 3
      for (let k = 0; k < 4; k++) {
        const v = [0, 0.58, 0.96, 1][k]
        const size = r * [1.26, 1 + foot, 1, 0.78][k]
        for (let n = j; n <= j + 1; n++) {
          const angle = (n * PI) / 3 + a
          const X = x + cos(angle) * size + lean * v,
            Z = z + sin(angle) * size
          const y = v * h - 44 + 0.39 * cos(angle * 2)
          pos.push(X, y, Z)
          uv.push((n - j) * r * 0.23, y * 0.119)
          tints.push(tint * (1.21 - 0.56 * v), tint * (0.42 + 0.26 * v), tint * (0.31 + 0.51 * v))
        }
        if (k) {
          const i = bottom + 2 * k
          idx.push(i - 2, i, i - 1, i - 1, i, i + 1)
        }
      }
      pos.push(x + lean, top, z)
      uv.push(0.18, 0.04)
      tints.push(0.28, 0.26, 0.23)
      idx.push(bottom + 6, bottom + 8, bottom + 7)
    }
  }
  for (const s of sides)
    for (let z = from; z < to; z += 3.8) {
      const approach = dhoramWidth(0, z)
      const top = ridge(approach * s, z)
      stack(s * (approach + 3.99), z, 2.4, top - 5 + rand() * 5.4, 0)
      if (approach > 31) stack(s * (approach + 8.9), z, 4.2, top - 6 + rand() * 12, s * 1.83)
      const base = grade(z) + 27 + 15 * sin(z * 0.081 + s) + 12 * cos(z * 0.153)
      const x = s * (76 + 11 * cos(z * 0.053 + s) + 7 * rand())
      stack(x, z, 8.75, base + rand() * 23, s * 5.31)
      for (let j = 1; j <= 3; j++) stack(x + s * (13 + j * 3), z + j * 1.3, 5.25, base + rand() * 48, s * 8.1)
    }
  const g = new T.BufferGeometry()
  for (const [name, vals, size] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', tints, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(vals, size))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function gorge(root, piece, surface) {
  const cliffs = new T.MeshStandardMaterial({
    map: surface('rock_wall_08'),
    normalMap: surface('rock_wall_08', true),
    roughness: 0.86,
    vertexColors: true,
    side: T.DoubleSide,
  })
  cliffs.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying float depthBelow;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n depthBelow=position.y;')
    s.fragmentShader =
      'varying float depthBelow;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float heat=1.-smoothstep(-39.,2.,depthBelow);
     outgoingLight+=heat*heat*vec3(.71,.096,.018);
     #include <opaque_fragment>
   `,
      )
  }
  const mat = floor(surface)
  let from = -321
  for (const stop of [...stormSpans].sort((a, b) => a - b).concat(321 + deckHalfLength)) {
    const shelf = new T.Mesh(shelfGeometry(from, stop - deckHalfLength), mat)
    from = stop + deckHalfLength
    shelf.name = 'Black basalt shelf'
    shelf.receiveShadow = true
    root.add(shelf)
  }
  for (let z = -330; z < 330; z += 66) {
    const mesh = new T.Mesh(flutes(3581 + z, z, z + 66), cliffs)
    mesh.receiveShadow = true
    root.add(mesh)
  }
  const lava = slag(root)
  lava.sheet(0, -39, 0, 190, 680, 0.44)
  const rand = stream(41197)
  for (const z of stormSpans)
    for (const s of sides) {
      const x = s * 56
      const base = grade(z)
      const top = base + 11
      piece((b) => {
        // Towers and spillways built out from the sheer furnace walls.
        b.drum('stone', basalt, x, (top - 42) / 2, z, 7, 9, top + 42, 9)
        for (let j = 0; j < 4; j++)
          b.drum('metal', iron, x, top - j * 6, z, 7.23 + j * 0.17, 7.23 + j * 0.17, 0.65, 9)
        for (let j = 0; j < 11; j++) {
          const a = (2 * PI * j) / 11
          b.box('glow', fire, x + 6.84 * cos(a), top - 2.85, z + 6.84 * sin(a), 1.25, 3.54, 0.48, PI / 2 - a)
        }
        b.drum('roof', copper, x, top + 5.23, z, 0.24, 7.92, 10, 9)
        cable(b, [x, top, z], [s * 9, base + 11, z - 17], 8.3, 0.27)
        cable(b, [x, top, z], [s * 9, base + 11, z + 17], 8.3, 0.27)
        for (const k of sides) {
          const u = x - s * 7,
            v = z + k * 2
          const h = base + 3 + rand() * 2
          b.box('metal', iron, u, h, v, 4.8, 2, 2.6)
          b.box('glow', fire, u - s * 2.33, h, v, 0.33, 1.31, 1.72)
          lava.sheet(u - s * 2.57, (h - 40) / 2, v, 1.62, h + 40, 4.2, true, PI / 2)
        }
      })
    }
  return lava.compile()
}
