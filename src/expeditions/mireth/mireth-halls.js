import * as T from 'three'
import { stream } from '../../world/grove.js'
import { woodlot } from './mireth-cypress.js'
import { pool } from './mireth-canals.js'
import { ribs, lantern, brass, copper, mint, honey, ink, stone, timber, rose } from './mireth-lanterns.js'
import { sides } from './mireth-obstacles.js'
import { rooted, falsePool, beds, GROVE } from './mireth-plan.js'
import { mirethFight, mirethLord } from './mireth-encounters.js'
const { cos, sin, PI, abs } = Math
const TAU = 2 * PI
const petal = 0xf08d9d,
  ice = 0x94cfff
// A reflection makes the two pools look alike. In the first one the
// inlaid knots run down towards the roots. In the other the trunk ends.
function mirror(b, x, z, r, truePool) {
  const colour = truePool ? mint : ice
  b.drum('metal', brass, x, 0.102, z, r, r, 0.021, 48)
  b.drum('glow', colour, x, 0.12, z, r - 0.14, r - 0.14, 0.017, 48)
  b.drum('tile', 0x153539, x, 0.126, z, r - 0.24, r - 0.24, 0.024, 48)
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    b.box('metal', brass, x + r * sin(a), 0.141, z + r * cos(a), 0.12, 0.06, i % 3 === 0 ? 0.81 : 0.37, a)
  }
  for (const s of sides) {
    const end = z - r * 0.83
    b.beam('metal', brass, x, 0.16, z + r * 0.18, x + s * r * 0.44, 0.16, end, 0.12)
    for (let i = 0; i < 4; i++) {
      const v = (i + 1) * r * 0.16
      b.beam('metal', copper, x + v * 0.49 * s, 0.16, z - v, x + v * 1.03 * s, 0.16, z - v * 0.68, 0.1)
    }
    if (!truePool) continue
    for (let i = 0; i < 3; i++) {
      const u = x + s * (i * 0.23 + 0.07) * r,
        v = z + r * (0.79 - i * 0.19)
      b.beam('glow', mint, x, 0.16, z, u, 0.16, v, 0.096)
      b.beam('metal', brass, u, 0.16, v, u + r * 0.19 * s, 0.16, v + 0.3, 0.12)
    }
  }
}
function rest(b, x, z, k, colour) {
  b.drum('stone', ink, x, 0.28, z, 0.67, 0.95, 0.45, 8)
  b.drum('metal', brass, x, 0.54, z, 0.73, 0.68, 0.092, 8)
  for (const s of sides) {
    b.beam('metal', copper, x + s * 0.23, 0.57, z, x + s * 0.46, 1.21, z, 0.13)
    b.beam('metal', brass, x + s * 0.46, 1.21, z, x + s * 0.24, 1.7, z, 0.067)
  }
  if (k === 0) lantern(b, x, 1.17, z, colour, 0.79, true)
  else if (k === 1) {
    for (let i = 0; i < 9; i++) {
      const a = (i * TAU) / 9
      b.beam(
        'glow',
        ice,
        x + 0.32 * sin(a),
        0.77,
        z + 0.32 * cos(a),
        x + 0.32 * sin(a + 1.6),
        2.15,
        z + 0.32 * cos(a + 1.6),
        0.036,
      )
    }
  } else if (k === 2) {
    b.beam('metal', brass, x - 0.52, 1, z, x + 0.52, 1.53, z, 0.13)
    b.beam('glow', colour, x - 0.14, 0.89, z, x + 0.53, 2.13, z, 0.16)
    b.beam('metal', ink, x - 0.37, 0.57, z, x - 0.14, 0.89, z, 0.17)
  } else {
    for (let i = 0; i < 9; i++)
      b.drum(i % 3 ? 'metal' : 'glow', i % 3 ? brass : colour, x, 0.74 + 0.1 * i, z, 0.3, 0.28, 0.091, 10)
  }
}
function chamber(b, royal) {
  const light = royal ? petal : mint
  const floor = royal ? 0x4e3d39 : 0x263e48
  b.box('stone', ink, 0, -1.69, -19, 60, 0.44, 116)
  b.box('stone', ink, 0, 31, -19, 60, 0.98, 116)
  b.box('tile', floor, 0, -0.28, -42, 48, 0.76, 44)
  b.box('tile', floor, 0, -0.28, 3.55, 20, 0.76, 47.1)
  b.box('tile', floor, 0, -0.28, 19, 24, 0.76, 16)
  b.box('stone', ink, 0, 15, 28.2, 60, 32, 1)
  b.box('stone', ink, 0, 15, -67, 60, 32, 1)
  for (const s of sides) {
    b.box('stone', ink, 28 * s, 15, -19, 1, 32, 116)
    for (const x of [1.73, 2, 7.44]) b.box('metal', brass, s * x, 0.11, 3.5, 0.088, 0.03, 47)
    b.box('stone', stone, s * 9.7, 0.32, 4, 0.66, 0.58, 47)
    for (const z of [22, 13, 3, -8, -17]) {
      const x = 8.85 * s
      b.drum('stone', stone, x, 9, z, 0.54, 0.91, 18, 8)
      for (let i = 0; i < 3; i++)
        b.drum(
          'metal',
          i === 1 ? brass : copper,
          x,
          0.47 + i * 0.33,
          z,
          0.91 - i * 0.06,
          1.03 - i * 0.06,
          0.31,
          8,
        )
      lantern(b, x - s * 0.89, 3.92, z, light, 1.74, true)
      for (const q of sides) b.beam('metal', brass, x, 6.32, z, x + q * 0.71, 12.8, z, 0.16)
      if (s < 0) {
        ribs(b, 0, 7, z, 8.85, 13, 0.64, stone, 'stone')
        ribs(b, 0, 7, z + 0.57, 8.85, 13, 0.12, brass)
        b.beam('metal', brass, 0, 20, z, 0, 9, z, 0.056)
        b.sphere('glow', royal ? honey : ice, 0, 8.4, z, 0.57, 1.18, 0.57, true)
      }
    }
    for (let z = -24; z >= -62; z -= 9) {
      const x = s * 21.5
      b.drum('stone', stone, x, 10, z, 0.85, 1.5, 20, 10)
      for (let i = 0; i < 3; i++)
        b.drum(
          'metal',
          i === 1 ? brass : copper,
          x,
          0.65 + i * 0.42,
          z,
          1.53 - i * 0.13,
          1.75 - i * 0.13,
          0.47,
          10,
        )
      b.drum('metal', brass, x, 12, z, 1.04, 1.04, 0.42, 10)
      lantern(b, x - s * 1.18, 5.95, z, light, 3, true)
      if (s < 0) {
        ribs(b, 0, 9, z, 21.5, 20, 0.89, ink, 'stone')
        ribs(b, 0, 9, z + 0.72, 21.5, 20, 0.16, brass)
      }
    }
  }
  for (const z of [16, -32]) {
    if (!royal) {
      const practice = z > 0
      mirror(b, rooted.u, z, practice ? 2.86 : rooted.r, true)
      mirror(b, practice ? 4 : falsePool.u, z, practice ? 2.86 : falsePool.r, false)
    }
    rest(b, -4, z, royal ? 2 : 0, light)
    rest(b, 4, z, royal ? 3 : 1, honey)
  }
}
function throne(b) {
  for (let i = 0; i < 4; i++)
    b.box('stone', stone, 0, 0.37 + 0.51 * i, -64.7, 14 - 1.6 * i, 0.51, 4.2 - i * 0.81)
  b.box('stone', ink, 0, 3.3, -64.4, 6, 2.7, 3)
  b.box('banner', rose, 0, 8.75, -65.13, 5.23, 9.21, 1)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.82
    b.beam('metal', brass, x, 1.8, -65.69, x * 1.7, 19 - 1.7 * abs(i), -65.69, 0.46)
    b.sphere('glow', honey, x * 1.7, 19 - 1.7 * abs(i), -65.69, 0.3, 0.76, 0.3)
  }
  for (const s of sides) {
    b.drum('metal', copper, s * 3.49, 4.1, -63.86, 0.75, 1, 6.3, 9)
    lantern(b, s * 3.49, 8, -63.86, honey, 2.2, true)
  }
  for (const bed of beds) {
    const { u, z, halfX, halfZ } = bed
    b.box('stone', 0x617556, u, 0.18, z, halfX * 2, 0.17, halfZ * 2)
    for (const s of sides) b.box('metal', brass, u + s * (halfX - 0.13), 0.27, z, 0.2, 0.04, halfZ * 2)
    for (let i = 0; i < 6; i++) b.box('metal', copper, u, 0.28, z + 13 - i * 5.25, 4.96, 0.032, 0.085)
  }
  for (const lane of [-12, 0, 12]) {
    b.box('tile', 0x18111f, lane, 0.119, -42, 3.33, 0.034, 43.9)
    for (const s of sides) b.box('metal', copper, lane + 1.69 * s, 0.15, -42, 0.07, 0.092, 43.9)
  }
  for (let z = -56; z <= 3; z += 6)
    for (const s of sides) {
      const x = s * (z > -19 ? 12.62 : 17.44)
      b.drum('stone', stone, x, 0.36, z, 1, 0.64, 1.67, 9)
      b.drum('metal', brass, x, 1.24, z, 1.14, 1.14, 0.21, 9)
      b.drum('wood', timber, x, 2.33, z, 0.1, 0.24, 2.12, 8)
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6,
          X = x + 1.2 * sin(a),
          Z = z + 1.2 * cos(a),
          Y = 3 + 0.83 * sin(i * 1.53)
        b.beam('wood', timber, x, Y - 1.21, z, X, Y, Z, 0.13)
        b.sphere('cloth', 0x609458, X, Y + 0.13, Z, 0.46, 0.49, 0.43)
        b.sphere('glow', petal, X, Y - 0.47, Z, 0.19, 0.33, 0.2)
      }
    }
}
function canopy(b) {
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    const x = sin(a),
      y = cos(a)
    b.beam('metal', brass, x * 4, 11 + y * 4, -65.3, x * 9, 11 + y * 9, -65.3, 0.16)
    b.box('glow', ice, x * 10, 11 + y * 10, -65.36, 0.62, 2.41, 0.4, 0, -a)
  }
  for (let z = -58; z < -20; z += 9) {
    for (const s of sides) {
      b.beam('metal', brass, s * 13, 28, z, s * 13, 8, z, 0.07)
      b.sphere('glow', ice, s * 13, 8, z, 0.38, 0.72, 0.42, true)
    }
  }
}

