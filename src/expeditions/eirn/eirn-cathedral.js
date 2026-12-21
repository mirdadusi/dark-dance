import * as T from 'three'
import { EIRN, ports } from './eirn-plan.js'
import { patina } from '../../render/patina.js'
import { glyph } from '../../render/realm.js'

const { PI, sin, cos } = Math
const tau = 2 * PI,
  sides = [-1, 1]
const basalt = 0x51616d,
  chalk = 0xa7bab0,
  granite = 0x748388,
  lead = 0x302a2b
const brass = 0xb88b4a,
  gold = 0xf9bd59,
  oxidized = 0x568b83,
  storm = 0x304355
const panes = [0x239ca9, 0x68f4ef, 0x1a5079, 0x328693, 0xe68c47, 0xffd284]

function corner(b, x, z, h) {
  const { drum, box, beam } = b
  b.footprint(x, z, 4.7, 4.7)
  drum('stone', basalt, x, h * 0.5 - 1, z, 2.25, 3.37, h + 2, 8, PI / 8)
  for (const [alt, r] of [
    [2.3, 3.52],
    [4, 3.46],
    [7.7, 3.24],
    [h - 0.66, 2.73],
  ]) {
    drum('stone', chalk, x, alt, z, r, r, 0.33, 8, PI / 8)
    drum('metal', brass, x, alt + 0.28, z, r - 0.12, r - 0.12, 0.13, 8, PI / 8)
  }
  for (let k = 0; k < 8; k++) {
    const a = (tau * k) / 8,
      dx = sin(a),
      dz = cos(a)
    for (const s of sides) {
      beam(
        'stone',
        granite,
        x + dx * 3.1 + s * dz * 0.53,
        2,
        z + dz * 3.1 - s * dx * 0.53,
        x + dx * 2.35 + s * dz * 0.33,
        h + 0.7,
        z + dz * 2.35 - s * dx * 0.33,
        0.38,
      )
    }
    const u = x + 2.18 * dx,
      v = z + 2.18 * dz
    drum('stone', chalk, u, h + 0.32, v, 0.38, 0.53, 1.3, 8)
    drum('roof', storm, u, h + 2.45, v, 0.01, 0.43, 3.18, 8)
    box('glow', panes[k % 3], x + 2.28 * dx, h - 3.59, z + 2.28 * dz, 0.51, 4.9, 0.26, a)
  }
  drum('roof', storm, x, h + 3.12, z, 0.49, 2.51, 6.42, 8, PI / 8)
  drum('metal', gold, x, h + 6.46, z, 0.43, 0.63, 0.3)
  drum('roof', oxidized, x, h + 8.54, z, 0.04, 0.62, 4.61, 8)
  drum('metal', gold, x, h + 10.76, z, 0.15, 0.064, 1.21, 6)
  b.footprint()
}

// Each pointed opening is sprung from two intersecting arcs. The outer
// colonnade is beyond the playable nave, keeping all three lanes open.
function vault(b, x, z, side, r, h, scale = 1) {
  const frame = (u, y, v) => (side ? [x + side * v, y, z + u] : [x + u, y, z + v])
  const beam = (c, p, q, w, d) => b.beam('stone', c, ...p, ...q, w, d)
  const tip = h + Math.sqrt(3) * r
  for (const s of sides) {
    const phi = (a, d, v) => frame(s * ((2 * r + d) * cos(a) - r), h + (2 * r + d) * sin(a), v)
    for (const [d, c, w] of [
      [0, chalk, 0.31],
      [0.46, basalt, 0.67],
      [1.02, granite, 0.21],
    ]) {
      const o = d * scale,
        width = w * scale
      const angle = Math.acos(r / (2 * r + o))
      for (let j = 0; j < 10; j++)
        beam(
          j % 2 ? c : d === 0 ? chalk : granite,
          phi((angle * j) / 10, o, 0),
          phi((angle * (j + 1)) / 10, o, 0),
          width,
          width * 1.6,
        )
      beam(c, frame(s * (r + o), 0, 0), frame(s * (r + o), h, 0), width, width * 1.6)
    }
    for (const y of [2.4, h - 0.61, h]) {
      b.drum('stone', chalk, ...frame(s * (r + 0.42 * scale), y, 0), 0.81 * scale, 0.75 * scale, 0.33, 8)
    }
  }
  b.drum('stone', granite, ...frame(0, tip + 0.87 * scale, 0), 0.36 * scale, 0.79 * scale, 1.8 * scale, 8)
  b.drum('metal', brass, ...frame(0, tip + 2.11 * scale, 0), 0.02, 0.37 * scale, 1.26 * scale, 8)
}

