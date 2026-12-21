import * as T from 'three'
import { warning } from '../expedition-warning.js'
import { patina } from '../../render/patina.js'
import { stairY } from './lethra-terrain.js'
import { stairGap, sides } from './lethra-obstacles.js'
import { lethraFight } from './lethra-encounters.js'
import {
  stone,
  ivory,
  bronze,
  gold,
  slate,
  amber,
  ice,
  night,
  jade,
  arch,
  compass,
  hoop,
  dial,
  column,
} from './lethra-instruments.js'

const { sin, cos, PI } = Math
const tau = 2 * PI
export const alarmBounds = (zone) => [[zone === 1 ? 10.5 : -10.5, 27]]
export const petalAngle = (phase, remaining) => {
  if (phase === 'strike') return 0.49 + 0.82 * Math.min(1, (5 - remaining) * 1.9, remaining * 1.9)
  if (phase === 'shutterWest') return 0.49
  if (phase === 'shutterEast') return 0.34
  if (phase === 'west') return 0.23
  return 0.13
}
function stairs(b) {
  // Two bowed staircases hug opposite sides of the gap. Overlapping tread
  // fronts leave no daylight through the rise. The physics surface is smooth.
  for (let i = 0; i < 56; i++) {
    const z = i * 0.5 - 14,
      y = stairY(z + 0.25),
      a = stairGap(z),
      c = stairGap(z + 0.5)
    for (const s of sides) {
      const x = s * (14 + (a + c) / 2) * 0.5
      b.box('tile', stone, x, y - 0.23, z + 0.25, 14 - (a + c) / 2, 0.46, 0.51)
      b.box('metal', gold, x, y + 0.012, z + 0.46, 14 - (a + c) / 2, 0.036, 0.055)
      b.box('metal', bronze, s * (a + 0.19), y + 0.08, z + 0.25, 0.32, 0.31, 0.52)
      if (i % 4 === 0) {
        b.drum('metal', bronze, s * 13.4, y + 0.6, z, 0.11, 0.08, 1.34, 8)
        b.beam('metal', gold, s * 13.4, y + 1.26, z, s * 13.4, stairY(z + 2) + 1.26, z + 2, 0.09)
      }
    }
  }
}
function foundation(b, mirror) {
  const light = mirror ? ice : amber
  for (const [w, z, d] of [
    [11, 20.5, 13],
    [14, -17, 6],
    [24, -42, 44],
  ])
    b.box('tile', mirror ? slate : 0x393342, 0, -0.27, z, 2 * w, 0.74, d)
  if (mirror) stairs(b)
  else {
    b.box('tile', slate, 0, -0.27, 0, 28, 0.74, 28)
    for (const s of sides) {
      b.box('metal', gold, 9 * s, 0.125, 0, 0.13, 0.04, 28)
      compass(b, 4 * s, 0.144, 6 * s, 2.4, s === 1 ? amber : ice)
      for (let i = -1; i <= 1; i++) b.box('metal', gold, s * 4 + 0.53 * i, 0.146, s * 6, 0.23, 0.041, 2.1)
    }
  }
  b.box('tile', night, 0, 23, 1, 37, 2, 47)
  b.box('tile', slate, 0, 10, 28, 33, 23, 1.5)
  for (const z of [-15, 15]) arch(b, 0, 0.1, z, 9, 7.86, 1.22)
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) * PI) / 7,
        x = s * 22.2 * sin(a),
        z = -42 + 22.2 * cos(a)
      column(b, x, 0.1, z, 1.25, 22, mirror ? stone : slate)
      b.beam('metal', gold, x, 21, z, x * 0.14, 31, -42 + 0.14 * (z + 42), 0.34)
      b.drum('glow', light, x, 12, z, 0.961, 0.973, 7, 10)
      b.drum('metal', bronze, x, 19.1, z, 1.1, 1.3, 1.09, 12)
      if (i % 2 === 0) b.light(x * 0.92, 4, z, light, 29, 4.7)
    }
    for (let i = 0; i < 5; i++) {
      const z = 24 - 9 * i
      b.box('stone', night, 16.3 * s, 9, z, 1.68, 36, 9.1)
      b.box('glow', light, 15.38 * s, 11, z, 0.34, 15, 0.93)
      b.beam('metal', bronze, 15.3 * s, 13, z, 0, 19, z, 0.48)
    }
    const x = s * 6,
      t = s === -1 ? amber : ice
    b.drum('metal', bronze, x, 0.13, -32, 1.81, 1.97, 0.13, 24)
    b.drum('metal', night, x, 0.2, -32, 1.62, 1.74, 0.06, 24)
    hoop(b, x, 0.263, -32, 1.42, 0, t, 0.054, 32, true)
    b.light(x, 1.5, -32, t, 18, 3.8)
    if (mirror) {
      dial(b, x, 1.78, -32, 1.14, t)
      if (s < 0) b.sphere('glow', t, x, 1.78, -31.74, 0.49, 0.49, 0.17, true)
      else hoop(b, x, 1.78, -31.8, 0.47, PI / 2, t, 0.083, 23, true)
    } else {
      b.drum('metal', bronze, x, 0.33, -32, 0.96, 1.08, 0.24, 18)
      b.drum('metal', night, x, 0.47, -32, 0.83, 0.94, 0.13, 18)
      // A shutter is a bank of five louvres between two cast cheeks.
      for (const side of sides) {
        b.box('metal', bronze, x + side * 0.74, 0.99, -32, 0.17, 1.39, 0.24)
        b.sphere('metal', gold, x + side * 0.74, 1.71, -32, 0.17, 0.13, 0.17)
      }
      b.beam('metal', gold, x - 0.75, 1.57, -32, x + 0.75, 1.57, -32, 0.15)
      for (let k = -2; k <= 2; k++) {
        b.box('metal', gold, x + 0.25 * k, 0.99, -32, 0.27, 0.94, 0.12, -0.75 * s)
        b.box('glow', t, x + 0.25 * k, 1.14, -31.86, 0.046, 0.53, 0.06)
      }
    }
  }
  b.drum('metal', gold, 0, 0.128, -29, 1.3, 1.4, 0.1, 18)
  b.drum('metal', night, 0, 0.181, -29, 1.16, 1.22, 0.056, 18)
  compass(b, 0, 0.161, -42, 19.3, light)
  hoop(b, 0, 19, -42, 21.7, 0, gold, 0.46, 56)
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36,
      x = 29.3 * cos(a),
      z = -42 + 29.3 * sin(a)
    if (z > -21 && Math.abs(x) < 15.6) continue
    b.box('tile', night, x, 8, z, 5.25, 46, 2, PI / 2 - a)
    b.box('metal', gold, x * 0.96, 12, -42 + 28.1 * sin(a), 0.41, 31, 0.65, PI / 2 - a)
    b.box('glow', light, x * 0.96, 9, -42 + 28.1 * sin(a), 1.27, 10, 0.37, PI / 2 - a)
  }
}
function parallax(piece) {
  // Upper mirrors counter-rotate. Both move in the same realm time as
  // their reflected readings on the pads below.
  const lens = piece(
    (b) => {
      for (const k of [-1, 1])
        hoop(b, 0, 0, 0, k < 0 ? 6.71 : 7.78, PI / 2 + k * 0.19, k < 0 ? ice : bronze, 0.33, 52, k < 0)
      dial(b, 0, 0, 0, 5.25, ice)
      b.sphere('metal', jade, 0, 0, -1.04, 5.78, 5.78, 0.74, true)
    },
    0,
    -54,
  )
  lens.position.y = 13
  const mirrors = sides.map((s) => {
    const arm = piece(
      (b) => {
        dial(b, 0, 0, 0, 3.83, s < 0 ? amber : ice)
        for (const k of sides) b.pipe('metal', gold, k * 3.47, 1.73, 0, k * 3.47, 20, 0, 0.13)
      },
      s * 10.91,
      -38,
    )
    arm.position.y = 13
    return arm
  })
  return (t, f) => {
    lens.rotation.z = t * 0.165
    lens.position.y = 12 + sin(t * 0.72) * 0.66
    for (const [i, arm] of mirrors.entries()) {
      arm.rotation.y = sides[i] * (0.18 + 0.34 * sin(t * 0.71))
      arm.position.y =
        12 + sin(t * 0.58 + i * PI) * 0.57 + ((i === 0 ? f.phase === 'sun' : f.phase === 'moon') ? -2.13 : 0)
    }
  }
}
function crown(piece) {
  // Pivot each section around its outer horizontal hinge. Six folded
  // segments reveal the sky as the last of the shutters is closed.
  const petals = Array.from({ length: 6 }, (_, i) => {
    const a = (i * PI) / 3
    const blade = piece(
      (b) => {
        const apex = [0, 3.39, -18.48]
        const left = [-10.69, 0, 0],
          right = [10.69, 0, 0]
        b.face('metal', i % 2 ? jade : slate, [left, apex, right])
        b.beam('metal', gold, ...left, ...apex, 0.38)
        b.beam('metal', gold, ...right, ...apex, 0.38)
        b.beam('glow', amber, 0, 0, 0, ...apex, 0.117)
        b.pipe('metal', bronze, ...left, ...right, 0.41)
        for (const s of sides) {
          b.beam('metal', bronze, s * 7.9, -0.15, 0, 0, 2.4, -14, 0.29)
          b.beam('metal', gold, 0, 0.32, -3, s * 2.7, 0.96, -6.6, 0.24)
          b.beam('metal', gold, s * 2.7, 0.96, -6.6, 0, 1.72, -10.65, 0.24)
          b.beam('glow', ice, s * 6.19, 0.25, -2.61, s * 3.1, 0.94, -6.6, 0.093)
        }
        b.sphere('glow', ice, 0, 0.91, -6.6, 0.63, 0.63, 0.63, true)
      },
      18.48 * sin(a),
      -42 + 18.48 * cos(a),
    )
    blade.position.y = 21
    blade.rotation.order = 'YXZ'
    blade.rotation.y = a
    return blade
  })
  const meridian = piece(
    (b) => {
      hoop(b, 0, 0, 0, 17.73, 0.19, gold, 0.39, 72)
      for (let i = 0; i < 12; i++) {
        const t = (tau * i) / 12
        b.beam(
          'metal',
          bronze,
          16 * cos(t),
          3 * sin(t),
          16 * sin(t),
          19 * cos(t),
          3.7 * sin(t),
          19 * sin(t),
          0.4,
        )
      }
    },
    0,
    -42,
  )
  meridian.position.y = 14
  return (t, f) => {
    for (const blade of petals) blade.rotation.x = petalAngle(f.phase, f.remaining)
    meridian.rotation.y = t * 0.27
  }
}
function abyss(root, mirror) {
  const mat = new T.MeshBasicMaterial({ map: patina(), side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
  vec3 n=texture2D(map,vMapUv*1.62).rgb;
  vec3 haze=texture2D(map,vMapUv*5.4).rgb;
  vec3 c=mix(vec3(.002,.003,.022),vec3(.09,.42,.53),smoothstep(.38,.77,n.x+.24*haze.y));
  diffuseColor.rgb=c+vec3(1.,.8,.48)*smoothstep(.86,1.,haze.z);
 `,
    )
  }
  const sky = new T.Mesh(new T.PlaneGeometry(72, 112).rotateX(-PI / 2), mat)
  sky.position.set(0, mirror ? -8 : 34, -23)
  root.add(sky)
}
export function hall(zone, root, piece) {
  const mirror = zone === 1
  piece((b) => foundation(b, mirror))
  abyss(root, mirror)
  // The kit classifies floor inlays in local coordinates. These meshes
  // are batched around a hinge, then lifted over the arena. Use the normal
  // cutaway for the entire assembly so no low arc masks a boss from above.
  const suspended = []
  function overhead(...args) {
    const group = piece(...args)
    group.traverse((o) => o.geometry?.attributes.plot?.array.fill(0))
    suspended.push(group)
    return group
  }
  const update = mirror ? parallax(overhead) : crown(overhead)
  const danger = warning(root, alarmBounds(zone), 0.316, -42, 44)
  return (w, _p, _t, _dt, camera) => {
    // At the end of the masonry shader's fade, skip those draws completely.
    const tactical = camera && camera.matrixWorldInverse.elements[6] >= 0.6
    for (const group of suspended) group.visible = !tactical
    const f = lethraFight(w, zone)
    danger(f.phase === 'warning' ? f.remaining : 0)
    update(w.time, f)
  }
}