// Grow a single inverted pear tree from the ceiling. Hold its branches
// above combat height and expose the pale cambium through the bark.
function motherTree(b) {
  const random = stream(16672)
  function stem(points, radius, c) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        v = points[i],
        k = i / points.length
      const r = radius * (1 - 0.83 * k)
      b.pipe('metal', c, ...a, ...v, r)
      if (radius > 1.3) {
        for (let k = 0; k < 6; k++) {
          const t = (k * TAU) / 6
          const X = r * cos(t),
            Z = r * sin(t)
          b.pipe(
            'metal',
            0x96724c,
            a[0] + X * 0.92,
            a[1],
            a[2] + Z * 0.92,
            v[0] + X * 0.95,
            v[1],
            v[2] + Z * 0.95,
            0.095 * r,
          )
        }
      }
      b.sphere('metal', c, ...a, r * 1.14, r * 1.13, r * 1.14, true)
      b.beam('metal', brass, a[0], a[1], a[2] + r, v[0], v[1], v[2] + r, 0.052 + radius * 0.05)
    }
  }
  stem(
    [
      [0, 30, -52],
      [0.88, 25, -52],
      [-0.82, 21, -52],
      [-0.21, 17, -52],
      [2, 14, -52],
      [1, 11, -52],
      [0, 9, -52],
    ],
    3.5,
    0x846e52,
  )
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU
    const x = sin(a),
      z = cos(a),
      y = 13 + 4 * random()
    const bough = [
      [0, y + 3, -52],
      [3 * x, y, -52 + 4 * z],
      [6 * x, y - 1.6, -52 + 7 * z],
      [8 * x, y - 4, -52 + 9 * z],
      [11 * x, y - 4.9, -52 + 10 * z],
    ]
    stem(bough, 1.16, 0x789592)
    stem(
      [
        [0, 22, -52],
        [3 * x, 24, -52 + 3 * z],
        [6 * x, 24.5, -52 + 5 * z],
        [8 * x, 26, -52 + 8 * z],
        [13 * x, 28, -52 + 11 * z],
      ],
      1.54,
      0x4a615e,
    )
    for (const s of sides) {
      const [u, h, v] = bough[3]
      const X = u + 3 * x + s * 3 * z,
        Y = h - 1.35 - 2 * random(),
        Z = v + 3 * z - s * 3 * x
      stem(
        [
          [u, h, v],
          [u + s * 2 * z, h - 1, v - s * 2 * x],
          [X, Y, Z],
        ],
        0.37,
        0xadd7bd,
      )
      b.sphere('glow', i % 3 ? mint : ice, X, Y - 0.53, Z, 0.21, 0.56, 0.21, true)
      for (let j = 0; j < 5; j++) {
        const az = (TAU * j) / 5
        const P = [X + 0.96 * cos(az), Y - 0.87 - random(), Z + 0.96 * sin(az)]
        b.face('metal', 0x69beae, [
          [X, Y, Z],
          [X + 0.61 * cos(az + 0.93), Y - 0.55, Z + 0.61 * sin(az + 0.93)],
          P,
          [X + 0.69 * cos(az - 0.52), Y - 0.79, Z + 0.69 * sin(az - 0.52)],
        ])
      }
    }
  }
  for (const s of sides) b.light(s * 3, 14, -48, ice, 79, 6.41)
}