function rose(b) {
  const y = 13.42,
    z = -81.67
  const p = (a, r, d = 0) => [r * cos(a), y + r * sin(a), z + d]
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      v = (tau * (i + 1)) / 24,
      m = (a + v) / 2
    for (const [r, w, c] of [
      [6.33, 0.81, basalt],
      [5.87, 0.31, chalk],
      [5.64, 0.18, brass],
      [4.92, 0.1, lead],
      [1.84, 0.18, brass],
      [0.87, 0.19, lead],
    ]) {
      b.beam(c === brass ? 'metal' : 'stone', c, ...p(a, r), ...p(v, r), w, w * 1.51)
    }
    b.face('glow', panes[4 + (i % 2)], [p(a, 0), p(a, 0.9), p(v, 0.9)])
    for (const [inner, outer, tint] of [
      [0.9, 1.84, i % 2],
      [1.84, 4.92, 1 + (i % 3)],
      [4.92, 5.64, 4 + (i % 2)],
    ]) {
      b.face('glow', panes[tint], [p(a, inner), p(v, inner), p(v, outer), p(a, outer)])
      b.beam('metal', lead, ...p(a, inner, 0.05), ...p(a, outer, 0.05), 0.108)
    }
    for (const u of [a, v]) {
      b.beam('metal', brass, ...p(u, 3.6, 0.18), ...p(m, 4.92, 0.18), 0.124)
      b.beam('metal', brass, ...p(u, 3.6, 0.18), ...p(m, 1.84, 0.18), 0.124)
    }
    if (i % 2 === 0) b.sphere('metal', gold, ...p(a, 5.29, 0.2), 0.19)
  }
  // The stair-stepped clerestory shoulders the rose. Four flying arches
  // spring from the north piers to the tracery ring.
  b.box('stone', basalt, 0, 10.5, z - 0.91, 17.92, 10.84, 1.33)
  b.box('stone', basalt, 0, 17.7, z - 1.11, 14, 3.8, 1.33)
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = s * (9.27 + 2.42 * i)
      const h = 21.7 - 2.67 * i
      b.box('stone', granite, x, h * 0.5 - 1, z - 0.32, 0.84, h + 2, 1.55)
      b.drum('stone', chalk, x, h, z - 0.32, 0.69, 0.8, 0.42, 8)
      b.drum('roof', storm, x, h + 2.36, z - 0.32, 0.01, 0.77, 4.23, 8)
      b.beam('stone', chalk, x, h - 0.66, z - 0.71, x + s * 2.7, h - 4.47, z - 0.71, 0.47)
    }
    for (const angle of [PI * 0.76, PI * 0.93, PI * 1.14, PI * 1.3]) {
      const px = 6.37 * cos(angle),
        py = y + 6.37 * sin(angle)
      b.beam('stone', chalk, s * px, py, z + 0.03, -s * 9.3, py + 1.6, z + 0.03, 0.29)
    }
  }
  b.light(0, 12.7, z + 0.09, 0x6daffc, 50, 13)
  for (let i = -5; i <= 5; i++) {
    const x = i * 2.8,
      h = 6.4 + Math.pow(Math.abs(i) / 5, 3) * 10
    b.box('stone', granite, x, h * 0.5 - 1, z - 0.54, 2.72, h + 2, 1.36)
    b.box('glow', panes[Math.abs(i) % 3], x, h * 0.5 + 1, z + 0.17, 1.31, h - 2, 0.12)
    b.box('stone', basalt, x, h * 0.5 + 1, z + 0.27, 0.14, h - 2, 0.18)
    b.box('stone', basalt, x, h * 0.5 + 0.71, z + 0.34, 1.37, 0.17, 0.18)
    b.box('stone', chalk, x, h + 0.13, z + 0.09, 2.75, 0.31, 0.89)
    b.box('metal', brass, x, h - 0.24, z + 0.05, 2.75, 0.14, 0.67)
    for (const side of sides) {
      b.beam('stone', chalk, x + side * 1.3, h, z + 0.19, x, h + 1.29, z + 0.19, 0.28, 0.46)
      b.drum('stone', granite, x + side * 1.18, h / 2, z + 0.32, 0.19, 0.28, h + 1.7, 8)
    }
  }
}

