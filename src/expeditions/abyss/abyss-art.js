import * as T from 'three'
import { finishNow } from '../../render/slices.js'
import { abyssHeight } from './abyss-plan.js'

const { sin, cos, PI } = Math
const TAU = 2 * PI
const iron = 0x343238,
  copper = 0xaa6630,
  gilt = 0xe7bc64,
  bone = 0xead8b1
const rise = [2, -36, -66, -98]

// Merge overlapping floor rectangles into disjoint horizontal strips, with
// a cut at each stair riser. No z-fighting on the bridges or crossroads.
export function paving(f) {
  const cuts = new Set(f.halls.flatMap(([, z, , d]) => [z - d / 2, z + d / 2]))
  for (const head of rise) for (let j = 0; j <= 16; j++) cuts.add(head - 0.5 * j)
  const zs = [...cuts].sort((a, b) => a - b),
    tiles = []
  for (let i = 1; i < zs.length; i++) {
    const z = (zs[i] + zs[i - 1]) / 2
    const rows = f.halls
      .filter(([, a, , d]) => Math.abs(a - z) < d / 2)
      .map(([x, , w]) => [x - w / 2, x + w / 2])
      .sort((a, b) => a[0] - b[0])
    const strips = []
    for (const [x, X] of rows) {
      const last = strips.at(-1)
      if (last && last[1] >= x) last[1] = Math.max(last[1], X)
      else strips.push([x, X])
    }
    for (const [x, X] of strips) tiles.push([(X + x) / 2, z, X - x, zs[i] - zs[i - 1]])
  }
  return tiles
}

