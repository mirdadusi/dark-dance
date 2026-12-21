import * as T from 'three'
import { cedarRoots } from './selka-roots.js'
import { selkaCenters } from './selka-plan.js'
import { selkaFight } from './selka.js'
import { waterwheel, winch } from './selka-gears.js'
import { pierArch } from './selka-cities.js'
import { floodMesh, waterMaterial, ripples, fallsAt } from './selka-water.js'
import { selkaWidth } from './selka-obstacles.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const bronze = 0x9b682f,
  jade = 0x40745b,
  wall = 0x5a5554,
  timber = 0x533126,
  pale = 0xada697,
  iron = 0x33262b
const flame = 0xff952f,
  sap = 0x39eebb

export const alarmBounds = (zone) =>
  zone === 1
    ? [[0, 10]]
    : [
        [-14.5, 19],
        [14.5, 19],
      ]
function hazard(root, zone) {
  const tint = new T.MeshBasicMaterial({ transparent: true, opacity: 0.73, depthWrite: false })
  const phase = { value: 0 }
  tint.onBeforeCompile = (s) => {
    s.uniforms.phase = phase
    s.vertexShader =
      'varying vec2 tile;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   tile=uv;`,
      )
    s.fragmentShader =
      'varying vec2 tile; uniform float phase;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec2 side=min(tile,1.-tile);
    float border=1.-smoothstep(.0,.32,min(side.x*13.,side.y*44.));
    float bars=smoothstep(.04,.31,cos(tile.y*147.+abs(tile.x-.5)*58.-phase*7.));
    outgoingLight=mix(vec3(.84,.018,.004),vec3(1.,.34,.016),border);
    diffuseColor.a=clamp(.24+.14*sin(phase*16.)+.21*bars+border,.0,1.);
    #include <opaque_fragment>`,
      )
  }
  const warning = new T.Group()
  for (const [x, w] of alarmBounds(zone)) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, 44).rotateX(-PI / 2), tint)
    mesh.position.set(x, 0.76, -42)
    mesh.renderOrder = 4
    warning.add(mesh)
  }
  root.add(warning)
  return (f) => {
    warning.visible = f.phase === 'warning'
    phase.value = f.remaining
  }
}

function boundary(b, vault) {
  const tint = vault ? sap : flame
  for (const [z, d, w] of [
    [17.5, 19, 12],
    [-6, 28, 17],
    [-42, 44, 24],
  ]) {
    b.box(vault ? 'tile' : 'cobble', vault ? 0x477061 : 0x857162, 0, -0.139, z, 2 * w, 0.46, d)
    // Upper galleries step back above the inlet and the arena.
    for (const s of sides) {
      b.box('stone', wall, s * (w + 1.52), 9.2, z, 2.4, 19, d)
      b.box('stone', pale, s * (w + 0.15), 0.88, z, 1.3, 1.89, d)
      b.box('wood', timber, s * (w - 1.42), 7.15, z, 4.21, 0.56, d)
      b.box('metal', bronze, s * (w - 3.52), 8.43, z, 0.11, 0.13, d)
      for (let i = 0; i < d; i += 1.17)
        b.box('metal', iron, s * (w - 3.52), 7.89, z + i - d / 2, 0.082, 1.22, 0.082)
      for (let i = 4; i < d; i += 6.8) {
        const x = s * (w + 0.23),
          v = z - d / 2 + i
        b.drum('stone', wall, x, 8.8, v, 1.14, 1.56, 18, 8)
        for (const y of [2.4, 3.8, 6.1, 10.2, 14]) b.drum('metal', bronze, x, y, v, 1.68, 1.68, 0.22, 8)
        b.box('glow', tint, x - 1.52 * s, 3.11, v, 0.21, 0.97, 0.56)
        b.beam('wood', timber, x, 4, v, x - s * 3.71, 6.96, v, 0.42)
        b.light(x - s * 2.15, 3.25, v, tint, 19, 3.18, !vault)
      }
    }
  }
  b.box('stone', wall, 0, 9, 28.27, 29, 19, 2.1)
  b.box('stone', wall, 0, 12, -65.91, 52, 25, 2.67)
  for (const s of sides) {
    b.box('stone', wall, 14.7 * s, 8.72, 8.8, 5.5, 18, 1.43)
    b.box('stone', wall, 20.6 * s, 8.72, -19, 7.15, 18, 1.86)
    b.box('stone', wall, 12.41 * s, 13.2, -19.83, 10.5, 5.4, 0.91)
    b.box('metal', bronze, 5 * s, 0.094, -42, 0.16, 0.012, 44)
    for (let z = -62; z < -22; z += 3.8) b.box('metal', bronze, 5 * s, 0.11, z, 0.58, 0.04, 0.58, 0.785)
  }
  pierArch(b, 0, 0, -19.99, 16.9, 3.8, 1.56, vault ? jade : pale)
  pierArch(b, 0, 0, 8.79, 11.9, 6.1, 1.56, vault ? jade : pale)
  for (let z = 20; z >= -15; z -= 5) {
    b.box('wood', timber, 0, 10.4, z, selkaWidth(1, z) * 2, 0.41, 0.42)
    for (const s of sides) b.box('metal', bronze, s * 4, 0.08, z, 0.19, 0.04, 5)
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24
    for (const r of [7, 15, 20])
      b.box('metal', vault ? jade : bronze, r * sin(a), 0.105, r * cos(a) - 42, 0.132 * r, 0.021, 0.22, a)
  }
  for (const s of sides) {
    b.drum('stone', pale, s * 6, 0.093, -32, 1.92, 1.97, 0.087)
    winch(b, s * 6, 0.09, -32.66, vault ? sap : flame)
    b.light(s * 6, 1.28, -32.7, tint, 8, 2.25)
  }
  b.drum('metal', bronze, 0, 0.112, -29, 1.71, 1.81, 0.081)
  b.drum('wood', timber, 0, 0.15, -29, 1.52, 1.51, 0.036)
  b.drum('glow', tint, 0, 0.16, -29, 0.61, 0.61, 0.031)
  b.box('dark', iron, 0, 3.1, 27.17, 6.3, 6.4, 0.31)
  pierArch(b, 0, 0, 26.85, 3.17, 4.3)
}