function sanctuary(b) {
  const { box, beam, drum } = b
  for (const s of sides) {
    for (const z of [-44, -80]) corner(b, s * 19.66, z, z === -44 ? 19.1 : 24)
    box('stone', basalt, s * 17.53, 0.1, -62.41, 2.13, 4.08, 37.32)
    for (let k = 0; k < 4; k++) {
      const z = -48.84 - k * 8.96
      vault(b, s * 17.63, z, s, 3.81, 7.6)
      const x = s * 17.78
      for (const q of sides) {
        // Narrow stained lancets alternate with arches open to the sea.
        if (k % 2 === 1) {
          const u = z + q * 1.9,
            c = panes[k + 1]
          box('glow', c, x, 5.63, u, 0.17, 7.64, 2.48)
          b.face('glow', c, [
            [x, 9.43, u - 1.24],
            [x, 9.43, u + 1.24],
            [x, 11.8, u],
          ])
          beam('metal', lead, x - s * 0.17, 1.96, u, x - s * 0.17, 11.83, u, 0.123)
          for (let j = 0; j < 4; j++) box('metal', lead, x - s * 0.22, 3.85 + j * 1.48, u, 0.132, 0.11, 2.61)
        }
      }
      drum('stone', basalt, s * 17.62, 6.53, z - 4.48, 0.76, 1.13, 13.56, 8)
      drum('roof', storm, s * 17.62, 15.46, z - 4.48, 0.04, 0.96, 5.32, 8)
      // Only a few broken ribs survive the shipwreck.
      for (const [thick, col, span] of [
        [0.69, granite, 6.4],
        [0.19, chalk, 7.58],
      ]) {
        const edge = s * (17.69 - thick)
        beam('stone', col, edge, 7.21, z - 4.48, edge - s * span * 0.42, 11.93, z - 4.48, thick)
        beam('stone', col, edge - s * span * 0.42, 11.93, z - 4.48, edge - s * span, 14.54, z - 4.48, thick)
      }
    }
    // Raised brass strips divide the exact west, centre and east lanes.
    for (const x of [5.5, 16.3]) {
      box('metal', brass, s * x, 1.046, -62.5, 0.096, 0.026, 37)
      for (let i = 0; i < 17; i++)
        box('metal', brass, s * x, 1.06, -45 - i * 2.2, 0.31, 0.023, 0.31, PI * 0.25)
    }
    for (let i = 0; i < 7; i++) {
      const z = -44.5 - 5.8 * i
      const x = s * 16.72
      drum('stone', chalk, x, 1.83, z, 0.39, 0.61, 1.71, 8)
      drum('metal', brass, x, 2.76, z, 0.47, 0.21, 0.37, 8)
      drum('glow', gold, x, 2.99, z, 0.38, 0.42, 0.15, 8)
      b.light(x, 3.03, z, 0xff9338, 14, 2.01)
    }
  }
  vault(b, 0, -82.3, 0, 8.94, 6.2, 1.51)
  rose(b)
  // Low offering stone in the entry gallery.
  drum('stone', basalt, 0, 1.17, -47, 1.66, 1.82, 0.22, 12)
  drum('metal', brass, 0, 1.32, -47, 1.23, 1.49, 0.07, 12)
  drum('stone', granite, 0, 1.45, -47, 0.97, 1.26, 0.19, 12)
  drum('metal', brass, 0, 1.61, -47, 0.97, 0.76, 0.14, 12)
  drum('glow', 0x66e6db, 0, 1.72, -47, 0.91, 0.92, 0.07, 12)
  b.light(0, 1.96, -47, 0x4affdd, 16, 2.93)
}

