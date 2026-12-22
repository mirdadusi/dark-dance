import * as T from 'three'
import { CAVES, caveMask, caveAt } from '../../world/caverns.js'
import { caveWidth, caveRocks } from '../../world/cave-floor.js'
import { stream } from '../../world/grove.js'
import { halo, glyph, glowMap, surface as load } from '../realm.js'
import { finishNow, stagedScene } from '../slices.js'
import { patina } from '../patina.js'

const { sin, cos, abs, PI, max, min, hypot } = Math
const TAU = 2 * PI
const smooth = T.MathUtils.smoothstep
const color = (h) => new T.Color(h)

// A grid can describe a wall, a fracture, a pointed crystal or a scalloped
// mushroom cap. Batch surfaces by material to keep the halls inexpensive.
function batch() {
  const p = [],
    uv = [],
    rgb = [],
    idx = []
  function* rows(n, m, point) {
    const base = p.length / 3
    for (let j = 0; j <= m; j++) {
      if (j && j % 6 === 0) yield
      for (let i = 0; i <= n; i++) {
        const [x, y, z, c, u, v, shade = 1] = point(i / n, j / m, i, j)
        p.push(x, y, z)
        rgb.push(c.r * shade, c.g * shade, c.b * shade)
        uv.push(u ?? i / n, v ?? j / m)
        if (i < n && j < m) {
          const k = base + i + j * (n + 1)
          idx.push(k, k + 1, k + n + 1, k + n + 1, k + 1, k + n + 2)
        }
      }
    }
  }
  function grid(n, m, point) {
    finishNow(rows(n, m, point))
  }
  function finish(group, mat) {
    const geo = new T.BufferGeometry()
    geo.setIndex(idx)
    for (const [name, array, size] of [
      ['position', p, 3],
      ['uv', uv, 2],
      ['color', rgb, 3],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(array, size))
    p.length = rgb.length = uv.length = idx.length = 0
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, mat)
    group.add(mesh)
    mesh.receiveShadow = true
    return mesh
  }
  return { grid, rows, finish }
}

// Clip surfaces between the orbiting lens and the player. A cone widens
// toward the camera. The roof lifts away in the tactical perspective.
function cutaway(mat, focus, ceiling = false) {
  const old = mat.onBeforeCompile
  mat.onBeforeCompile = (s) => {
    old(s)
    s.uniforms.focus = focus
    s.vertexShader =
      'varying vec3 rockPosition;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n rockPosition=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    s.fragmentShader =
      'varying vec3 rockPosition; uniform vec3 focus;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
      #include <clipping_planes_fragment>
      vec3 eyeRay=cameraPosition-focus;
      vec3 toRock=rockPosition-focus;
      float factor=dot(toRock,eyeRay)/dot(eyeRay,eyeRay);
      vec3 fromSight=toRock-eyeRay*factor;
      float clipRadius=1.34+max(factor,0.)*17.;
      if(factor>.018 && rockPosition.y>.24 && dot(fromSight,fromSight)<clipRadius*clipRadius)discard;
      ${ceiling ? 'if(eyeRay.y>5.)discard;' : ''}
    `,
      )
  }
  mat.customProgramCacheKey = () => 'cave:' + ceiling + ':' + old.toString()
  return mat
}

const shades = [
  { ore: 0x34d9ff, veins: 0x267dff, cap: 0xff9f58, mist: 0x7cc4ff, bank: 0x4ab7c8, arc: 0xf8ba76 },
  { ore: 0xff902b, veins: 0xe54637, cap: 0xb773ff, mist: 0xc786ff, bank: 0x9656d3, arc: 0xe9a5ff },
]

function stoneMaterial(key, roughness, glimmer, clock) {
  const m = new T.MeshStandardMaterial({
    map: load(key),
    normalMap: load(key, true),
    normalScale: new T.Vector2(1.43, 1.43),
    side: T.DoubleSide,
    roughness,
    vertexColors: true,
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { pulse: clock, noiseMap: { value: patina() }, glimmer: { value: glimmer } })
    s.fragmentShader =
      'uniform float pulse;uniform sampler2D noiseMap;uniform vec3 glimmer;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec2 uvRock=rockPosition.xz*.145+rockPosition.y*vec2(.021,.164);
      float wet=texture2D(noiseMap,uvRock*.4).r;
      float motes=texture2D(noiseMap,uvRock*.21+vec2(.018,.021)*pulse).r;
      float bounce=(1.-smoothstep(.2,3.8,rockPosition.y))*(.18+wet);
      float streaks=pow(max(0.,1.-abs(motes-.5)*8.),3.);
      totalEmissiveRadiance+=glimmer*diffuseColor.rgb*bounce*(.16+.56*streaks);
      float glow=.34+1.25*bounce+(1.4+3.1*wet)*pow(max(0.,1.-abs(rockPosition.y-.9-wet*1.6)*.41),2.);
      totalEmissiveRadiance+=glimmer*diffuseColor.rgb*glow*(.51+wet);
    `,
      )
  }
  return m
}