function turbine(piece) {
  const rotors = []
  piece((b) => {
    for (const s of sides) {
      for (const z of [-50, -36]) {
        b.box('wood', timber, s * 22, 5.1, z, 4.11, 9.79, 0.57)
        b.pipe('metal', bronze, s * 20, 5.47, z, s * 25, 5.47, z, 0.34)
      }
      pierArch(b, 13 * s, 0, -63.7, 6, 9, 2.2)
      for (let j = 0; j < 3; j++) {
        const x = (10 + 3 * j) * s
        b.pipe('metal', bronze, x, 17, -64.1, x, 17, -59, 1.04)
        b.pipe('metal', iron, x, 17, -59, x, 14.3, -59, 0.96)
      }
    }
    for (let i = 0; i < 14; i++) {
      b.box('wood', timber, 0, 11.31 + i * 0.66, -59.81, 10.2 - 0.54 * i, 0.56, 1.8)
    }
    for (const s of sides) b.drum('metal', bronze, s * 10.4, 8, -63, 1.13, 1.12, 17)
    pierArch(b, 0, 0, -63.11, 10.4, 8.34)
    for (let j = 0; j < 24; j++) {
      const a = (j * PI) / 12
      b.box(
        'glow',
        j % 3 ? sap : flame,
        9.96 * sin(a),
        10.3 + 9.96 * cos(a),
        -62.65,
        j % 3 ? 0.13 : 0.49,
        j % 3 ? 0.81 : 1.04,
        0.18,
        0,
        -a,
      )
    }
    for (const s of sides) b.light(s * 9.93, 10.3, -62.2, flame, 9, 5.7)
  })
  for (const s of sides) {
    for (const z of [-50, -36]) rotors.push(waterwheel(piece, s * 20, 5.47, z, 5.69, (-s * PI) / 2))
    rotors.push(waterwheel(piece, 13 * s, 5.27, -57.09, 5.51))
  }
  rotors.push(waterwheel(piece, 0, 10.3, -60.72, 8.94))
  let angle = 0
  return (time, f, dt) => {
    angle = (angle + dt * (f.phase === 'strike' ? 0.61 : 0.24)) % (2 * PI)
    for (const [i, r] of rotors.entries()) r.rotation.z = (i % 2 ? 1 : -1) * angle
  }
}