// The reflected bolt follows server samples. A dotted ink line shows the
// path that has already been recorded rather than predicting future input.
export function reflectionTrail(root) {
  const points = new T.InstancedMesh(
    new T.CircleGeometry(0.21, 14).rotateX(-PI * 0.5),
    new T.MeshBasicMaterial({ color: 0xff6291 }),
    10,
  )
  const m = new T.Matrix4()
  points.frustumCulled = false
  root.add(points)
  return (w) => {
    const trail = mirethLord(w, 1)?.mirrorTrace?.trail
    points.count = trail?.length ?? 0
    for (let i = 0; i < points.count; i++)
      points.setMatrixAt(i, m.makeTranslation(trail[i].x - GROVE, 0.214, trail[i].z))
    points.instanceMatrix.needsUpdate = !!points.count
  }
}
function silverBranch(piece) {
  const pear = piece(
    (b) => {
      b.sphere('metal', 0xcedadb, 0, 0, 0, 1.07, 1.23, 1.07, true)
      b.drum('metal', 0xb7d4da, 0, 1.16, 0, 0.4, 0.9, 1.41, 12)
      b.sphere('metal', 0xa2ccd2, 0, 1.85, 0, 0.42, 0.33, 0.42, true)
      b.beam('wood', timber, 0, 2, 0, 0.44, 2.77, 0, 0.1)
      b.sphere('cloth', 0x81b769, -0.58, 2.29, 0, 0.7, 0.21, 0.21)
      b.drum('glow', mint, 0, -0.31, 0, 1.07, 1.07, 0.08, 16)
    },
    0,
    -53,
  )
  pear.traverse((o) => o.geometry?.attributes.plot.array.fill(0))
  return pear
}