function* chamber(i, focus, clock) {
  const cave = CAVES[i]
  const colors = Object.fromEntries(Object.entries(shades[i]).map(([k, v]) => [k, color(v)]))
  const { ore, veins, cap, mist, bank, arc } = colors
  const root = new T.Group()
  root.position.x = cave.cx
  const rng = stream(71523 + i * 91837),
    rand = (a, b) => a + (b - a) * rng()
  const rocks = batch(),
    floor = batch(),
    ceiling = batch(),
    luminous = batch(),
    trim = batch()
  const glows = []
  function glow(x, y, z, tint, size, alpha) {
    const sprite = halo(tint, size, alpha)
    sprite.position.set(x, y, z)
    root.add(sprite)
    glows.push({ sprite, x, z, alpha })
    return sprite
  }
  const basalt = color(i ? 0x9d7f86 : 0x83969e)
  const quartz = color(i ? 0xbca7c4 : 0xabc8d8)
  const metal = color(i ? 0xb76e37 : 0xb19264)
  const clear = color(0xffffff)
  const stone = () =>
    basalt
      .clone()
      .lerp(quartz, rng() * 0.78)
      .multiplyScalar(rand(0.45, 1.45))
  const pools = [
    [-14, -5],
    [14, -5],
    [0, -31],
  ]
  // Two shallow, winding channels cut through the rock. They merge in the
  // side grottoes. A high path survives between them and along each branch.
  function path(x, z) {
    const h = abs(x) - 5.35 - 0.98 * cos(z * 0.51 + i) - 0.68 * sin(z * 0.94)
    return min(
      abs(h) - 1.85 + 1.6 * (1 - smooth(abs(z + 5), 0.8, 2.1)),
      caveWidth(i, z) - abs(x) - 2,
      z + 34.4,
      20 - z,
    )
  }
  yield* floor.rows(142, 178, (u, v) => {
    const x = (u - 0.5) * 49,
      z = 23 - 61 * v,
      d = path(x, z)
    const cut = smooth(d + 0.19 * sin(4 * z + x) + 0.31 * cos(2.56 * x - z), -0.42, 0.6)
    const h = -0.28 + 0.346 * cut + 0.018 * sin(3 * x + z * 2) + rand(-0.023, 0.022)
    const shade = (0.33 + cut * 0.69) * rand(0.89, 1.11)
    const paint = quartz.clone().lerp(bank, 1 - smooth(d, -2, 1.5))
    return [x, h, z, paint, x / 4.7, z / 4.7, shade]
  })
  // Columnar basalt with a widening foot, eroded joints, and an irregular
  // section in each bed. Some of these formations also hold up the ceiling.
  function pillar(x, y, z, r, h, c = stone(), target = rocks, jag = 0.14) {
    const a = rand(0, 6),
      n = 7,
      m = h > 4 ? 9 : 4
    const sx = rand(0.77, 1.28),
      sz = rand(0.78, 1.18)
    const shift = rand(-0.52, 0.52)
    target.grid(n, m, (u, v) => {
      const theta = a + u * TAU
      const w =
        r *
        (1.12 - 0.43 * v + 0.23 * cos(v * 5.7) + jag * cos(21 * v + a) + jag * sin(theta * 3 - 5 * v)) *
        (1 - smooth(v, 0.79, 1))
      const q = theta + 0.19 * sin(6 * v + a)
      const off = 0.06 * cos(q * 2) + 0.07 * cos(q * 4 - a)
      return [
        x + sin(q) * sx * w + shift * r * v,
        y + h * (v + off * sin(v * PI) * 0.5),
        z + cos(q) * sz * w,
        c,
        u * r * 1.52,
        v * h * 0.257,
        0.51 + 0.53 * v + 0.21 * cos(v * 8 + a),
      ]
    })
  }
  function drips(x, y, z, r, h, target = rocks) {
    const a = rand(0, 6),
      c = stone()
    target.grid(7, 6, (u, v) => {
      const angle = a + TAU * u
      const q = r * (1 - v) ** 1.39 * (1 + 0.21 * sin(15 * v + a) + 0.14 * sin(angle * 3))
      return [
        x - sin(angle) * q + 0.2 * r * v,
        y - h * v,
        z + cos(angle) * q,
        c,
        u * 0.47 * r,
        v * h * 0.3,
        0.42 + v * 0.74,
      ]
    })
  }
  // An unbroken irregular shell behind the large columns and smaller teeth.
  for (const s of [-1, 1]) {
    yield* rocks.rows(137, 17, (u, v) => {
      const z = 62 * u - 38
      const width = caveWidth(i, max(-36, min(21, z)))
      const x =
        width +
        2.7 +
        0.61 * sin(3 * z + v * 9) +
        0.57 * cos(v * 12 - z) +
        rand(-0.5, 0.5) -
        7 * smooth(v, 0.62, 1)
      return [s * x, -1 + 16 * v, z, basalt, z / 4, v * 4, rand(0.36, 0.86) * (1 - 0.8 * v)]
    })
    for (let j = 0; j < 52; j++) {
      if (j % 8 === 0) yield
      const z = rand(-36, 21),
        x = s * (caveWidth(i, z) + rand(1.68, 3.2))
      pillar(x, -0.75, z, rand(1.2, 2.23), rand(5, 15))
      drips(x - s * 2, 12, z, rand(0.44, 1.77), rand(3, 10), ceiling)
      pillar(x - s * 1.68, -0.45, z + 0.51, rand(0.34, 1.14), rand(0.52, 3.43))
    }
  }
  for (const z of [-38, 23.5]) {
    yield
    for (let x = -10; x <= 10; x += 1.46) {
      if (z > 0 && abs(x) < 1.9) continue
      pillar(x, -0.58, z, rand(1.5, 2.3), rand(11, 19))
    }
  }
  yield* ceiling.rows(70, 98, (u, v) => {
    const x = (u - 0.5) * 49,
      z = 23 - v * 62
    return [
      x,
      12 + 0.97 * cos(x * 0.79 - z * 0.59) + 1.4 * sin(z * 0.42) + rand(-1, 1),
      z,
      basalt,
      x / 5,
      z / 5,
      0.36,
    ]
  })
  for (let j = 0; j < 133; j++) {
    if (j % 8 === 0) yield
    const z = rand(-36, 21),
      x = rand(-1, 1) * caveWidth(i, z)
    drips(x, 13.4, z, rand(0.51, 1.73), rand(2, 7.1), ceiling)
  }
  for (const o of caveRocks(i)) {
    const { x, z, r } = o
    pillar(x, -0.54, z, r * 0.82, 14.4, stone())
    for (let k = 0; k < 8; k++) {
      const a = k * 2.35
      pillar(x + cos(a) * r * 0.69, -0.61, z + sin(a) * r * 0.69, r * rand(0.26, 0.55), rand(1, 5.4))
    }
    drips(x, 13, z, r * 1.61, 7.76, ceiling)
  }
  for (let j = 0; j < 570; j++) {
    if (j % 8 === 0) yield
    const z = rand(-35, 20),
      x = rand(-1, 1) * caveWidth(i, z),
      d = path(x, z)
    if (d > 0.85 && rng() < 0.87) continue
    const r = rand(0.04, d > 0.6 ? 0.15 : 0.37)
    pillar(x, -0.08, z, r, rand(0.13, 0.21) + r * 0.64)
  }
  // Growth rings and independent facet colors put veins inside each stone.
  function shard(x, y, z, r, h, angle, lean, tint) {
    const a = rand(0, 6),
      col = tint.clone().lerp(clear, rng() * 0.16)
    const rings = [
      [0, 0.65, 0.14],
      [0.16, 1, 0.46],
      [0.68, 0.879, 0.79],
      [0.81, 0.92, 0.6],
      [1, 0.001, 1.58],
    ]
    for (let k = 0; k < 6; k++) {
      const light = rand(0.38, 1.23)
      luminous.grid(1, 4, (u, v, n, m) => {
        const [f, w, b] = rings[m],
          q = a + ((k + u) * TAU) / 6
        const reach = f * h * lean
        return [
          x + sin(q) * r * w + cos(angle) * reach,
          y + h * f,
          z + cos(q) * r * w + sin(angle) * reach,
          col,
          u,
          v,
          b * light * (1 - u * 0.31),
        ]
      })
    }
  }
  function growth(x, z, h, tint) {
    for (let k = 0; k < 10; k++) {
      const a = k * 2.39
      shard(
        x + 0.22 * h * cos(a),
        -0.2,
        z + 0.22 * h * sin(a),
        h * rand(0.044, 0.109),
        h * (k === 0 ? 1 : rand(0.25, 0.79)),
        a,
        rand(0.05, 0.46),
        k % 3 ? tint : veins,
      )
    }
    if (h > 1.3) glow(x, h * 0.48, z, tint, h * 2.7, 0.3)
  }
  for (const s of [-1, 1]) {
    for (const z of [-32, -24, -14, -8, 0, 6, 13, 16.9]) {
      const x = s * (caveWidth(i, z) - rand(0.58, 1.68))
      yield
      growth(x, z, rand(1.74, 4.4), rng() < 0.28 ? bank : ore)
    }
    for (const [x, z, r] of [
      [5, 10, 1.36],
      [5, 4, 1.54],
      [11, -8, 1.63],
      [5, -15, 1.65],
      [5.3, -21, 1.04],
      [3.3, -33.5, 2.4],
    ]) {
      yield
      growth(s * x, z, r, ore)
    }
  }
  function mushroom(x, z, h, c) {
    const theta = rand(0, 6)
    const arc = 0.21 * h,
      r = h * rand(0.31, 0.52)
    const rings = [
      [0, 0.05, 0.22],
      [0.48, 0.028, 0.44],
      [0.71, 0.045, 0.58],
      [0.692, 0.8, 1],
      [0.734, 1, 1.5],
      [0.91, 0.73, 0.81],
      [0.982, 0.4, 0.86],
      [1, 0, 1.4],
    ]
    luminous.grid(10, rings.length - 1, (u, v, k, j) => {
      const [f, w, l] = rings[j],
        a = theta + TAU * u
      const rad = j < 3 ? w * h : w * r
      return [
        x + f * f * arc * cos(theta) + cos(a) * rad,
        h * (f + 0.035 * sin(5 * a) * w),
        z + f * f * arc * sin(theta) + sin(a) * rad,
        c,
        u,
        v,
        l * (0.89 + 0.31 * sin(3 * a + theta)),
      ]
    })
  }
  for (let j = 0; j < 52; j++) {
    if (j % 8 === 0) yield
    const z = rand(-31, 18),
      x = (rng() < 0.5 ? 1 : -1) * rand(3.2, caveWidth(i, z) - 0.9),
      c = j % 3 ? cap : bank
    for (let k = 0; k < 10; k++) mushroom(x + rand(-0.64, 0.64), z + rand(-0.64, 0.64), rand(0.18, 0.58), c)
    glow(x, 0.28, z, c, 1.86, 0.22)
  }

  // Stone voussoirs around the passage and the three shrines. Each arc
  // has an inner line of illuminated metal and a broken keystone.
  function arch(x, z, angle, r, h, scale, full = false) {
    function ring(bucket, radius, w, d, c, start, end, facets, metal = false) {
      bucket.grid(4, facets, (u, v, k) => {
        const a = start + v * (end - start)
        const rr = radius + (k === 0 || k === 1 || k === 4 ? -w : w)
        const dz = (k === 1 || k === 2 ? 1 : -1) * d
        const dx = rr * cos(a)
        return [
          x + dx * cos(angle) + dz * sin(angle),
          h + rr * sin(a),
          z + dz * cos(angle) - dx * sin(angle),
          c,
          u * scale,
          (2 * v * radius * (end - start)) / PI,
          k === 2 || k === 1 || metal ? 1 : 0.53,
        ]
      })
    }
    const count = full ? 24 : 17
    for (let k = 0; k < count; k++) {
      const step = (PI * (full ? 2 : 1)) / count
      const c = stone()
      ring(rocks, r, r * 0.084 * rand(0.9, 1.2), scale * 0.45, c, (k + 0.02) * step, (k + 0.98) * step, 2)
      if (k % 2 === 0)
        ring(trim, r, r * 0.085, scale * 0.489, metal, (k + 0.455) * step, (k + 0.545) * step, 1)
    }
    ring(trim, r * 0.923, r * 0.016, scale * 0.464, metal, 0, full ? TAU : PI, 48)
    ring(luminous, r * 0.946, r * 0.0038, scale * 0.47, arc, 0, full ? TAU : PI, 48, true)
  }
  for (const z of [6.8, -18.5]) {
    yield
    arch(0, z, 0, z > 0 ? 4.4 : 4.7, 3.8, 1.23)
    for (const s of [-1, 1]) {
      const x = (z > 0 ? 4.4 : 4.7) * s
      pillar(x, -0.29, z, 0.77, 4.7, quartz)
      growth(x, z + 0.79, 1.69, ore)
    }
  }
  arch(0, 21, 0, 2.36, 1.66, 1)
  for (const s of [-1, 1]) pillar(2.36 * s, -0.17, 21, 0.58, 2.4)
  const door = glyph(arc, 3.3, 0.77)
  door.position.set(0, 0.15, 18.1)
  root.add(door)
  const portal = glow(0, 1.5, 21, arc, 6, 0.64)
  portal.scale.x = 3.1

  function relic(x, z, s) {
    // Work in the plane of the hoop, with its normal facing the walkway.
    const orient = (a, b, h) => [x + (s ? -s * b : a), h, z + (s ? s * a : b)]
    function lathe(target, c, sections, faces = 28) {
      target.grid(faces, sections.length - 1, (u, v, k, j) => {
        const [h, r] = sections[j]
        return [
          x + sin(TAU * u) * r,
          h,
          z + cos(TAU * u) * r,
          c,
          u,
          v,
          0.71 + 0.29 * sin(TAU * u + 0.41) + 0.29 * v,
        ]
      })
    }
    function band(y, r, c = arc, th = 0.032) {
      lathe(
        luminous,
        c,
        [
          [y, r],
          [y + th, r],
        ],
        24,
      )
    }
    if (!i && s) {
      // A silvered mirror with a faint star at its centre. Separate
      // layers keep the incised brass rim clear of the polished surface.
      const silver = color(0x9fe5ff)
      trim.grid(36, 8, (u, v) => [
        ...orient(v * 1.14 * sin(TAU * u), 0.142 + (1 - v * v) * 0.08, 1.67 + v * 1.14 * cos(TAU * u)),
        silver,
        u,
        v,
        0.57 + 0.4 * v,
      ])
      for (const r of [1.01, 1.18]) {
        luminous.grid(40, 1, (u, v) => [
          ...orient((r + v * 0.025) * sin(TAU * u), 0.236, 1.67 + (r + v * 0.025) * cos(TAU * u)),
          s > 0 ? ore : arc,
        ])
      }
      for (let k = 0; k < 8; k++) {
        luminous.grid(2, 1, (u, v) => {
          const a = (k * PI) / 4
          const d = v * (k % 2 ? 0.77 : 0.95)
          const b = (u - 0.5) * 0.136 * (1 - v)
          return [...orient(d * sin(a) + b * cos(a), 0.265, 1.67 + d * cos(a) - b * sin(a)), ore]
        })
      }
    } else if (!i) {
      // Cast bronze bell and its free-hanging clapper.
      const bronze = color(0xf6af53)
      lathe(trim, bronze, [
        [0.83, 0.77],
        [0.94, 0.77],
        [1.08, 0.64],
        [1.39, 0.53],
        [1.99, 0.44],
        [2.18, 0.38],
        [2.29, 0.19],
        [2.3, 0.07],
        [3.14, 0.074],
      ])
      lathe(trim, metal, [
        [0.46, 0],
        [0.57, 0.14],
        [0.68, 0.125],
        [0.76, 0.054],
        [1.13, 0.061],
      ])
      band(0.88, 0.785)
      band(1.09, 0.651)
      band(1.94, 0.46)
      lathe(trim, metal, [
        [2.21, 0.19],
        [2.56, 0.082],
      ])
    } else if (s) {
      // A forged anvil with a tapering horn, waisted body and square heel.
      const iron = color(0x6a6774),
        steel = color(0xe4c49d)
      const levels = [
        [0.46, -0.71, 0.71, 0.44],
        [0.67, -0.71, 0.71, 0.44],
        [0.74, -0.56, 0.56, 0.34],
        [1.04, -0.35, 0.35, 0.27],
        [1.21, -0.37, 0.37, 0.31],
        [1.49, -0.71, 0.93, 0.36],
        [1.78, -0.71, 0.93, 0.36],
        [1.79, -0.71, 0.93, 0.001],
      ]
      trim.grid(4, levels.length - 1, (u, v, k, j) => {
        const [y, a, b, d] = levels[j]
        return [...orient(k === 1 || k === 2 ? b : a, k < 2 || k === 4 ? d : -d, y), j > 4 ? steel : iron]
      })
      trim.grid(16, 6, (u, v) => [
        ...orient(
          -0.68 - 0.71 * v,
          0.29 * (1 - v) * cos(TAU * u),
          1.566 + 0.16 * v + 0.19 * (1 - v) * sin(TAU * u),
        ),
        steel,
      ])
      luminous.grid(1, 1, (u, v) => [...orient(u * 1.6 - 0.69, 0.371, 1.59 + 0.049 * v), ore])
    } else {
      lathe(trim, metal, [
        [0.34, 0.88],
        [0.61, 0.64],
        [0.79, 0.52],
        [1.11, 1.15],
        [1.28, 1.15],
        [1.29, 0.97],
        [1.18, 0.96],
      ])
      band(1.16, 1.158)
      band(0.57, 0.696)
      lathe(luminous, ore, [
        [1.23, 0.99],
        [1.19, 0.01],
      ])
      for (let k = 0; k < 11; k++)
        shard(
          x + 0.51 * cos((k * TAU) / 11),
          1.21,
          z + 0.51 * sin((k * TAU) / 11),
          0.18,
          rand(0.26, 0.77),
          (k * TAU) / 11,
          0.21,
          veins,
        )
    }
  }
  const shrines = []
  for (const [j, [x, z]] of pools.entries()) {
    yield
    const s = Math.sign(x)
    const altarX = x + s * 1.72,
      altarZ = z - (s ? 0 : 1.72)
    arch(altarX, altarZ, (-s * PI) / 2, 1.61, 1.68, 0.51, true)
    if (i || s) pillar(altarX, -0.37, altarZ, 0.76, 0.98, quartz)
    relic(altarX, altarZ, s)
    const gem = new T.Mesh(
      new T.OctahedronGeometry(0.193),
      new T.MeshStandardMaterial({
        flatShading: true,
        roughness: 0.22,
        metalness: 0.48,
        color: ore,
        emissive: ore,
      }),
    )
    gem.scale.y = 1.77
    gem.position.set(altarX - s * 0.29, 1.64, altarZ + (s ? 0 : 0.36))
    const circle = glyph(arc, 3.39, 0.54)
    circle.position.set(x, 0.146, z)
    const light = glow(altarX, 1.63, altarZ, ore, 4, 0.5)
    root.add(circle, gem)
    shrines.push({ circle, gem, light, offset: i ? 2.36 : s ? 1.67 : 2.66 })
  }

  // A dropped pendulum of mineral glass, suspended from a runed brass
  // counterweight at each spring arch. The chain is wound in opposite
  // directions to leave its silhouette readable from either side.
  for (const z of [6.8, -18.5]) {
    yield
    const crown = z > 0 ? 7.77 : 8.03
    for (const s of [-1, 1]) {
      const zz = z + s * 0.59
      for (let j = -4; j <= 4; j++) {
        const a = PI * 0.5 + j * 0.29,
          r = z > 0 ? 4.4 : 4.7
        const x = cos(a) * r,
          y = 3.8 + sin(a) * r
        shard(x, y - 0.15, zz, 0.07, 0.29, 0, 0, arc)
      }
      for (let j = 0; j < 10; j++) {
        const y = crown - j * 0.14 + 0.31
        trim.grid(7, 4, (u, v) => [
          0.048 * sin(TAU * u),
          y + 0.154 * v,
          zz + 0.048 * cos(TAU * u),
          metal,
          u,
          v,
          0.7 + v * 0.54,
        ])
      }
      const y = crown - 1.6
      for (const size of [0.57, 0.72]) {
        luminous.grid(34, 1, (u, v) => {
          const a = u * TAU
          return [size * cos(a) + 0.025 * v, y + size * sin(a) + v * 0.025, zz, arc]
        })
      }
      shard(0, y - 0.48, zz, 0.156, 0.93, 0, 0, ore)
      glow(0, y, zz, ore, 3.8, 0.51)
    }
    for (const sign of [-1, 1]) {
      const px = sign * (z > 0 ? 4.4 : 4.7)
      for (let k = 0; k < 4; k++) {
        const y = [0.33, 0.46, 3.48, 3.68][k]
        const width = k === 0 ? 1.27 : 1.04
        const target = k % 2 ? luminous : trim
        target.grid(8, 3, (u, v) => [
          px + sin(TAU * u) * width,
          y + v * (k % 2 ? 0.049 : 0.14),
          z + cos(TAU * u) * width,
          k % 2 ? arc : metal,
        ])
      }
    }
  }

  // The ceremonial paving is partly buried. Leave the slabs separate so
  // gravel and water can show through the open joints.
  const paving = batch()
  for (let j = 0; j < 44; j++) {
    if (j % 8 === 0) yield
    const z = 18.45 - j * 1.14
    if (abs(z + 5) < 4 || abs(z + 24) < 3) continue
    for (let k = -1; k <= 1; k++) {
      const n = (j % 2) * 0.57,
        x = k * 1.46 + n - 0.26
      const width = rand(1.28, 1.42),
        depth = rand(0.93, 1.1)
      if (rng() < 0.21) continue
      const tint = stone().lerp(bank, 0.16)
      const a = rand(-0.06, 0.06)
      paving.grid(4, 4, (u, v) => {
        const tx = (u - 0.5) * width,
          tz = (0.5 - v) * depth
        const rim = Math.min(u, v, 1 - u, 1 - v)
        const y = 0.122 - (rim < 0.01 ? 0.063 : 0) + rand(-0.008, 0.009)
        return [
          x + cos(a) * tx + sin(a) * tz + rand(-0.056, 0.056),
          y,
          z - sin(a) * tx + cos(a) * tz + rand(-0.056, 0.056),
          tint,
          (x + tx) * 0.236,
          (z + tz) * 0.236,
          rim < 0.01 ? 0.48 : 0.89,
        ]
      })
    }
  }
  yield
  paving.finish(root, cutaway(stoneMaterial('marble_tiles', 0.61, bank, clock), focus))
  const stoneMat = () => stoneMaterial('forest_ground_04', 0.72, bank, clock)
  yield
  rocks.finish(root, cutaway(stoneMat(), focus))
  yield
  ceiling.finish(root, cutaway(stoneMat(), focus, true))
  yield
  floor.finish(root, cutaway(stoneMaterial('forest_ground_04', 0.57, bank, clock), focus))
  yield
  trim.finish(
    root,
    cutaway(
      new T.MeshStandardMaterial({
        metalness: 0.56,
        roughness: 0.36,
        vertexColors: true,
        side: T.DoubleSide,
      }),
      focus,
    ),
  )
  yield
  luminous.finish(root, cutaway(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), focus))
  yield
  skylights(root, focus, clock, mist)
  yield
  const water = waters(root, i, clock, focus, colors)
  yield
  const dust = spores(root, rng, mist)
  function animate(x, z, t, hero, camera) {
    const mask = caveMask(hero, i)
    door.rotation.y = t * 0.27
    for (const [j, { circle, gem, light, offset }] of shrines.entries()) {
      const lit = mask & (1 << j)
      gem.position.y = offset + 0.095 * sin(t * 1.72 + j)
      gem.rotation.y = t * 0.84 + j
      gem.material.emissiveIntensity = lit ? 1.67 : 0.48
      gem.material.color.copy(lit ? arc : ore)
      gem.material.emissive.copy(lit ? arc : ore)
      light.material.color.copy(lit ? arc : ore)
      circle.material.opacity = lit ? 0.88 : 0.51
      circle.material.color.copy(lit ? arc : ore)
      circle.rotation.y = t * (lit ? 0.76 : 0.14)
    }
    for (const g of glows) {
      const depth =
        (g.x - x) * camera.matrixWorldInverse.elements[2] + (g.z - z) * camera.matrixWorldInverse.elements[10]
      g.sprite.visible = depth < 1.68 && hypot(x - g.x, z - g.z) < 28
      if (g.sprite.visible) g.sprite.material.opacity = g.alpha * (0.87 + 0.13 * sin(t * 2.15 + g.z))
    }
    dust(t)
    water(t, x, z)
  }
  return { root, animate }
}

