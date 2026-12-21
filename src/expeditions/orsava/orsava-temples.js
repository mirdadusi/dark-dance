import * as T from 'three'
import { halo, glyph } from '../../render/realm.js'
import { ECHO, OPEN, TURN } from './orsava.js'
import { sunCenters } from './orsava-plan.js'
import { windowLight } from '../../render/daylight.js'
import {
  circle,
  signs,
  minaret,
  arch,
  ring,
  sun,
  lantern,
  gold,
  copper,
  bronze,
  ink,
  lapis,
  ash,
  jade,
  flame,
  ice,
} from './orsava-masonry.js'

const { PI, cos, sin } = Math
const ruby = 0x9d1833,
  basalt = 0x241830

// A pair of wide gateways divides the entry, hound gallery and main chamber.
// Keep the flights of ribs well clear of both approaches to the mirrors.
function halls(b, kiln) {
  const c = kiln ? ice : flame,
    o = kiln ? lapis : basalt,
    trim = kiln ? jade : copper
  const side = kiln ? 5 : 6
  b.box('tile', kiln ? 0x687588 : 0x68424a, 0, -0.36, -20, 51, 0.88, 95)
  b.box('stone', ink, 0, 9.52, 27, 26, 19, 1.5)
  b.box('stone', ink, 0, 14.25, -66, 53, 29, 1.27)
  b.box('stone', ink, 0, 24, -17, 53, 1.36, 95)
  for (const z of [10, -12]) {
    arch(b, 0, 0, z, side + 0.35, 4.2, o, 6.1)
    for (const s of signs) {
      const x = (25.52 + side) * 0.5 * s
      b.box('stone', o, x, 11, z, 25.52 - side, 22, 6)
      for (const q of signs) {
        const edge = z + q * 3.1
        for (let i = 0; i < 4; i++) {
          const u = (side + 1.94 + i * 4.62) * s
          b.drum('stone', ash, u, 7, edge, 0.61, 0.8, 14, 8)
          b.drum('metal', gold, u, 3.8, edge, 0.84, 0.83, 0.33)
          b.box('metal', trim, u, 7, edge, 0.29, 14, 1.4)
          if (i === 0) lantern(b, u, 3.17, edge + q * 1.01, c)
        }
        b.box('metal', trim, x, 1.18, edge, 25.71 - side, 0.45, 0.48)
        b.box('metal', gold, x, 1.52, edge, 25.71 - side, 0.095, 0.46)
      }
    }
    for (const q of signs) sun(b, 0, 11.67, z + q * 3.29, 1.36, c)
    b.box('stone', ink, 0, 18.16, z, side * 2, 11.91, 6)
  }
  for (const s of signs) {
    b.box('metal', gold, 2.38 * s, 0.097, 3, 0.091, 0.028, 48)
    b.box('metal', trim, 2.64 * s, 0.099, 3, 0.19, 0.037, 48)
    for (const [w, z, d, n] of [
      [12, 20, 14, 2],
      [17, -1, 16, 3],
      [24, -40, 51, 7],
    ]) {
      const x = s * (w + 1.24),
        gap = d / n
      b.box('stone', o, x, 12, z, 1.29, 24, d + 0.09)
      for (let j = 0; j < n; j++) {
        const v = z - d * 0.5 + gap * (j + 0.5)
        const height = 7 + 1.15 * (j % 3)
        const glow = kiln ? (j % 2 ? 0x387eb6 : 0x237874) : j % 2 ? 0xb64022 : 0x9d1821
        b.box('metal', ink, x - 0.62 * s, 6.8, v, 1.03, height + 0.98, gap * 0.73)
        b.box('glow', glow, x - 1.11 * s, 6.8, v, 0.19, height, gap * 0.62)
        b.box('metal', trim, x - 1.22 * s, 6.8, v, 0.24, height + 0.16, 0.32)
        for (let i = -1; i <= 1; i++)
          b.box('metal', gold, x - 1.21 * s, 6.81 + i * 2.18, v, 0.22, 0.115, gap * 0.68)
        for (const q of signs) {
          b.beam(
            'metal',
            copper,
            x - 1.25 * s,
            6.8 - height * 0.48,
            v,
            x - 1.25 * s,
            6.8,
            v + q * gap * 0.31,
            0.22,
          )
          b.beam(
            'metal',
            copper,
            x - 1.25 * s,
            6.8 + height * 0.48,
            v,
            x - 1.25 * s,
            6.8,
            v + q * gap * 0.31,
            0.22,
          )
        }
        b.drum('stone', ink, x, 7, v + gap / 2, 0.83, 1.17, 14)
        for (const y of [2, 13]) b.drum('metal', copper, x, y, v + gap / 2, 1.18, 1.28, 0.6)
        b.beam('stone', o, x, 13, v + gap / 2, x * 0.62, 19, v + gap / 2, 1.6)
        b.beam('stone', o, x * 0.62, 19, v + gap / 2, 0, 23.2, v + gap / 2, 1.33)
        b.beam('metal', gold, x, 12.15, v + gap / 2, x * 0.62, 18, v + gap / 2, 0.22)
        if (z === -40 || j % 2 === 0) {
          b.drum('metal', copper, x - 1.17 * s, 1.26, v, 0.22, 0.44, 2.38, 8)
          b.drum('metal', gold, x - 1.17 * s, 2.59, v, 0.67, 0.26, 0.56, 8)
          b.light(x - 1.17 * s, 2.97, v, c, 27, 3.17, !kiln)
        }
      }
    }
    // Carpet ends mark the beginning of the arena.
    b.box('metal', copper, s * 12, 0.092, -24, 24, 0.084, 0.21)
    for (let i = 0; i < 22; i++) {
      b.box('metal', gold, s * (0.63 + i * 1.09), 0.119, -24, 0.24, 0.036, 0.24, PI * 0.25)
    }
  }
  for (const [r, m] of [
    [4, trim],
    [4.4, copper],
    [10.61, ash],
    [11, gold],
    [18, trim],
    [18.58, gold],
  ]) {
    ring(b, 0, 0.104, -43, r, m, 0.079, true, 'metal', 48)
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * circle) / 48
    b.box('metal', gold, sin(a) * 17.71, 0.133, -43 + cos(a) * 17.71, 0.11, 0.041, i % 3 ? 0.49 : 1.55, a)
    const at = (k, r) => [sin(a + k) * r, 0.156, -43 + cos(a + k) * r]
    if (!(i % 3))
      for (const s of signs) {
        b.beam('metal', gold, ...at(0.183 * s, 11.1), ...at(0, 15.92), 0.072)
        b.beam('metal', copper, ...at(0.15 * s, 11.1), ...at(0, 14.15), 0.049)
      }
  }
  if (kiln) {
    // Each blade is two differently angled polished faces with a bright edge.
    // The mirror hall opens onto an enormous stack of nested prism shutters.
    for (const side of signs) {
      for (const row of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const x = side * (8.1 + 2.18 * i),
            height = 3 + 9 * sin(i * 0.36 + 0.71) ** 2
          const a = [x, row === 1 ? 23 : 0.13, -64.7]
          const tip = [x - side * 2.7, a[1] - row * height, -60.8]
          const mid = [x, a[1], -61.14]
          for (const k of signs) {
            const corner = [x + 1.01 * k, a[1], -64.6]
            b.face('metal', k < 0 ? 0x659fbd : 0x2d3e64, [corner, mid, tip])
            b.face('metal', jade, [a, corner, tip])
            b.beam('metal', gold, ...corner, ...tip, 0.077)
          }
          b.beam('glow', 0x3989b7, ...tip, ...mid, 0.095)
        }
      }
      for (const z of [-19, -28, -36, -44, -52, -60]) {
        b.drum('metal', jade, side * 19, 20, z, 1.79, 0.138, 6, 6)
        b.drum('glow', 0x60bde3, side * 19, 16.05, z, 0.273, 0.023, 2.1, 6)
      }
    }
  }
  if (kiln)
    for (const x of [-15, -5, 5, 15]) {
      b.box('metal', gold, x, 0.123, -42, 0.062, 0.047, 36)
      for (let j = 0; j < 20; j++)
        b.box('metal', jade, x, 0.15, -24.86 - 1.8 * j, 0.21, 0.062, 0.21, PI * 0.25)
    }
}