function bells(piece) {
  return ports.slice(9).map(({ x, z }, i) => {
    const u = x - EIRN
    piece(u, z, ({ beam, drum, box }) => {
      for (const s of sides) {
        drum('stone', basalt, s * 1.19, 1.29, 0, 0.32, 0.49, 0.59, 8)
        drum('stone', chalk, s * 1.19, 2.77, 0, 0.16, 0.28, 2.83, 8)
        drum('metal', brass, s * 1.19, 4.1, 0, 0.26, 0.23, 0.31)
        drum('metal', gold, s * 1.19, 4.73, 0, 0.023, 0.18, 1.19)
        beam('metal', brass, s * 1.19, 4.1, 0, 0, 4.87, 0, 0.19)
      }
      box('wood', 0x5b4536, 0, 4.01, 0, 2.61, 0.14, 0.21)
    })
    const { group } = piece(u, z, ({ drum, sphere }) => {
      const c = [0xaf7b45, 0xbb976a, 0x719993][i]
      const lines = [
        [0, 0.18],
        [-0.27, 0.23],
        [-0.36, 0.41],
        [-0.48, 0.52],
        [-0.91, 0.56],
        [-1.28, 0.72],
        [-1.39, 0.91],
      ]
      for (let k = 1; k < lines.length; k++) {
        const [y, r] = lines[k],
          [v, R] = lines[k - 1]
        drum('metal', c, 0, (y + v) / 2, 0, R, r, v - y, 20)
      }
      for (const [y, r] of [
        [-0.48, 0.55],
        [-0.88, 0.59],
        [-1.15, 0.7],
        [-1.42, 0.94],
      ])
        drum('metal', gold, 0, y, 0, r, r, 0.072, 20)
      sphere('metal', brass, 0, -1.47, 0, 0.23, 0.29, 0.23, true)
    })
    group.position.y = 4
    return group
  })
}

// The warning and flood occupy exactly the server's 11 x 37 m lane. The
// stripes remain distinct from the flood even without colour perception.
function flood(root) {
  const phase = { value: 0 },
    time = { value: 0 }
  const water = new T.Mesh(
    new T.PlaneGeometry(11, 37, 18, 60).rotateX(-PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { phase, time, noise: { value: patina() } },
      vertexShader: `
        uniform float phase, time;
        varying vec2 st;
        void main(){
          st=uv;
          vec3 point=position;
          float ripple=sin(point.z*2.-time*9.)+.52*sin(point.z*3.+point.x*1.7-time*4.);
          if(phase<=.0) point.y+=(.45+.21*ripple)*smoothstep(-1.2,-.61,phase);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
        }`,
      fragmentShader: `
        uniform float phase, time; uniform sampler2D noise;
        varying vec2 st;
        void main(){
          float side=abs(st.x-.5)*2.;
          vec2 foam=texture2D(noise,st*vec2(1.7,4.)+vec2(time*.03,time*.25)).rg;
          vec3 color;
          float opacity;
          if(phase>.0){
            float wash=.5+.5*cos(time*9.+foam.y);
            float stripe=smoothstep(.72,.76,fract(st.y*13.+st.x*4.+time*.8));
            float rim=smoothstep(.94,.97,side);
            color=mix(vec3(.79,.018,.006),vec3(1.,.51,.017),stripe*.67+rim*.33);
            opacity=.26+.19*wash+.16*stripe+rim*.36;
          }else{
            float top=smoothstep(.56,.78,foam.r*.64+foam.g*.36);
            color=mix(vec3(.012,.29,.43),vec3(.69,1.,1.),top);
            opacity=(.64+.33*top)*smoothstep(-1.2,-.76,phase);
          }
          gl_FragColor=vec4(color,opacity);
          #include <colorspace_fragment>
        }`,
    }),
  )
  water.position.set(0, 1.112, -62.5)
  root.add(water)
  return (s, t) => {
    water.visible = s.fighting && s.surge <= 2.5
    water.position.x = 11 * (s.lane - 1)
    phase.value = s.surge
    time.value = t
  }
}

export function cathedral(root, piece) {
  piece(0, 0, sanctuary)
  const choir = bells(piece)
  const wave = flood(root)
  const seal = glyph(0x82ede2, 10.8, 0.57)
  root.add(seal)
  seal.position.set(0, 1.083, -63)
  return (s, t) => {
    seal.rotation.y = t * 0.086
    seal.material.opacity = s.fighting ? 0.41 : 0.72
    for (const [i, bell] of choir.entries()) {
      bell.rotation.x =
        s.fighting && s.bell === i && s.exposed > 10 ? sin((14 - s.exposed) * 7) * (s.exposed - 10) * 0.19 : 0
    }
    wave(s, t)
  }
}