// Ripple the reflected ceiling and the cave's mineral glow at different
// speeds. A fall accelerates as it descends, so the strands stretch apart.
function waters(root, i, clock, focus, { ore, mist, bank }) {
  const water = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, opacity: 0.94 })
  water.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { flow: clock, cloud: { value: patina() }, shine: { value: bank } })
    s.fragmentShader =
      'uniform sampler2D cloud; uniform float flow; uniform vec3 shine;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec2 uv=rockPosition.xz;
      float a=texture2D(cloud,uv*vec2(.116,.17)-vec2(.002,.076)*flow).r;
      float b=texture2D(cloud,uv*vec2(.42,.85)+vec2(.028,-.057)*flow).g;
      vec2 waves=vec2(a,b)-.5;
      float ripple=sin(uv.y*9.5+a*9.7+b*4.+uv.x*1.6-flow*4.8);
      float fresnel=1.-abs(normalize(cameraPosition-rockPosition).y);
      float ray=pow(max(0.,ripple),6.);
      vec3 mirror=shine*smoothstep(.22,.74,a)*(.1+fresnel*.42+ray*.39);
      float froth=pow(clamp((b-.62)*2.1,0.,1.),2.);
      diffuseColor.rgb=vec3(.006,.026,.037)+mirror+vec3(froth*.72)+shine*.045;
    `,
      )
  }
  const pool = new T.Mesh(new T.PlaneGeometry(51, 62).rotateX(-PI / 2), cutaway(water, focus))
  pool.position.set(0, -0.021, -7)
  root.add(pool)
  const falls = batch()
  const spray = []
  const foam = []
  // The grottoes are tied to the same subterranean stream.
  for (const [x, z, rise, w, angle] of [
    [0, -35.7, 12.5, 4.6, 0],
    [-19.8, -5, 9.3, 4.6, PI * 0.5],
    [19.8, -5, 11, 5.1, -PI * 0.5],
    [-8.67, 9.1, 8.6, 2.4, PI * 0.5],
    [8.67, 9.1, 9.6, 2.3, -PI * 0.5],
  ]) {
    for (let k = 0; k < 2; k++) {
      falls.grid(32, 34, (u, v) => {
        const drop = v * v
        const dx = (u - 0.5) * w * (0.76 + drop * 0.26)
        const dz = 0.19 * cos(37 * u) - 0.41 * k + 0.88 * v - 0.85
        const y = rise * (1 - drop) - 0.55
        return [
          x + cos(angle) * dx + sin(angle) * dz,
          y,
          z + cos(angle) * dz - sin(angle) * dx,
          mist,
          u,
          v,
          0.84 + 0.15 * cos(u * 18),
        ]
      })
    }
    const h = halo(bank, w * 2.8, 0.55)
    h.position.set(x, 1.3, z)
    root.add(h)
    foam.push(h)
    for (let p = 0; p < 65; p++) {
      const lateral = w * (0.46 * sin(p * 71))
      spray.push([x + lateral * cos(angle), z - lateral * sin(angle), angle, (p * 0.471) % 1])
    }
  }
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { flow: clock, cloud: { value: patina() }, shine: { value: mist } })
    s.vertexShader =
      'varying vec2 sheet;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n sheet=uv;')
    s.fragmentShader =
      'uniform float flow;uniform sampler2D cloud;uniform vec3 shine;varying vec2 sheet;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uv=sheet*vec2(1.7,1.1);
      float streak=texture2D(cloud,vec2(uv.x,uv.y*.035-.042*flow)).r;
      float ripple=texture2D(cloud,vec2(uv.x*2.,uv.y-.44*flow)).g;
      float tint=smoothstep(.27,.8,.67*streak+.33*ripple);
      float edge=1.-smoothstep(.31,.51,abs(sheet.x-.5)+.12*(ripple-.5));
      diffuseColor.rgb=mix(shine*.11,shine*1.55+vec3(.32),tint*tint);
      diffuseColor.a=edge*mix(.19,.89,tint)*smoothstep(.04,.31,sheet.y);
    `,
      )
  }
  falls.finish(root, cutaway(mat, focus))
  const geo = new T.BufferGeometry()
  const pts = new T.BufferAttribute(new Float32Array(spray.length * 3), 3)
  geo.setAttribute('position', pts)
  const mistCloud = new T.Points(
    geo,
    new T.PointsMaterial({
      color: mist,
      transparent: true,
      size: 0.32,
      map: foam[0].material.map,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  mistCloud.frustumCulled = false
  root.add(mistCloud)
  return (t, x, z) => {
    for (const [k, [a, b, angle, offset]] of spray.entries()) {
      const f = (t * 1.54 + offset) % 1
      const d = 1.27 * f
      pts.setXYZ(k, a + sin(angle) * d, 3.8 * f * (1 - f) * (0.26 + 0.19 * cos(k * 0.55)), b + cos(angle) * d)
    }
    pts.needsUpdate = true
    for (const h of foam) h.visible = hypot(h.position.x - x, h.position.z - z) < 31
  }
}

function spores(root, rng, tint) {
  const n = 276
  const offsets = Array.from({ length: n }, () => [rng() * 31 - 15.5, rng() * 8, rng() * 55 - 35])
  const geo = new T.BufferGeometry()
  const p = new T.BufferAttribute(new Float32Array(n * 3), 3)
  geo.setAttribute('position', p)
  const dots = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.182,
      map: glowMap,
      color: tint,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  )
  dots.frustumCulled = false
  root.add(dots)
  return (t) => {
    for (const [k, [x, y, z]] of offsets.entries())
      p.setXYZ(k, x + 0.46 * sin(t * 0.71 + k), (y + t * 0.19) % 8, z + 0.23 * cos(t + k))
    p.needsUpdate = true
  }
}

export function createGrotto(scene, camera, warm) {
  const focus = { value: new T.Vector3() }
  const clock = { value: 0 }
  const cache = CAVES.map((_, i) =>
    stagedScene(() => chamber(i, focus, clock), ({ root }) => warm?.(root)),
  )
  let active
  function update(x, z, t, world, hero) {
    const i = caveAt(x)
    const next = cache[i]?.finish()
    if (active !== next) {
      active?.root.removeFromParent()
      active = next
      if (active) scene.add(active.root)
    }
    if (!active) {
      approach(x, z)
      return
    }
    focus.value.set(x, 1.16, z)
    clock.value = t
    active.animate(x - CAVES[i].cx, z, t, hero, camera)
  }
  function approach(x, z) {
    for (const [i, c] of CAVES.entries())
      if ((x - c.x) ** 2 + (z - c.z) ** 2 < 26 ** 2) return cache[i].prime()
  }
  update.prime = (x, z) => cache[caveAt(x)]?.prime() ?? approach(x, z)
  return update
}

// Shaft density falls to zero at either edge. A slow, wind-driven dust
// field modulates the occlusion from cracks above the cavern roof.
function skylights(root, focus, clock, tint) {
  const b = batch()
  for (const [x, z, r] of [
    [-2, -3, 3.1],
    [4, -23, 2.4],
    [-14, -5, 1.85],
    [14, -5, 2.4],
    [2, 12, 1.6],
  ]) {
    for (let k = 0; k < 3; k++) {
      const a = (PI * k) / 3
      b.grid(14, 8, (u, v) => {
        const w = (2 * u - 1) * r * (1.46 - 0.95 * v)
        return [x + w * cos(a) + 4 * v, 0.22 + 11.59 * v, z + w * sin(a) - 1.2 * v, tint, u, v]
      })
    }
  }
  const m = new T.MeshBasicMaterial({
    color: tint,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  m.onBeforeCompile = (s) => {
    s.uniforms.haze = { value: patina() }
    s.uniforms.tick = clock
    s.vertexShader =
      'varying vec2 ray;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ray=uv;')
    s.fragmentShader =
      'varying vec2 ray; uniform float tick; uniform sampler2D haze;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      float veil=texture2D(haze,vec2(ray.x*.5+.004*tick,ray.y*.09+.02*tick)).r;
      float w=sin(3.141592*ray.x);
      float h=max(.0,sin(ray.y*3.14159));
      diffuseColor.a=max(.0,.32*veil*w*w*h*h);
    `,
      )
  }
  b.finish(root, cutaway(m, focus))
}