// The backdrop turns around its own axle. Floor, camera, actors and the
// physical extent of the arena stay fixed even when the cage opens.
function orrery(piece, kiln) {
  const arm = piece(
    (b) => {
      const tint = kiln ? ice : flame
      if (kiln) {
        for (let i = 0; i < 10; i++) {
          const a = (i * circle) / 10
          const point = (k, r, d) => [r * cos(a + k), r * sin(a + k), d]
          const base = point(0, 1.8, 0.4),
            tip = point(0, i % 2 ? 7.34 : 10.91, 1.72),
            peak = point(0, 5.27, 3.54)
          for (const side of signs) {
            const elbow = point(side * 0.27, 5.24, 0.39)
            b.face('metal', side < 0 ? 0xb7e3ed : jade, [elbow, peak, tip])
            b.face('glow', side < 0 ? 0x1d579d : 0x2191b3, [elbow, peak, base])
            b.beam('metal', gold, ...elbow, ...tip, 0.14)
            b.beam('metal', copper, ...base, ...elbow, 0.19)
          }
          b.beam('glow', ice, ...tip, ...peak, 0.063)
          b.sphere('glow', ice, ...tip, 0.15)
        }
        sun(b, 0, 0, 1.26, 1.83, tint)
        return
      }
      for (const [i, r] of [2.4, 6.8, 7.36, 9.6, 10.38].entries())
        ring(b, 0, 0, 0, r, i % 2 ? gold : copper, 0.17 + i * 0.03)
      for (let i = 0; i < 16; i++) {
        const a = (i * circle) / 16
        const pt = (o, r, z) => [cos(a + o) * r, sin(a + o) * r, z]
        const tint = i % 2 ? ruby : 0xde5b17
        b.face('glow', tint, [pt(-0.11, 9.45, -0.58), pt(0, 2.51, -0.71), pt(0.11, 9.45, -0.58)])
        for (const s of signs) {
          b.beam('metal', gold, ...pt(0, 2.53, 0), ...pt(s * 0.19, 7.27, 0.42), 0.2)
          b.beam('metal', gold, ...pt(0, 9.72, 0.15), ...pt(s * 0.19, 7.27, 0.42), 0.19)
        }
        b.sphere('metal', gold, ...pt(0, 10.36, 0.13), 0.44)
      }
      sun(b, 0, 0, 0.72, 1.61, tint)
      for (const side of signs)
        for (const [i, x] of [12, 16, 20].entries()) {
          minaret(b, side * x, -11.6, 1, 1.94, i % 2 ? 14.8 : 9.33, basalt, false)
          b.box('metal', gold, side * x, -5.22, 2.47, 0.25, 8.52, 0.16)
          b.box('metal', copper, side * x, -5.22, 2.38, 0.67, 8.97, 0.11)
          for (let j = 0; j < 4; j++) b.drum('metal', gold, side * x, -10 + j * 1.72, 1, 1.81, 1.92, 0.17)
        }
    },
    0,
    -63,
  )
  arm.position.y = 12.19
  return arm
}