function current(root) {
  const strips = []
  for (const x of [-12, 0, 12]) {
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      color: 0x480d36,
    })
    const clock = { value: 0 }
    mat.onBeforeCompile = (s) => {
      s.uniforms.clock = clock
      s.vertexShader =
        'varying vec2 tile;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n tile=uv;')
      s.fragmentShader =
        'varying vec2 tile;uniform float clock;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float flow=sin(tile.y*68.+clock*5.+sin(tile.x*18.+1.8*clock));
 outgoingLight+=vec3(.39,.06,.26)*pow(.51+.49*flow,5.);
 #include <opaque_fragment>
 `,
        )
    }
    const mesh = new T.Mesh(new T.PlaneGeometry(3.21, 43.8).rotateX(-PI * 0.5), mat)
    mesh.position.set(x, 0.146, -42)
    root.add(mesh)
    strips.push({ clock, mat })
  }
  return (t, s) => {
    for (const { clock, mat } of strips) {
      clock.value = t
      mat.opacity = s.fighting ? 0.95 : 0.53
    }
  }
}

// One continuous telegraph covers the exact server arena. Both positive
// and negative space are visible under colour filters via diagonal hatching.
export function danger(root, royal) {
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
  const ring = { value: new T.Vector3(rooted.u, rooted.z, rooted.r) }
  const bed = { value: new T.Vector4(beds[1].u, beds[1].z, beds[1].halfX, beds[1].halfZ) }
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { ring, bed })
    s.vertexShader =
      'varying vec2 floorPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n floorPoint=position.xz;')
    s.fragmentShader =
      'varying vec2 floorPoint; uniform vec3 ring;uniform vec4 bed;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 bool dry=${
   royal
     ? 'all(lessThanEqual(abs(vec2(abs(floorPoint.x),floorPoint.y)-bed.xy),bed.zw))'
     : 'distance(floorPoint,ring.xy)<=ring.z'
 };
 float seam=sin(dot(floorPoint,vec2(4.,3.)));
 outgoingLight=dry?vec3(.07,.82,.59):mix(vec3(.94,.07,.034),vec3(3.12,2.15,1.3),smoothstep(.88,.93,seam));
 #include <opaque_fragment>
 `,
      )
  }
  material.customProgramCacheKey = () => (royal ? 'nursery-warning' : 'reflection-warning')
  const mesh = new T.Mesh(new T.PlaneGeometry(48, 44).rotateX(-PI * 0.5).translate(0, 0.302, -42), material)
  mesh.visible = false
  mesh.renderOrder = 3
  root.add(mesh)
  return (s) => {
    mesh.visible = s.phase === 'warning'
    material.opacity = 0.41 + 0.081 * cos(s.remaining * 13)
  }
}
export function halls(zone, root, piece, surface, texture) {
  const royal = zone === 2
  piece((b) => {
    chamber(b, royal)
    if (royal) throne(b)
    else canopy(b)
  })
  const woods = woodlot(root, surface, true, texture)
  const stems = []
  const rnd = stream(1689)
  for (const s of sides) {
    for (let z = -60; z < 28; z += 8) {
      const x = s * (z > -20 ? 15.51 : 19.2)
      stems.push([x, royal ? -1 : 22, z, royal ? 0.64 : 0.52, royal ? 0xd4be78 : 0x67a2e8, z, !royal])
    }
  }
  if (!royal) piece(motherTree)
  woods.grove(stems)
  const pear = !royal && silverBranch(piece),
    reflection = !royal && reflectionTrail(root)
  const flash = danger(root, royal)
  const waves = pool(root, null, true)
  const flow = royal && current(root)
  const fruit = piece((b) => {
    for (let i = 0; i < 185; i++) {
      const x = (rnd() - 0.5) * 27,
        y = 3 + rnd() * 14,
        z = 28 - 93 * rnd()
      if (y < 8 && abs(x) < 5) continue
      b.beam('metal', copper, x, y, z, x, 20, z, 0.027)
      b.sphere('glow', royal ? petal : mint, x, y, z, 0.139, 0.24, 0.14)
    }
  })
  return (w, p, t, dt, camera) => {
    const s = mirethFight(w, zone)
    const overhead = camera?.matrixWorldInverse.elements[6] >= 0.49
    fruit.visible = !overhead
    woods.tick(t, p)
    flash(s)
    waves(t)
    if (royal) flow(t, s)
    else {
      reflection(w)
      pear.visible = !overhead
      pear.rotation.y = t * 0.36
      pear.position.y = (s.phase === 'strike' ? 5.4 : 7.46) + 0.19 * sin(t * 1.92)
    }
  }
}