// The vault straddles the hollow of a split cedar. Woody tendrils follow
// bent arcs up the shell and meet in an opening above the reflection pool.
function cedarHall(piece, root) {
  let track
  piece((b) => {
    track = cedarRoots(root, b, sap)
    for (let i = 0; i < 48; i++) {
      const angle = (i * PI) / 24
      const x = 5.1 * sin(angle),
        z = -42 + 5.1 * cos(angle)
      b.box('metal', bronze, x, 25, z, 0.67, 0.81, 1.25, angle)
      b.sphere('glow', sap, x, 24.53, z, 0.114)
    }
    // A suspended astrolabe frames the shrine through the split roots.
    const orbit = (a, r) => [r * sin(a), 10.24 + r * cos(a), -56.5]
    for (let i = 0; i < 60; i++) {
      const a = (PI * i) / 30
      for (const r of [6.8, 9.4]) {
        b.beam('metal', 0xe8a34c, ...orbit(a, r), ...orbit(a + PI / 30, r), 0.27)
        b.beam('glow', r > 7 ? sap : 0xe69736, ...orbit(a, r + 0.21), ...orbit(a + PI / 30, r + 0.21), 0.074)
      }
      b.box(
        'glow',
        i % 5 ? sap : 0xffc069,
        ...orbit(a, 8.1),
        i % 5 ? 0.092 : 0.37,
        i % 5 ? 0.69 : 1.31,
        0.1,
        0,
        -a,
      )
      if (i % 5 === 0) b.beam('metal', bronze, ...orbit(a, 6.8), ...orbit(a + PI * 0.5, 6.8), 0.13)
      if (i % 10 === 0) {
        const [x, y, z] = orbit(a, 8.1)
        b.light(x, y, z + 0.21, sap, 18, 4.6)
        b.light(x, y + 5.23, z - 4.1, 0xff8844, 9, 5.71)
      }
    }
    for (const s of sides) {
      b.pipe('metal', bronze, 6 * s, 17.42, -56.5, 6 * s, 24, -56.5, 0.18)
      b.box('glow', sap, 0, 10.24 + s * 2.7, -56.5, 0.12, 3, 0.12)
    }
    b.box('glow', sap, 0, 10.24, -56.5, 1.43, 1.43, 0.22, 0, 0.785)
    b.light(0, 10.24, -56.2, sap, 22, 6.5)
    b.drum('glow', 0x91cecb, 0, 25.41, -42, 5.1, 5.1, 0.18, 48)
    for (const s of sides) {
      b.box('wood', timber, s * 7.65, 12.71, -18, 1.81, 6.42, 1.8)
      for (let j = 0; j < 41; j++) {
        const a = j * 0.161
        const y = j * 0.39
        b.box('wood', 0x705238, s * 12.6 + cos(a) * 4.1, y, -4 + sin(a) * 4.1, 2.69, 0.29, 0.8, -a)
      }
    }
  })
  const gate = piece(
    (b) => {
      for (let i = -6; i <= 6; i++) {
        b.drum('wood', timber, i * 1.1, 5, 0, 0.19, 0.24, 10, 7)
        b.drum('metal', bronze, i * 1.1, 0.58, 0, 0.33, 0.13, 0.98, 7)
      }
      for (const y of [1.71, 4.22, 7.9]) b.box('metal', jade, 0, y, 0, 14, 0.32, 0.52)
    },
    0,
    -18,
  )
  gate.position.y = 9
  return (time, f, dt, hero) => {
    track(hero)
    // The portcullis descends over the lintel without sealing the party out.
    gate.position.y = T.MathUtils.damp(
      gate.position.y,
      f.phase === 'back' || f.phase === 'strike' ? 3.1 : 9,
      3,
      dt,
    )
  }
}

export function hall(zone, root, piece, surface, sky) {
  const vault = zone === 2
  const clock = { value: 0 },
    stage = { value: 0.18 }
  const { wakes, step } = ripples(),
    water = waterMaterial(surface, sky, stage, clock, wakes, true)
  piece((b) => boundary(b, vault))
  const update = vault ? cedarHall(piece, root) : turbine(piece)
  const beds = new T.PlaneGeometry(48, 44, 48, 44).rotateX(-PI / 2).translate(0, 0.1, -42)
  const pool = new T.Mesh(floodMesh(beds), water)
  pool.renderOrder = -2
  root.add(pool)
  const alert = hazard(root, zone)
  if (!vault)
    fallsAt(
      root,
      [
        [-13, 14.56, -59, 8.6, 3.4, 0.11],
        [13, 14.56, -59, 8.6, 3.4, 0.11],
      ],
      clock,
      stage,
    )
  return (w, hero, time, dt) => {
    clock.value = w.time
    const f = selkaFight(w, zone)
    const level =
      f.phase === 'warning'
        ? 0.61
        : f.phase === 'strike'
        ? vault
          ? 0.28
          : -0.09
        : f.phase === 'drain'
        ? 0.45
        : 0.156
    stage.value = T.MathUtils.damp(stage.value, level, 4.7, dt)
    if (hero.z < -21 && stage.value > 0.11) step(hero.x - selkaCenters[zone], hero.z, w.time)
    alert(f)
    update(time, f, dt, hero)
  }
}