function underflow(f) {
  const mat = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, ink: { value: new T.Color(f.color) }, fire: { value: Number(f.fire) } },
    vertexShader: `varying vec3 v;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=vec3(position.xy, -p.z);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 v;
 uniform vec3 ink;
 uniform float t,fire;
 void main(){
  vec2 p=v.xy;
  float n=sin(p.x*.9+t)+.65*cos(p.y*.8+t*.5);
  for(int j=1;j<=4;j++){
    float q=float(j);
    p+=sin(p.yx*q*.73+t*.32)/q;
    n+=sin(q*p.x*1.6+p.y-t*.63)*.4/q;
  }
  float crest=pow(max(0.,1.-abs(n)*.85),4.);
  vec3 c=ink*(.06+.024*n+crest*(.16+fire*.44));
  gl_FragColor=vec4(mix(c,vec3(.008,.015,.022),smoothstep(18.,49.,v.z)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  })
  const o = new T.Mesh(new T.PlaneGeometry(134, 248), mat)
  o.rotation.x = -PI / 2
  o.position.set(0, -11.6, -68)
  return o
}

export function buildAbyss(b, f, glyph) {
  return finishNow(buildAbyssSteps(b, f, glyph))
}

export function* buildAbyssSteps(b, f, glyph) {
  const { box, beam, drum, sphere, light } = b
  const stone = f.fire ? 0x91746b : 0x788897,
    face = f.fire ? 0xc2a083 : 0xb1bcc6
  const plate = f.fire ? 0x76504a : 0x738288
  const tint = parseInt(f.color.slice(1), 16)
  const metal = f.fire ? copper : gilt
  const floor = abyssHeight
  for (const [i, [x, z, w, d]] of paving(f).entries()) {
    if (i % 32 === 0) yield
    const y = floor(z)
    box('stone', stone, x, y - 1.355, z, w, 2.4, d)
    box('tile', plate, x, y - 0.079, z, w, 0.158, d)
    if (d <= 0.5) {
      box('metal', metal, x, y + 0.006, z - d * 0.5 + 0.04, w, 0.012, 0.06)
    }
    if (w < 14 || (x === 0 && w < 29))
      for (const s of [-1, 1]) {
        for (const n of [0.82, 1.04]) box('metal', metal, x + s * (w / 2 - n), y + 0.01, z, 0.076, 0.018, d)
      }
  }
  // The outer edges are copied from collision, including the narrow
  // overhanging stairs that wrap the foundry and the broken causeway.
  for (const [x, z, X, Z, nx, nz] of f.edges) {
    yield
    const n = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) / 2.8))
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n
      const px = x + (X - x) * u + nx * 0.18,
        pz = z + (Z - z) * u + nz * 0.18
      const y = floor(pz)
      const w = nx ? 0.54 : (X - x) / n,
        d = nz ? 0.54 : (Z - z) / n
      box('stone', stone, px, y - 0.5, pz, w, 1.86, d)
      box('tile', face, px, y + 0.47, pz, w + 0.08, 0.14, d + 0.08)
      if (k % 3 === 0) {
        box('stone', face, px, y - 0.3, pz, 0.84, 2.2, 0.84)
        box('metal', metal, px, y + 0.84, pz, 0.79, 0.12, 0.79)
        box('glow', tint, px, y + 0.91, pz, 0.44, 0.038, 0.44)
      }
    }
  }
  // Ribbed pillars with paired lancets. The stone ribs rise in two arcs
  // instead of flat beams and catch the lamps near the central nave.
  function arch(x, z, r, y, depth = 0.36) {
    for (const s of [-1, 1]) {
      let a = x + s * r,
        h = y
      for (let i = 1; i <= 9; i++) {
        const u = i / 9,
          b = x + s * r * (1 - u * u),
          v = y + r * (1.46 * u - 0.36 * u * u)
        beam('stone', face, a, h, z, b, v, z, depth, depth)
        beam('metal', metal, a, h, z + depth * 0.54, b, v, z + depth * 0.54, 0.087)
        a = b
        h = v
      }
    }
    sphere('metal', gilt, x, y + 1.1 * r, z, 0.31, 0.59, 0.31)
  }
  for (const [i, [x, z]] of f.columns.entries()) {
    if (i % 4 === 0) yield
    const y = floor(z),
      tall = z < -120 ? 15 : 9 + f.depth * 1.7
    drum('stone', stone, x, y + tall * 0.5, z, 0.59, 0.73, tall, 10)
    for (const [h, r, d, m] of [
      [0.27, 1.04, 0.55, 'stone'],
      [0.7, 0.86, 0.27, 'tile'],
      [0.89, 0.8, 0.125, 'metal'],
      [2.97, 0.78, 0.08, 'metal'],
      [tall - 0.47, 0.84, 0.21, 'tile'],
      [tall - 0.16, 1.04, 0.38, 'stone'],
    ])
      drum(m, m === 'metal' ? metal : face, x, y + h, z, r, r, d, 8, PI / 8)
    for (let k = 0; k < 6; k++) {
      const a = (TAU * k) / 6
      drum('tile', face, x + 0.65 * cos(a), y + tall * 0.5, z + 0.65 * sin(a), 0.106, 0.12, tall - 0.92, 5)
    }
    if (Math.abs(x) < 12 && x > 0) arch(0, z, x, y + tall - 1)
    if (Math.abs(x) > 14 && z > -100) {
      drum('stone', stone, x, y + tall + 1.52, z, 0.05, 0.85, 3.2, 6)
      sphere('glow', tint, x, y + tall + 3, z, 0.21, 0.6, 0.21)
    }
    if (Math.abs(x) < 12 || z < -120 || Math.abs(x) === 18) {
      const u = x - Math.sign(x) * 1.12
      beam('metal', metal, x, y + 1.4, z, u, y + 1.97, z, 0.16)
      drum('metal', metal, u, y + 2, z, 0.49, 0.21, 0.29, 8)
      sphere('glow', tint, u, y + 2.31, z, 0.24, 0.46, 0.24)
      light(u, y + 2.5, z, tint, 23, 2.35, f.fire)
    }
  }
  // At the foot of the stair the arched aqueduct spans both banks.
  // The vault clears the entire playable route underneath it.
  for (const [z, r] of [
    [-18, 12],
    [-82, 12],
    [-115, 10],
  ]) {
    yield
    const y = floor(z)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = s * (r + j * 7.4)
        const h = 14 + 0.95 * (j % 2)
        box('stone', stone, x, y + h * 0.5 + 3, z, 1.9, h, 2.4)
        box('metal', metal, x, y + 3.1, z, 2.13, 0.37, 2.67)
        box('metal', metal, x, y + 7.5, z, 2.13, 0.22, 2.67)
        box('glow', tint, x, y + 5.4, z + 1.24, 0.34, 3.55, 0.09)
        if (j < 3) arch(x + 3.7 * s, z, 3.7, y + 6, 0.58)
      }
      for (let j = 0; j < 5; j++) {
        const x = s * (2 + j * 1.86)
        const h = 4 + j * 0.48
        box('stone', face, x, y + 17 - h * 0.5, z, 1.87, h, 2.9)
        box('glow', tint, x, y + 16 - h * 0.5, z + 1.56, 0.54, h - 2.61, 0.12)
      }
    }
    arch(0, z, r, y + 2.86, 1.1)
    box('stone', stone, 0, y + 18, z, 79, 2, 4.2)
  }
  // A choir of lit, recessed windows recedes into the mist. The hall above
  // them stays dark so the profile of the pointed arches is visible.
  for (const s of [-1, 1])
    for (let i = 0; i < 20; i++) {
      if (i % 10 === 0) yield
      const x = s * 40,
        z = 24 - i * 9,
        y = floor(z)
      box('stone', stone, x, y + 3, z, 3, 33, 9)
      box('tile', face, x - s * 2, y + 4, z + 4, 1.4, 32, 1.6)
      for (const offset of [-1.6, 0, 1.6]) {
        const h = offset ? 7 : 10
        box('dark', iron, x - s * 1.54, y + h / 2 + 1, z + offset, 0.12, h, 1.48)
        box('glow', tint, x - s * 1.64, y + h / 2 + 1, z + offset, 0.12, h - 0.8, 0.84)
        for (let j = 0; j < 4; j++)
          box('metal', metal, x - s * 1.72, y + h * 0.22 * j + 2, z + offset, 0.12, 0.19, 1.21)
      }
    }
  function medallion(x, z, r, n) {
    const y = floor(z)
    drum('tile', 0x42404c, x, y + 0.015, z, r, r, 0.03, 48)
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n
      for (const [rho, len] of [
        [0.93, 0.035],
        [0.71, 0.018],
        [0.62, 0.02],
      ]) {
        const R = r * rho,
          B = a + TAU / n
        beam(
          'metal',
          metal,
          x + R * sin(a),
          y + 0.034,
          z + R * cos(a),
          x + R * sin(B),
          y + 0.034,
          z + R * cos(B),
          r * len,
          0.043,
        )
      }
      box('metal', metal, x + r * 0.82 * sin(a), y + 0.051, z + r * 0.82 * cos(a), 0.13, 0.052, 0.25 * r, a)
      if (j % 2 === 0)
        box('glow', tint, x + r * 0.81 * sin(a), y + 0.083, z + r * 0.81 * cos(a), 0.093, 0.022, 0.13 * r, a)
    }
  }
  for (const a of f.points.slice(0, 3)) {
    yield
    const x = a.x - f.cx,
      z = a.z
    medallion(x, z, 3.8, 24)
  }
  medallion(0, -138, 11.3, 48)
  // Beyond the northern stair a broken astrolabe frames the lord. Each
  // tier adds an orbital ring and more radial tracery.
  yield
  const y = floor(-158),
    hub = y + 8.8
  box('stone', stone, 0, y + 4, -164, 61, 34, 4)
  for (let j = 0; j < 5; j++) box('tile', face, 0, y - 0.1 + j * 0.41, -160 - j * 0.6, 26 - j * 2, 0.6, 1)
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = s * (4 + i * 3.1),
        z = -161 + i * 0.1,
        h = 7 + Math.sin(i * 1.6) * 2
      drum('stone', stone, x, y + h * 0.5, z, 1.1, 1.45, h, 8)
      for (const side of [-1, 1]) {
        box('tile', face, x + side * 0.66, y + h * 0.5, z + 1.18, 0.27, h, 0.5)
        box('metal', metal, x + side * 0.66, y + h - 0.5, z + 1.18, 0.47, 0.68, 0.67)
      }
      drum('metal', metal, x, y + h, z, 1.33, 1.33, 0.53, 8)
      drum('tile', face, x, y + h + 3.1, z, 0.02, 1.22, 6, 8)
      drum('metal', metal, x, y + h + 6.46, z, 0.01, 0.16, 1.85, 8)
      sphere('glow', tint, x, y + h + 6.03, z, 0.19, 0.3, 0.19)
      box('glow', tint, x, y + h * 0.56, z + 1.28, 0.27, h * 0.67, 0.2)
      light(x, y + 3, z + 2, tint, 24, 4)
    }
  const rays = [12, 16, 24][f.depth]
  yield
  for (let j = 0; j < rays; j++) {
    const a = (j * TAU) / rays,
      b = a + TAU / rays
    const tip = j % 2 === 0 ? 8.2 : 6.7
    const x = sin(a),
      h = cos(a)
    beam('metal', gilt, 1.1 * x, hub + 1.1 * h, -158.8, tip * x, hub + tip * h, -158.8, 0.24)
    sphere('glow', tint, x * tip, hub + h * tip, -158.7, 0.185, 0.197, 0.16)
    for (let k = 1; k <= 3 + f.depth; k++) {
      const r = 1.36 * k
      beam(
        k % 2 ? 'metal' : 'glow',
        k % 2 ? metal : tint,
        r * x,
        hub + r * h,
        -158.6,
        r * sin(b),
        hub + r * cos(b),
        -158.6,
        0.126,
      )
    }
  }
  for (const s of [-1, 1]) {
    arch(s * 11, -159, 4, y + 9, 0.7)
    for (let j = 0; j < 14; j++) {
      const a = j * 0.45
      box('metal', metal, s * (2.5 + a), y + 9 - a * 0.6, -156.7, 0.18, 0.84, 0.24, 0, -s * 0.7)
    }
  }
  // Flanking memorials become spiked furnaces in Embervault.
  yield
  for (const z of [-24, -86])
    for (const s of [-1, 1]) {
      const y = floor(z)
      for (let j = -2; j <= 2; j++) {
        const x = s * 35.8,
          Z = z + j * 3.8
        drum('stone', stone, x, y + 1.3, Z, 1.37, 1.7, 3, 8)
        drum('metal', copper, x, y + 2.9, Z, 1.67, 1.36, 0.51, 8)
        drum('tile', face, x, y + 4.4, Z, 0.025, 1.24, 2.7 + j * 0.24, 8)
        if (f.fire) {
          for (let n = -2; n <= 2; n++)
            box('glow', tint, x - s * 1.52, y + 1.55, Z + n * 0.35, 0.14, 1.87, 0.14)
        } else {
          sphere('tile', bone, x - s * 1.4, y + 1.94, Z, 0.62, 0.75, 0.66, true)
          for (const n of [-1, 1]) {
            sphere('dark', iron, x - s * 1.96, y + 2.09, Z + n * 0.27, 0.15, 0.23, 0.22)
            sphere('glow', tint, x - s * 2.08, y + 2.09, Z + n * 0.27, 0.062, 0.1, 0.079)
          }
          for (let k = -2; k <= 2; k++)
            box('tile', bone, x - s * 1.93, y + 1.47, Z + k * 0.14, 0.19, 0.41, 0.122)
        }
      }
    }
  yield
  const result = b.finish()
  const sea = underflow(f)
  b.own(sea.geometry)
  b.own(sea.material)
  const wheel = glyph(tint, 11, 0.69)
  b.own(wheel.material)
  wheel.position.set(0, hub, -158.22)
  wheel.rotation.x = PI / 2
  result.group.add(sea, wheel)
  const signs = f.points.map(({ x, z }, j) => {
    const ring = glyph(tint, j < 3 ? 5.4 : 3.5, 0.87)
    b.own(ring.material)
    ring.position.set(x - f.cx, floor(z) + 0.143, z)
    result.group.add(ring)
    return ring
  })
  const pulses = glyph(tint, 18, 0.4)
  b.own(pulses.material)
  pulses.position.set(0, floor(-138) + 0.17, -138)
  result.group.add(pulses)
  result.update = (time, hero, camera, w) => {
    const s = w.abyss[f.i]
    if (!s) return
    const boss = w.enemies.find((e) => e.abyss === f.i && e.kind === 'warden')
    sea.material.uniforms.t.value = time
    wheel.rotation.y = time * 0.13
    pulses.rotation.y = -time * (boss?.act === 2 ? 0.37 : 0.11)
    pulses.material.opacity = boss?.intro > 0 ? 0.68 : boss ? 0.19 : 0.058
    pulses.scale.setScalar(boss?.intro > 0 ? 13 + 5 * sin(time * 4) : 19)
    signs.forEach((g, j) => {
      g.rotation.y = (j % 2 ? 1 : -1) * time * 0.37
      const lit =
        j === 4 || (j === 3 ? s.done : j === 2 ? s.mask === 3 && !s.done && !boss : !(s.mask & (1 << j)))
      g.material.opacity = lit ? 0.75 + 0.21 * cos(time * 2.7) : 0.073
      g.material.color.setHex(j === 3 || j === 4 ? 0xffdf8f : tint)
    })
  }
  result.dispose = b.dispose
  return result
}
