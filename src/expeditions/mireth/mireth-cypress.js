import * as T from 'three'
import { stream } from '../../world/grove.js'
import { greatTrees, cityPiers, sides, crosslinks } from './mireth-obstacles.js'
import { grade, mirethHeight } from './mireth-terrain.js'
const { sin, cos, PI, abs } = Math
const TAU = 2 * PI,
  V = T.Vector3
const offset = (a, d, y = 0) => new V(d * cos(a), y, d * sin(a))
// Bend each spray under its own weight. The lower strands taper into moss.
// One immutable, alpha-cutout atlas is shared by the forest and both halls.
let tuftAtlas
function sprays() {
  if (tuftAtlas) return tuftAtlas
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  const rnd = stream(36091)
  c.lineCap = 'round'
  for (let i = 0; i < 78; i++) {
    const x = 34 + rnd() * 444,
      y = 113 + Math.pow(abs(245 - x) / 220, 2) * 83 + rnd() * 132
    const dr = (rnd() - 0.5) * 68
    c.beginPath()
    c.moveTo(256, 209)
    c.quadraticCurveTo(x, y - 98, x, y)
    c.strokeStyle = '#514c32'
    c.lineWidth = 1 + rnd() * 4
    c.stroke()
    const len = (i % 3 === 0 ? 47 : 115) + rnd() * 162
    let px = x,
      py = y
    for (let k = 0; k < 19; k++) {
      const t = k / 18
      const u = x + t * dr + 5 * sin(6 * t + i),
        v = y + t * len
      if (v > 492) break
      c.beginPath()
      c.moveTo(px, py)
      c.lineTo(u, v)
      c.strokeStyle = '#6b7139'
      c.lineWidth = 1.75
      c.stroke()
      px = u
      py = v
      const tilt = k % 2 ? 1 : -1
      const width = 7 + rnd() * 12,
        h = 12 + 15 * rnd()
      c.beginPath()
      c.moveTo(u, v)
      c.quadraticCurveTo(u + tilt * width, v - 6, u + tilt * width, v + h)
      c.quadraticCurveTo(u + tilt * 0.23 * width, v + h * 0.72, u, v)
      c.fillStyle = 'hsl(' + (67 + 42 * rnd()) + ' 39% ' + (17 + 15 * rnd() + 7 * t) + '%)'
      c.fill()
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return (tuftAtlas = tex)
}
function buffer() {
  const coords = [],
    uv = [],
    colors = [],
    indices = []
  return {
    add(p, u, v, c) {
      coords.push(p.x, p.y, p.z)
      uv.push(u, v)
      colors.push(c, c, c)
      return uv.length / 2 - 1
    },
    quad(a, b, c, d) {
      indices.push(a, b, c, a, c, d)
    },
    finish() {
      const g = new T.BufferGeometry()
      for (const [name, arr, size] of [
        ['position', coords, 3],
        ['uv', uv, 2],
        ['color', colors, 3],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(arr, size))
      g.setIndex(indices)
      g.computeVertexNormals()
      return g
    },
  }
}
// Parallel transport of each ring keeps fluted buttresses and crooked
// boughs round even at horizontal tangents. V follows true branch length.
function branch(buf, nodes, widths, sides, phase) {
  let length = 0,
    axis = new V(0.82, 0.09, 0.38)
  for (let i = 0; i < nodes.length; i++) {
    const p = nodes[i],
      d = nodes[i + 1] ?? p,
      prev = nodes[i - 1] ?? p
    const tangent = d.clone().sub(prev).normalize()
    if (i) length += prev.distanceTo(p)
    const side = tangent.clone().cross(axis).normalize()
    axis = side.clone().cross(tangent).normalize()
    for (let j = 0; j <= sides; j++) {
      const a = (j * TAU) / sides,
        r = widths[i] * (1 + 0.17 * sin(phase + 3 * a + 0.26 * i))
      const v = p
        .clone()
        .addScaledVector(axis, r * cos(a))
        .addScaledVector(side, r * sin(a))
      const k = buf.add(v, j / sides, length * 0.35, 0.72 + 0.22 * sin(phase + 3 * a + 0.45 * i))
      if (j && i) buf.quad(k - 2 - sides, k - 1 - sides, k, k - 1)
    }
  }
}
export function cypressGeometry(seed) {
  const trunk = buffer(),
    tufts = buffer(),
    rnd = stream(seed)
  function spray(center, angle, w, h) {
    const cross = offset(angle, w * 0.53),
      out = offset(angle - PI / 2, w * 0.25, -h)
    const a = center.clone().sub(cross),
      b = center.clone().add(cross)
    const k = tufts.add(a, 0, 1, 1.43)
    tufts.add(b, 1, 1, 1.42)
    tufts.add(b.add(out), 1, 0, 0.59)
    tufts.add(a.add(out), 0, 0, 0.71)
    tufts.quad(k, k + 1, k + 2, k + 3)
  }
  const axis = []
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    axis.push(offset(t * 3.1 + seed, t * (0.9 + rnd()), t * 21))
  }
  branch(trunk, axis, [2.1, 1.18, 0.92, 0.79, 0.64, 0.59, 0.43, 0.28, 0.05], 11, seed)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + rnd() * 0.23
    branch(
      trunk,
      [axis[1], offset(a, 0.86, 2), offset(a + 0.13, 1.5, 1.1), offset(a, 2.4, -0.23)],
      [0.44, 0.65, 0.56, 0.14],
      5,
      i,
    )
  }
  for (let i = 0; i < 15; i++) {
    const t = i / 15,
      a = i * 2.39 + seed,
      reach = (1.17 - 0.84 * t) * (3 + rnd() * 4.1)
    const p = axis[3 + Math.floor(t * 5)]
    const bend = p.clone().add(offset(a, reach * 0.32, 1 + rnd())),
      fork = p.clone().add(offset(a + 0.25, reach * 0.74, 0.36 + rnd() * 2))
    const tip = p.clone().add(offset(a, reach, 2 + rnd() * 3))
    const r = 0.18 + rnd() * 0.26
    branch(trunk, [p, bend, fork, tip], [r, 0.82 * r, 0.45 * r, 0.018], 5, i)
    const twig = fork.clone().add(offset(a + 1.25, 1.6, 1.8))
    branch(trunk, [bend, fork.clone().lerp(twig, 0.43), twig], [0.37 * r, 0.25 * r, 0.018], 4, i)
    const width = 2.4 + rnd() * 3
    for (const c of [tip, twig]) {
      for (let k = 0; k < 3; k++) {
        const dir = (k * PI) / 3 + a
        spray(c.clone().add(offset(dir, 0.3, 2.3)), dir, width, 2.4 + rnd() * 2.9)
      }
    }
  }
  return [trunk.finish(), tufts.finish()]
}

function wind(mat, clock, indoor, leaves, sight) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.uniforms.sight = sight
    s.vertexShader =
      'uniform float clock; varying float undergrowth;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 vec3 planted=(instanceMatrix*vec4(position,1.)).xyz;
 float gust=sin(.59*clock+.31*planted.x+.09*planted.z);
 transformed.x+=.003*max(0.,position.y-1.)*(gust+.25*sin(1.7*clock+.54*planted.z));
 ${leaves ? 'transformed.z+=.17*(1.-uv.y)*sin(.83*clock+.22*planted.x);' : ''}
 undergrowth=planted.y;
 `,
      )
    s.fragmentShader =
      'uniform vec3 sight; varying float undergrowth;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
 #include <clipping_planes_fragment>
 ${indoor ? 'if(viewMatrix[1].z>.49 && undergrowth>3.42) discard;' : ''}
 vec3 focus=(viewMatrix*vec4(sight,1.)).xyz;
 if (vViewPosition.z+focus.z<.24) {
 float sightRadius=length(vViewPosition.xy*abs(focus.z)/max(.1,vViewPosition.z)+focus.xy);
 if(sightRadius<2.48||vViewPosition.z<2.2) discard;
 }
 `,
      )
  }
  mat.emissive.setHex(leaves ? 0x0d1b14 : 0x160f0c)
  mat.customProgramCacheKey = () => 'mireth-tree-' + indoor + '-' + leaves
  return mat
}
export function woodlot(root, surface, indoor = false, texture = sprays()) {
  const clock = { value: 0 },
    sight = { value: new V() }
  const bark = wind(
    new T.MeshStandardMaterial({
      map: surface('rock_wall_08'),
      normalMap: surface('rock_wall_08', true),
      vertexColors: true,
      roughness: 0.88,
    }),
    clock,
    indoor,
    false,
    sight,
  )
  const bough = wind(
    new T.MeshLambertMaterial({ map: texture, alphaTest: 0.31, side: T.DoubleSide, vertexColors: true }),
    clock,
    indoor,
    true,
    sight,
  )
  const trees = cypressGeometry(indoor ? 351 : 712)
  const pieces = [],
    m = new T.Matrix4(),
    c = new T.Color(),
    up = new V(0, 1, 0)
  function grove(batch) {
    if (!batch.length) return
    const [wood, crown] = trees.map(
      (geometry, i) => new T.InstancedMesh(geometry, i ? bough : bark, batch.length),
    )
    for (const [i, [x, y, z, scale, colour, angle, inverted]] of batch.entries()) {
      m.makeRotationAxis(up, angle)
      if (inverted) m.multiply(new T.Matrix4().makeRotationZ(PI))
      m.scale(new V(scale, scale, scale)).setPosition(x, y, z)
      wood.setMatrixAt(i, m)
      crown.setMatrixAt(i, m)
      crown.setColorAt(i, c.setHex(colour))
      wood.setColorAt(i, c.setHex(inverted ? 0x838fb1 : 0x836142))
    }
    for (const mesh of [wood, crown]) {
      mesh.castShadow = mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      root.add(mesh)
      pieces.push(mesh)
    }
  }
  return {
    grove,
    pieces,
    tick: (t, p) => {
      clock.value = t
      if (p) sight.value.set(p.x, mirethHeight(p.x, p.z) + 1, p.z)
    },
  }
}
export function submergedForest(root, surface, texture) {
  const forest = woodlot(root, surface, false, texture)
  const rnd = stream(70614)
  const tones = [0x49b9b1, 0xacc386, 0xa6cba1, 0x50c58a, 0xffcb71]
  const shade = () => tones[Math.floor(rnd() * tones.length)]
  for (let from = -800; from < 800; from += 80) {
    const list = []
    const add = (x, y, z, k) => list.push([x, y, z, k, shade(), rnd() * TAU])
    for (const side of sides) {
      for (let j = 0; j < 27; j++) {
        const z = from + 80 * rnd()
        const x = j < 7 ? 19 + rnd() * 8 : 37 + rnd() * 71
        if (x < 33 && cityPiers.some(([a, b]) => z >= a - 3 && z <= b + 3)) continue
        add(side * x, -1.34, z, 0.54 + rnd() * 1.04)
      }
      for (let z = from + 8; z < from + 80; z += 21) {
        if (cityPiers.some(([a, b]) => z >= a - 3 && z <= b + 3) || crosslinks.some((p) => abs(p - z) < 7))
          continue
        add(7.23 * side, -0.84, z, 0.74 + rnd() * 0.58)
      }
    }
    for (const [x, z] of greatTrees) if (z >= from && z < from + 80) add(x, grade(z) - 0.4, z, 0.94)
    forest.grove(list)
  }
  return forest
}