function ray(root, color, radius) {
  const group = new T.Group()
  const geo = new T.CylinderGeometry(1, 1, 1, 8)
  const up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < 3; i++) {
    const mat = new T.MeshBasicMaterial({
      color,
      toneMapped: false,
      transparent: true,
      opacity: [0.91, 0.25, 0.08][i],
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const part = new T.Mesh(geo, mat)
    part.scale.set(1 + i ** 2 * 1.28, 1, 1 + i ** 2 * 1.28)
    group.add(part)
  }
  root.add(group)
  const v = new T.Vector3()
  return (visible, x, y, z, X, Y, Z, power = 1) => {
    group.visible = visible
    if (!visible) return
    v.set(X - x, Y - y, Z - z)
    group.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2)
    group.scale.set(radius * power, v.length(), radius * power)
    group.quaternion.setFromUnitVectors(up, v.normalize())
  }
}

// The spell school changes the colour. Alternating chevrons, bright edge
// bands and a closing border identify the danger even without colour.
function echoLane(root) {
  const fade = { value: 0 },
    tint = { value: new T.Color() },
    at = { value: 0 }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { fade, tint, at },
    vertexShader: `
      varying vec2 pos;
      void main(){
        pos=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 pos;
      uniform float fade, at;
      uniform vec3 tint;
      void main(){
        float x=abs(pos.x-.5)*2.;
        float edge=smoothstep(.924,.956,x);
        float mark=smoothstep(.68,.77,fract(pos.y*14.-x*1.4+at*1.24));
        float close=1.-smoothstep(.015,.083,abs(x-fade));
        vec3 glow=mix(vec3(.71,.017,.007),tint,mark*.87+edge*.11);
        gl_FragColor=vec4(glow+vec3(.69,.46,.21)*close,.37+.31*mark+.16*edge+.08*sin(at*10.));
        #include <colorspace_fragment>
      }`,
  })
  const lane = new T.Mesh(new T.PlaneGeometry(10, 36).rotateX(-PI / 2), material)
  root.add(lane)
  return (s, t) => {
    lane.visible = s.fighting && s.echo > 0
    lane.position.set(10 * (s.lane - 1), 0.266, -42)
    at.value = t
    fade.value = s.echo / ECHO
    tint.value.setHex([0x56e6ff, 0xff800a, 0xc0f4ff, 0, 0xce57ff][s.spell])
  }
}

