// A separate quadruped rig. The breast and pelvis carry opposing pairs of
// two-link legs. A hind hock bends towards the head, a fore elbow away.
import { Bone, Group, MathUtils, Object3D, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import { attackTrack, reaction } from './motion.js'
const { PI, sin, cos, min, max, atan2, hypot, acos } = Math
const { damp, clamp } = MathUtils
const tau = PI * 2
const basalt = [0x142229, 0.49],
  teal = [0x539d99, 0.57],
  mirror = [0xadcfcf, 0.54]
const braze = [0xb57744, 0.46],
  teeth = [0xe3caa3, 0.04, -4]
const eye = [0x8cfff3, 0.17, 3.32],
  onyx = [0x090609, 0.24]
const mane = [0x291e1a, 0.03, -8]
const trace = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const sides = [-1, 1]

function body(g, legs) {
  // Ribcage tapers sharply behind the withers, opening into a deep keel.
  const rings = [
    [-0.81, 0.062, 0.105, 0.916],
    [-0.71, 0.211, 0.204, 0.929],
    [-0.53, 0.252, 0.248, 0.91],
    [-0.41, 0.233, 0.237, 0.91],
    [-0.25, 0.193, 0.196, 0.922],
    [-0.09, 0.176, 0.198, 0.934],
    [0.12, 0.212, 0.274, 0.913],
    [0.28, 0.267, 0.324, 0.888],
    [0.42, 0.284, 0.347, 0.89],
    [0.56, 0.248, 0.321, 0.896],
    [0.67, 0.193, 0.263, 0.93],
    [0.74, 0.111, 0.154, 0.936],
    [0.77, 0.04, 0.055, 0.948],
  ]
  g.grid(
    basalt,
    24,
    rings.length - 1,
    (u, v, j, i) => {
      const [z, w, h, y] = rings[i],
        a = tau * u
      const light = 0.82 + 0.28 * cos(a) + 0.086 * sin(a * 7)
      return [w * sin(a), y + h * cos(a), z, light, ['hips', 'spine', MathUtils.smoothstep(z, -0.43, 0.37)]]
    },
    true,
  )
  g.bone = 'spine'
  // Overlapping blown-glass scales sit on a fluted copper breastplate.
  for (let i = 0; i < 5; i++) {
    const [z, w, h, y] = rings[9 - i]
    const strip = (u, t, d = 0) => {
      const a = u * tau,
        r = 0.022 + d + t * 0.009 - 0.036 * t * t
      return [
        (w + r) * sin(a),
        y + (h + r) * cos(a),
        z - 0.154 * t + 0.067 * cos(a * 2),
        0.64 + 0.36 * cos(a),
      ]
    }
    g.grid(i % 2 ? basalt : teal, 26, 4, (u, v) => strip(u, v), true)
    g.grid(braze, 26, 1, (u, v) => strip(u, 0.39 + 0.106 * v, 0.004), true)
  }
  g.cord(
    basalt,
    [
      [0, 0.96, 0.46, 0.26],
      [0, 1.128, 0.655, 0.253],
      [0, 1.224, 0.8, 0.171, 1, ['spine', 'head', 0.69]],
      [0, 1.271, 0.91, 0.14, 1, 'head'],
    ],
    0.15,
    14,
  )
  for (const s of sides) {
    for (let i = 0; i < 17; i++) {
      const u = i / 16,
        z = 0.791 - 0.77 * u,
        w = 0.066 + 0.067 * sin(PI * u)
      const y = 1.37 - 0.24 * u + 0.053 * sin(PI * u)
      const length = (0.16 + 0.085 * cos(i * 2.7)) * (1 - 0.5 * u)
      g.cord(
        i % 4 === 0 ? mirror : teal,
        [
          [w * s, y - 0.11, z, 0.091],
          [s * (w + 0.06), y, z - 0.11, 0.068],
          [s * (w + 0.166), y + length, z - 0.29, 0.0008],
        ],
        0.02,
        4,
      )
      g.cord(
        mane,
        [
          [s * 0.12, y - 0.29, z, 0.128],
          [s * 0.23, y - 0.156, z - 0.16, 0.07],
          [s * 0.3, y - 0.1 + 0.05 * cos(i * 3), z - 0.31, 0.001],
        ],
        0.05,
        5,
      )
    }
    g.oval(braze, s * 0.257, 0.95, 0.45, 0.065, 0.187, 0.178, 12, 8)
    g.oval(teal, s * 0.292, 0.96, 0.465, 0.05, 0.144, 0.139, 12, 7)
    g.oval(eye, s * 0.339, 0.96, 0.465, 0.011, 0.078, 0.032, 5, 4)
  }
  g.bone = 'head'
  g.oval(basalt, 0, 1.28, 0.94, 0.201, 0.19, 0.246, 16, 10)
  g.oval(basalt, 0, 1.207, 1.161, 0.126, 0.101, 0.24, 16, 8)
  g.oval(onyx, 0, 1.232, 1.368, 0.087, 0.063, 0.056, 10, 6)
  g.cord(
    teal,
    [
      [0, 1.385, 0.957, 0.098],
      [0, 1.332, 1.134, 0.063],
      [0, 1.274, 1.322, 0.023],
    ],
    0.03,
    5,
  )
  for (const s of sides) {
    g.cord(
      basalt,
      [
        [s * 0.116, 1.356, 0.896, 0.086],
        [s * 0.173, 1.511, 0.82, 0.078],
        [s * 0.236, 1.689, 0.733, 0.001],
      ],
      0.04,
      6,
    )
    g.cord(
      braze,
      [
        [s * 0.113, 1.411, 0.954, 0.054],
        [s * 0.156, 1.513, 0.883, 0.039],
        [s * 0.221, 1.658, 0.762, 0.001],
      ],
      0.04,
      5,
    )
    g.cord(
      mirror,
      [
        [s * 0.135, 1.413, 1.113, 0.086],
        [s * 0.205, 1.51, 0.986, 0.061],
        [s * 0.314, 1.694, 0.801, 0.048],
        [s * 0.327, 1.81, 0.614, 0.001],
      ],
      0.03,
      6,
    )
    g.oval(onyx, s * 0.126, 1.303, 1.085, 0.073, 0.064, 0.05, 12, 6)
    g.oval(eye, s * 0.133, 1.301, 1.118, 0.047, 0.023, 0.025, 9, 5, s * 0.51)
    g.cord(braze, [
      [s * 0.055, 1.294, 1.172, 0.023],
      [s * 0.145, 1.369, 1.12, 0.042],
      [s * 0.24, 1.432, 0.908, 0.003],
    ])
    g.cord(
      teal,
      [
        [s * 0.097, 1.246, 1.117, 0.04],
        [s * 0.187, 1.228, 1.014, 0.077],
        [s * 0.239, 1.314, 0.7, 0.002],
      ],
      0.08,
      4,
    )
    for (let i = 0; i < 6; i++) {
      const z = 1.104 + i * 0.045
      const x = s * (0.11 - 0.0017 * i * i)
      g.cord(
        teeth,
        [
          [x, 1.174, z, 0.025],
          [x, 1.129, z, 0.019],
          [x, 1.101 - (i === 4 ? 0.083 : 0), z - 0.013, 0.001],
        ],
        0.02,
        5,
      )
    }
  }
  g.bone = 'jaw'
  g.oval(basalt, 0, 1.074, 1.112, 0.116, 0.061, 0.24, 14, 7)
  g.oval([0x4b1420], 0, 1.121, 1.108, 0.109, 0.04, 0.21)
  for (const s of sides)
    for (let i = 0; i < 5; i++) {
      const x = s * (0.085 - i * i * 0.0016),
        z = 1.112 + i * 0.049
      g.cord(
        teeth,
        [
          [x, 1.093, z, 0.023],
          [x, 1.152 + (i === 4 ? 0.041 : 0), z, 0.001],
        ],
        0.02,
        5,
      )
    }
  for (const { upper, lower, foot, fore, side: s } of legs) {
    const sign = fore ? 1 : -1
    const x = s * 0.175
    const z = sign * 0.481
    const elbow = z - 0.173 * sign
    g.bone = upper.name
    g.cord(
      basalt,
      [
        [x, 1.01, z, 0.143],
        [x, 0.863, z, 0.169],
        [x, 0.75, z - 0.065 * sign, 0.14],
        [x, 0.505, elbow, 0.092],
      ],
      0.03,
      10,
    )
    g.cord(
      teal,
      [
        [x, 0.791, z - 0.037 * sign, 0.156],
        [x, 0.732, z - 0.065 * sign, 0.152],
        [x, 0.55, elbow, 0.107],
      ],
      0.04,
      9,
    )
    g.bone = lower.name
    g.oval(braze, x, 0.504, elbow, 0.11, 0.099, 0.098)
    g.cord(
      basalt,
      [
        [x, 0.541, elbow, 0.077],
        [x, 0.26, z, 0.062],
        [x, 0.109, z, 0.048],
      ],
      0.03,
      8,
    )
    g.cord(
      mirror,
      [
        [x, 0.461, elbow, 0.085],
        [x, 0.397, elbow * 0.87 + z * 0.13, 0.097],
        [x, 0.197, z, 0.058],
      ],
      0.04,
      7,
    )
    g.oval(braze, x, 0.175, z, 0.063, 0.036, 0.068, 8, 4)
    g.bone = foot.name
    g.oval(basalt, x, 0.092, z + 0.033, 0.106, 0.08, 0.113)
    for (let j = -1; j < 2; j++) {
      g.oval(teal, x + j * 0.058, 0.061, z + 0.11, 0.038, 0.049, 0.058, 7, 4)
      g.cord(
        teeth,
        [
          [x + j * 0.058, 0.072, z + 0.133, 0.02],
          [x + j * 0.059, 0.044, z + 0.181, 0.02],
          [x + j * 0.063, 0.017, z + 0.195, 0.001],
        ],
        0.01,
        5,
      )
    }
  }
  for (let i = 0; i < 10; i++) {
    g.bone = i < 5 ? 'tail' : 'brush'
    const z = -0.666 - 0.084 * i,
      y = 0.985 - 0.049 * i
    g.cord(
      i % 3 === 0 ? braze : basalt,
      [
        [0, y, z, 0.071],
        [0, y - 0.039, z - 0.063, 0.083],
        [0, y - 0.069, z - 0.112, 0.05],
      ],
      0.052,
      7,
    )
    g.cord(
      teal,
      [
        [0, y + 0.024, z, 0.058],
        [0, y + 0.022, z - 0.105, 0.064],
        [0, y + 0.046, z - 0.215, 0.001],
      ],
      0.04,
      4,
    )
  }
}

let shared
export function mirrorHound(Suit, surface) {
  const b = {}
  const joint = (name, parent, x, y, z) => {
    const bone = (b[name] = new Bone())
    bone.name = name
    bone.position.set(x, y, z)
    parent?.add(bone)
    return bone
  }
  const hips = joint('hips', null, 0, 0.96, -0.481)
  const spine = joint('spine', hips, 0, 0, 0.962)
  const head = joint('head', spine, 0, 0.25, 0.309)
  const jaw = joint('jaw', head, 0, -0.076, 0.152)
  const tail = joint('tail', hips, 0, 0.016, -0.181)
  const brush = joint('brush', tail, 0, -0.236, -0.416)
  const legs = []
  for (const fore of [false, true])
    for (const side of sides) {
      const name = fore ? 'fore' : 'hind',
        j = fore ? 1 : -1
      const upper = joint(name + side, fore ? spine : hips, side * 0.175, 0, 0)
      const lower = joint(name + 'Knee' + side, upper, 0, -0.455, -0.173 * j)
      const foot = joint(name + 'Paw' + side, lower, 0, -0.396, 0.173 * j)
      legs.push({ fore, side, upper, lower, foot, a: lower.position.length(), d: foot.position.length() })
    }
  if (!shared) {
    const g = new Suit(Object.keys(b))
    body(g, legs)
    shared = g.geometry()
  }
  const root = new Group()
  const mesh = new SkinnedMesh(shared, surface(0, false))
  root.add(mesh)
  mesh.add(hips)
  const bones = new Skeleton(Object.values(b))
  mesh.bind(bones)
  mesh.boundingSphere = new Sphere(new Vector3(0, 0.888, 0), 2.66)
  mesh.castShadow = mesh.receiveShadow = true
  const tip = new Object3D()
  head.add(tip)
  tip.position.set(0, 0.026, 0.574)
  const strike = attackTrack('wraith', true)
  const recoil = reaction()
  let pace = 0
  const phase = Math.random() * tau
  let stride = phase,
    fall = 0
  function animate(t, dt, p = {}) {
    const { cast = 0, dead = false, hit = 0, moving = false, velocity = 3.5 } = p
    mesh.material = surface(hit, false, p.fade)
    if ((p.frozen && !dead) || (dead && fall > 0.999)) return
    pace = damp(pace, moving && !dead ? clamp(velocity, 0, 6) : 0, 13, dt)
    fall = damp(fall, Number(dead), 8, dt)
    const { wind, swing } = strike(cast, dt, dead)
    const { stagger, flinch, lateral } = recoil(hit, dt, p.hitAngle)
    const speed = min(1, pace / 3.6)
    const rate = (1 + pace * 0.24) * min(1, pace)
    stride += dt * tau * rate
    const heave = 0.045 * speed * sin(2 * stride)
    const breath = 0.012 * sin(3.21 * t + phase)
    const lunge = 0.28 * swing - 0.14 * wind
    const lift = 0.118 * wind - 0.024 * swing
    hips.position.set(
      -0.087 * lateral,
      0.954 - 0.59 * fall - 0.137 * wind - 0.092 * stagger + heave + breath,
      -0.481 + lunge - 0.169 * stagger,
    )
    hips.rotation.set(0.108 * wind - 0.107 * swing, 0.074 * speed * cos(stride), 1.53 * fall)
    spine.rotation.set(0.115 * wind - 0.217 * swing, -0.162 * speed * cos(stride), 0.04 * speed * sin(stride))
    head.rotation.set(
      0.18 * wind - 0.074 * swing + 0.041 * sin(t * 2.66 + phase) - 0.26 * flinch,
      0.085 * sin(t * 1.72 + phase) + 0.17 * speed * cos(stride),
      0.17 * lateral,
    )
    jaw.rotation.x = 0.055 + 0.052 * sin(5 * t + phase) + 0.73 * wind + 0.047 * swing + 0.18 * stagger
    tail.rotation.set(0.25 * sin(t * 3 + phase) + 0.24 * speed, 0.49 * sin(t * 4.2 + phase), 0)
    brush.rotation.set(0.24 * sin(t * 3 + phase - 1.6) + 0.25 * wind, 0.39 * sin(t * 4.2 + phase - 1.05), 0)
    const contact = 0.52 - 0.2 * speed
    const length = clamp((pace * contact) / max(rate, 0.01), 0, 0.87)
    for (const { fore, side, upper, lower, foot, a, d } of legs) {
      // Diagonal paws touch together at a trot. During a bite the rear
      // pair push off first, with the forepaws reaching past the muzzle.
      const k = fore ? 1 : -1
      const u = (stride / tau + (k * side > 0 ? 0.5 : 0)) % 1
      const w = max(0, (u - contact) / (1 - contact))
      const reach = (u < contact ? 0.5 - u / contact : -0.5 * cos(PI * w) - 0.09 * sin(tau * w)) * length
      const rise = sin(PI * w) * 0.291 * speed + (fore ? lift + wind * 0.128 : 0)
      const z = reach - lunge + (fore ? 0.49 * swing : 0)
      const y = hips.position.y - (fore ? 0.103 * wind - 0.103 * swing : 0) - 0.109 - rise
      const len = clamp(hypot(z, y), 0.22, a + d - 0.0001)
      const beta = atan2(-z, y)
      const first = beta + k * acos(clamp((len * len + a * a - d * d) / (2 * a * len), -1, 1))
      const last = beta - k * acos(clamp((len * len + d * d - a * a) / (2 * d * len), -1, 1))
      upper.rotation.x = first - atan2(k * 0.173, 0.455) - hips.rotation.x - (fore ? spine.rotation.x : 0)
      lower.rotation.x = last - first + atan2(k * 0.173, 0.455) + atan2(k * 0.173, 0.396)
      foot.rotation.x = -last - atan2(k * 0.173, 0.396) + 0.67 * speed * sin(PI * w)
    }
  }
  animate(0, 0)
  return { root, tip, animate, dispose: () => bones.dispose() }
}