function mirrors(root, piece) {
  const targets = signs.map((s) => {
    const x = 9 * s
    piece(
      (b) => {
        for (const q of signs) {
          b.drum('metal', copper, q * 1.38, 0.96, 0, 0.127, 0.234, 1.97)
          b.sphere('metal', gold, q * 1.38, 1.94, 0, 0.245)
        }
      },
      x,
      -19,
    )
    const disc = piece(
      (b) => {
        ring(b, 0, 0, 0, 1.22, gold, 0.17)
        ring(b, 0, 0, 0, 1.04, copper, 0.074)
        for (let j = 0; j < 24; j++) {
          const pt = (v) => [cos((v * circle) / 24), sin((v * circle) / 24), 0]
          b.face('glow', j % 3 ? 0x214b83 : 0x3e909e, [pt(j), pt(j + 1), [0, 0, 0.16]])
        }
        sun(b, 0, 0, 0.21, 0.61, ice)
      },
      x,
      -19,
    )
    disc.position.y = 1.94
    const light = halo(ice, 5)
    light.position.set(x, 1.95, -19)
    root.add(light)
    return { disc, beam: ray(root, ice, 0.041), light, x }
  })
  return (w, t, dt) => {
    targets.forEach(({ disc, beam, light, x }, i) => {
      const state = w.orsava.mirrors[i]
      const a = Math.sign(x) * [0.43, 1.01, 2.58][state]
      disc.rotation.y = T.MathUtils.damp(disc.rotation.y, a, 5, dt)
      light.material.opacity = 0.13 + 0.33 * state
      beam(
        state > 0 && !w.orsava.kiln.fighting,
        x,
        1.95,
        -19,
        state === 2 ? 0 : Math.sign(x) * 22,
        state === 2 ? 1.08 : 8,
        -34,
        1 + 0.11 * sin(8 * t),
      )
    })
  }
}

function cage(root, piece, kiln) {
  const n = kiln ? 6 : 9
  const shell = piece(
    (b) => {
      for (let j = 0; j < n; j++) {
        const a = (circle * j) / n
        const p = (r, h) => [r * cos(a), h, r * sin(a)]
        b.beam('metal', gold, ...p(0.82, 0.05), ...p(0.48, 0.92), 0.121)
        b.beam('metal', copper, ...p(0.81, 0), ...p(0.47, -0.92), 0.12)
      }
      for (const s of signs) b.drum('metal', bronze, 0, s * 0.91, 0, 0.5, 0.5, 0.134)
      ring(b, 0, 0, 0, 0.82, gold, 0.14, true)
      b.sphere('glow', kiln ? ice : flame, 0, 0, 0, 0.56, 0.63, 0.56, true)
    },
    0,
    -34,
  )
  // This rig rises from the plinth. The lower bars must follow the cutaway
  // shader at their animated height, not be marked permanently as floor.
  for (const mesh of shell.children) mesh.geometry.attributes.plot.array.fill(0)
  const flare = halo(kiln ? ice : flame, 4.7, 0.74)
  shell.add(flare)
  return (fighting, opened, t, dt, camera) => {
    // At steep angles the light sprite can still sit over the mage even
    // when the metalwork is hidden. Leave the tether itself visible.
    flare.material.opacity = 0.74 * (1 - T.MathUtils.smoothstep(camera.position.y, 6, 11))
    shell.rotation.y = t * 0.72
    shell.position.y = T.MathUtils.damp(shell.position.y, fighting ? 5.38 : 1.21 + 0.12 * sin(t * 3), 5, dt)
    shell.scale.setScalar(T.MathUtils.damp(shell.scale.x, opened ? 0.034 : fighting ? 1.68 : 1, 6, dt))
  }
}

function anchors(root, piece) {
  const marks = signs.map((s) => {
    const x = s * 10
    piece(
      (b) => {
        b.drum('metal', bronze, 0, 0.34, 0, 0.62, 0.86, 0.49, 8)
        for (const i of signs) {
          b.beam('metal', gold, i * 0.21, 0.48, 0, i * 0.53, 1.71, 0, 0.13)
          b.beam('metal', copper, i * 0.53, 1.71, 0, i * 0.03, 2.92, 0, 0.16)
        }
        ring(b, 0, 1.77, 0, 0.73, gold, 0.115)
        b.sphere('glow', flame, 0, 1.77, 0, 0.3)
      },
      x,
      -41,
    )
    const ringArea = glyph(flame, 7.45, 0.9)
    const border = new T.Mesh(
      new T.RingGeometry(3.41, 3.5, 72).rotateX(-PI * 0.5),
      new T.MeshBasicMaterial({ color: flame, toneMapped: false }),
    )
    const flare = halo(flame, 4)
    for (const obj of [ringArea, border, flare]) {
      obj.position.set(x, obj === flare ? 1.77 : 0.24, -41)
      root.add(obj)
    }
    return {
      x,
      ringArea,
      border,
      flare,
      beam: ray(root, flame, 0.062),
      tether: ray(root, ice, 0.036),
      bounce: ray(root, ice, 0.084),
    }
  })
  return (w, p, t, dt) => {
    const s = w.orsava.court
    for (const [i, { x, ringArea, border, flare, beam, tether, bounce }] of marks.entries()) {
      const active = s.fighting && s.anchor === i && s.turn > 0
      const held = active && s.held
      const charge = 1 - s.turn / TURN
      ringArea.visible = border.visible = flare.visible = active
      ringArea.rotation.y += dt * (0.45 + charge)
      for (const item of [ringArea, border, flare]) item.material.color.setHex(held ? ice : flame)
      flare.scale.setScalar(4 + 3 * charge + sin(t * 4))
      beam(active, 0, 5.38, -34, x, 1.77, -41, 0.43 + charge * 0.9)
      tether(active && !!p.tether, x, 1.77, -41, p.x - sunCenters[2], 1.27, p.z)
      const burst = 1 - Math.max(0, OPEN - s.open) / 0.68
      bounce(
        (held && charge > 0.72) || (s.anchor === i && burst > 0),
        x,
        1.77,
        -41,
        0,
        5.38,
        -34,
        burst > 0 ? 4 * burst : 1,
      )
    }
  }
}

export function temples(zone, root, piece) {
  const kiln = zone === 1
  piece((b) => halls(b, kiln))
  const shaft = new T.Group()
  shaft.position.z = -43
  root.add(shaft)
  const light = windowLight(shaft, kiln ? 1 : 0)
  const wheel = orrery(piece, kiln)
  // Plot classification is based on the bind pose. Moving blades can sweep
  // far below or above that plane, so let their world height drive cutaway.
  for (const mesh of wheel.children) mesh.geometry.attributes.plot.array.fill(0)
  const echo = kiln && echoLane(root)
  const controls = kiln ? mirrors(root, piece) : anchors(root, piece)
  const lock = cage(root, piece, kiln)
  let target = 0,
    previous
  return (world, hero, t, dt, camera) => {
    const s = kiln ? world.orsava.kiln : world.orsava.court
    light(t)
    shaft.visible = camera.position.y < 12
    lock(s.fighting, kiln ? s.fighting : s.open > 0, t, dt, camera)
    if (kiln) {
      wheel.rotation.z = t * 0.055
      controls(world, t, dt)
      echo(s, t)
    } else {
      // Advance the axle on missed inversions as well as successful deflections.
      const state = s.fighting ? 2 * s.beat + Number(s.open > 0) : null
      if (state !== null && previous && state !== previous && (s.open > 0 || previous % 2 === 0)) target += PI
      previous = state
      wheel.rotation.z = T.MathUtils.damp(wheel.rotation.z, target, 2.48, dt)
      controls(world, hero, t, dt)
    }
  }
}
