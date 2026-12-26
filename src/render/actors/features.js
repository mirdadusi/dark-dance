import { finishNow } from '../slices.js'
import { elvenFeatures } from './dark-elf.js'
import { skinCoordinates } from './visages.js'
import { skull, relief, pairedRadius } from '../../core/mage-profile.js'
import { paintBrow, paintEyes } from './eyes.js'
// Anatomy for close-up dialogue. All details are part of the one skinned
// mesh, so an expression doesn't require a new set of materials or textures.
const { abs, sin, cos, exp, PI, sqrt, min, max } = Math
const bell = (x) => exp(-x * x)
const saturate = (x) => min(1, max(0, x))
const shadow = [0x311411, 0.04]
const tau = PI * 2

// Radii and centre of each profile ring. The head isn't a solid of
// revolution: the jaw is set forward and narrows into the chin.
const profile = [
  [1.781, 0.018, 0.022, 0.054],
  [1.799, 0.052, 0.065, 0.063],
  [1.819, 0.079, 0.094, 0.056],
  [1.843, 0.099, 0.113, 0.039],
  [1.863, 0.109, 0.118, 0.037],
  [1.89, 0.116, 0.124, 0.036],
  [1.919, 0.123, 0.125, 0.032],
  [1.949, 0.133, 0.137, 0.025],
  [1.968, 0.139, 0.144, 0.02],
  [1.99, 0.138, 0.145, 0.02],
  [2.019, 0.138, 0.149, 0.02],
  [2.055, 0.137, 0.151, 0.012],
  [2.095, 0.128, 0.145, 0.002],
  [2.126, 0.108, 0.122, -0.009],
  [2.15, 0.079, 0.095, -0.007],
  [2.166, 0.041, 0.046, -0.007],
  [2.172, 0.003, 0.003, 0],
]
function ring(y, shape = profile) {
  let i = 0
  while (i < shape.length - 2 && shape[i + 1][0] < y) i++
  const a = shape[i],
    b = shape[i + 1]
  const t = saturate((y - a[0]) / (b[0] - a[0]))
  // Hermite interpolation with tangents measured in head space. A straight
  // interpolation leaves visible horizontal ridges at the cheek and jaw.
  const prev = shape[max(i - 1, 0)]
  const next = shape[min(i + 2, shape.length - 1)]
  const curve = (j) => {
    const delta = b[0] - a[0]
    const left = ((b[j] - prev[j]) * delta) / (b[0] - prev[0])
    const right = ((next[j] - a[j]) * delta) / (next[0] - a[0])
    return a[j] + (b[j] - a[j]) * t * t * (3 - 2 * t) + t * (1 - t) * (left * (1 - t) - right * t)
  }
  return [curve(1), curve(2), curve(3)]
}
function cheeks({ jaw, age, brow, nose }, x, y) {
  const r = abs(x)
  // Eye sockets, cheek bones and nasolabial folds.
  const orbit = bell((r - 0.055) / 0.038) * bell((y - 1.986) / 0.019)
  const arch = bell((r - 0.046) / 0.057) * bell((y - 2.015 - r * 0.13) / 0.015)
  const cheek = bell((r - 0.071) / 0.049) * bell((y - 1.949) / 0.031)
  const saddle = bell((r - 0.042 + (y - 1.927) * 0.54) / 0.005) * bell((y - 1.915) / 0.03)
  const crease = bell((r - 0.053) / 0.033) * bell((y - 1.964 + r * 0.065) / 0.005)
  const lip = bell(r / 0.046) * bell((y - 1.892) / 0.017)
  const chin = bell(r / 0.046) * bell((y - 1.839) / 0.02)
  const forehead = bell(r / 0.074) * bell((y - 2.055) / 0.021) * cos(373 * y + cos(74 * r) * 0.35)
  // The lower eyelid bulges above a shallow trough. Short creases gather
  // near the root of the nose, continuing down from the forehead.
  const senior = saturate((age - 0.54) * 1.76)
  const pouch = bell((r - 0.055) / 0.029) * bell((y - 1.97 - 0.034 * r) / 0.006)
  const frown = bell((r - 0.012 - 0.19 * (y - 2.027)) / 0.0035) * bell((y - 2.026) / 0.022)
  const jowl = bell((r - 0.064 + 0.19 * (y - 1.888)) / 0.006) * bell((y - 1.885) / 0.027)
  const hollow = bell((r - 0.087) / 0.028) * bell((y - 1.919) / 0.022)
  // Bridge, bulb and wings of the nose form a continuous contour.
  const ridge = bell(x / (0.0155 * nose)) * bell((y - 1.972) / 0.048)
  const tip = bell(x / 0.018) * bell((y - 1.943) / 0.012)
  const wings = bell((r - 0.02) / 0.011) * bell((y - 1.937) / 0.011)
  const nostril = bell((r - 0.014) / 0.008) * bell((y - 1.932) / 0.004)
  const maxilla = bell((r - 0.01) / 0.008) * bell((y - 1.915) / 0.014)
  const z =
    senior * (0.0047 * pouch - 0.003 * frown - 0.0038 * jowl - 0.008 * hollow) +
    0.008 * cheek -
    0.007 * orbit +
    0.0045 * brow * arch -
    (0.002 + 0.005 * age) * saddle -
    0.003 * crease * age -
    0.00135 * age * forehead +
    nose * (0.038 * ridge + 0.03 * tip + 0.017 * wings - 0.003 * nostril) +
    0.0035 * maxilla -
    0.0034 * lip -
    0.004 * bell((y - 1.865 - r * 0.2) / 0.008) * bell(r / 0.039) +
    0.012 * chin * jaw
  const light =
    0.97 -
    senior * (0.19 * frown + 0.19 * jowl + 0.105 * hollow - 0.073 * pouch + 0.078 * forehead) +
    0.08 * cheek -
    0.275 * orbit -
    age * (0.17 * crease + 0.045 * forehead) -
    0.13 * saddle -
    0.52 * nostril -
    0.29 * lip +
    0.067 * arch
  const blush = 0.12 * cheek + 0.135 * tip + 0.09 * wings + 0.21 * lip
  return [z, [light, light * (1 - blush), light * (1 - blush * 0.61)]]
}
// Small soft-tissue forms sit on the shared cranial profile. Evaluate
// these offsets for attachment points as well as skin, so a change of
// expression cannot lift the lip, lower lid or a beard root off the face.
function softTissue(p, x, y) {
  const shape = relief(p, x, y)
  if (y < 1.804 || y > 2.05) return shape
  const depth = shape[0]
  const r = p.playerFace ? pairedRadius(x) : abs(x)
  // Ease the small left/right asymmetry through the centre of the brow.
  const side = p.playerFace ? max(-1, min(1, x / 0.021)) : x < 0 ? -1 : 1
  const patch = (a, b, w, h) => bell((r - a) / w) * bell((y - b) / h)
  const offset = side * 0.00081
  // The medial tear trough falls towards the cheek. A narrower inner
  // ridge and a lower, broader fat pad catch different lighting angles.
  const orbit = 1.962 + 9.7 * (r - 0.058) ** 2 + offset
  const rim = patch(0.055, orbit + 0.006, 0.034, 0.008)
  const hollow = patch(0.047, orbit - 0.001, 0.029, 0.0048)
  const brow = patch(0.038, 2.008 + 0.095 * r, 0.034, 0.014)
  const arch = patch(0.078, 1.932 + 0.19 * r + 2 * offset, 0.039, 0.022)
  const cheek = patch(0.051, 1.918 + 0.25 * r + offset, 0.022, 0.024)
  const fold = patch(0.037 + 0.47 * (1.922 - y), 1.913 + offset, 0.0058, 0.022)
  const ala = patch(0.021 + 0.27 * (1.933 - y), 1.931, 0.009, 0.008)
  const groove = patch(0.029 - 0.18 * (y - 1.926), 1.932, 0.0041, 0.01)
  const dome = patch(0, 1.937, 0.014, 0.013)
  const notch = patch(0.011, 1.921, 0.0052, 0.0055)
  const column = patch(0.0071 + 0.23 * (1.916 - y), 1.911, 0.0038, 0.011)
  const chin = patch(0.014, 1.836 - 0.12 * r, 0.025, 0.016)
  const pocket = patch(0.043, 1.881 + offset, 0.007, 0.012)
  const bulk = p.dwarf ? 1.16 : p.darkElf ? 0.82 : 1
  shape[0] +=
    0.00108 * rim -
    0.00051 * hollow +
    0.00137 * brow +
    (0.00167 + offset) * arch +
    bulk *
      (0.00172 * cheek -
        0.00064 * fold +
        0.00235 * ala +
        0.00106 * dome -
        0.00101 * groove -
        0.00106 * notch +
        0.00082 * column +
        0.00165 * chin -
        0.00085 * pocket)
  // Compress sharp ridges most around the brow, alar wings and lip
  // corners. Leave the tear ducts and jaw seam anchored to their joints.
  const taper = 0.047 + 0.094 * brow + 0.103 * fold + 0.065 * ala - 0.036 * dome
  shape[0] *= 1 - taper
  const transmission =
    1 +
    0.102 * rim -
    0.085 * hollow +
    0.058 * cheek +
    0.062 * arch -
    0.047 * fold +
    0.053 * ala -
    0.067 * groove -
    0.19 * notch -
    0.061 * pocket
  // Let the brow join the forehead gradually at the edge of the
  // soft-tissue field. A hard cut leaves a transverse stripe under a rim light.
  const blend = p.playerFace ? saturate((2.05 - y) / 0.021) : 1
  if (blend < 1) shape[0] = depth + blend * (shape[0] - depth)
  for (let i = 0; i < 3; i++) {
    const tone = 0.887 * shape[1][i] * transmission + 0.113 * 0.89
    shape[1][i] = blend === 1 ? tone : shape[1][i] + blend * (tone - shape[1][i])
  }
  return shape
}

export function sculpt(...args) {
  return finishNow(stageSculpt(...args))
}

export function* stageSculpt(g, p, distant = false) {
  const start = g.vertexCount
  const { skin: base, hair, age, brow, jaw, nose } = p
  const skin = [base, p.mage === 'man' && !p.darkElf ? 0.038 : 0.03, p.mage ? -2.14 : -2]
  const strand = [hair, 0.03, -3]
  const surface = p.mage ? softTissue : cheeks
  const shape = p.mage ? skull : profile
  const profileWidth = (y) =>
    1 + (jaw - 1) * saturate((1.955 - y) * 8) + (p.mage ? 0.033 * bell((y - 1.839) / 0.031) : 0)
  const at = (x, y) => {
    const [rx, rz, z] = ring(y, shape)
    const q = x / (rx * profileWidth(y))
    const c = sqrt(max(0, 1 - q * q))
    return z + rz * c + surface(p, x, y)[0] * c * saturate(2 * c)
  }
  g.bone = 'head'
  yield* g.stageGrid(
    skin,
    distant ? 34 : p.mage ? 112 : 78,
    distant ? 38 : p.mage ? 124 : 89,
    (u, v) => {
      // Concentrate samples around the lips, eyes and nose.
      const beta = (u - 0.5) * tau
      const a = beta - 0.626 * sin(beta)
      const base = 1.781 + 0.391 * v
      const y = p.mage ? base + 0.009 * saturate((1.87 - base) / 0.086) ** 2 : base
      const [rx, rz, z] = ring(y, shape)
      const x = rx * sin(a) * profileWidth(y)
      const face = cos(a) > 0
      const [shift, shade] = face ? surface(p, x, y) : [0, 0.74]
      const weight = saturate((1.894 - y) / 0.034) * saturate((cos(a) + 0.11) * 1.5)
      return [
        x,
        y + (p.mage ? (p.mage === 'woman' ? 0.015 : 0.007) * bell((y - 1.79) / 0.035) * saturate(cos(a)) : 0),
        z + rz * cos(a) + shift * saturate(2 * cos(a)) * saturate(cos(a)),
        shade,
        ['head', 'jaw', weight],
      ]
    },
    true,
  )
  for (const s of [-1, 1]) {
    yield
    // Ears with a raised helix and an inset concha.
    g.oval(skin, s * 0.136, 1.965, 0.009, 0.021, 0.048, 0.024, 10, 7, -0.23 * s)
    g.oval(
      [p.darkElf ? 0x665c5b : 0x763a30, 0.03, -2],
      s * 0.143,
      1.965,
      0.029,
      0.012,
      0.024,
      0.004,
      8,
      5,
      -0.21 * s,
    )
    g.cord(
      skin,
      Array.from({ length: 15 }, (_, j) => {
        const a = -0.76 * PI + (j / 14) * 1.71 * PI
        return [
          s * (0.14 + 0.017 * sin(a) + 0.009 * cos(a)),
          1.965 + 0.039 * cos(a),
          0.024 + 0.003 * sin(a),
          0.006,
        ]
      }),
      0.006,
      5,
    )
    if (p.mage && !distant) {
      // Inner cartilage and the short crease above the lobe tuck into
      // the helix. The hollow stays dark even under the portrait rim.
      g.cord(
        skin,
        Array.from({ length: 15 }, (_, j) => {
          const t = j / 14
          return [
            s * (0.14 + 0.007 * sin(t * PI)),
            1.941 + 0.046 * t,
            0.031 + 0.002 * cos(t * PI),
            0.0006 + 0.0025 * sin(t * PI),
            0.71 + 0.19 * sin(PI * t),
          ]
        }),
        0.002,
        4,
      )
      g.oval([0x4a251b, 0.03, -2], s * 0.143, 1.959, 0.033, 0.0032, 0.0061, 0.0013, 6, 3)
      g.oval(skin, s * 0.141, 1.949, 0.035, 0.0051, 0.0086, 0.0039, 7, 5)
    }
    if (p.mage) {
      // The inlet follows the pitched surface under the alar wing. A
      // constant-depth oval can float in profile or vanish into the bulb.
      g.grid(skin, distant ? 6 : 12, 4, (u, v) => {
        const t = 2 * u - 1
        const x = s * (0.015 - 0.0075 * nose * t)
        const y = 1.9235 - 0.00188 * t + sin(PI * u) ** 0.6 * (v - 0.34) * 0.0046
        const rim = 1 - sin(PI * u) ** 0.42 * sin(PI * v) ** 0.25
        const shade = 0.108 + (0.543 - 0.267 * v) * rim
        return [x, y, at(x, y) + 0.00087, [shade, 0.64 * shade, 0.56 * shade]]
      })
    } else {
      g.oval(
        shadow,
        s * 0.015,
        1.932,
        at(s * 0.015, 1.932) + 0.003,
        0.00635 * nose,
        0.00232,
        0.003,
        8,
        4,
        -0.34 * s,
      )
    }

    paintEyes(g, s, p, skin, distant, at, surface)
    if (p.mage) paintBrow(g, s, p, at, distant)
    else {
      g.bone = 'brow'
      for (let row = 0; row < 3; row++) {
        g.cord(
          strand,
          Array.from({ length: 11 }, (_, j) => {
            const t = j / 10,
              x = s * (0.019 + t * 0.079 + row * 0.0017)
            const y =
              (p.mage === 'man' ? 2.001 : p.mage ? 2.004 : 2.008) +
              sin(t * PI * 0.84) * ((p.mage ? 0.013 : 0.011) + 0.0016 * s) +
              (p.mage ? 0.0012 : 0.0023) * row -
              0.007 * t * t * t +
              0.0014 * sin(12 * t + row)
            return [
              x,
              y,
              at(x, y) + 0.0018,
              0.00028 + 0.0024 * brow * (1 - t * t) * (0.13 + 0.87 * sin(t * PI) ** 0.48),
              0.47 + 0.14 * row,
            ]
          }),
          0.004,
          5,
        )
      }
    }
    g.bone = 'head'
    if (p.mage) {
      // Skin folds meet the outer canthus and soften towards the temple.
      for (let i = 0; i < (p.mage === 'man' ? 2 : 0); i++) {
        g.cord(
          skin,
          Array.from({ length: 10 }, (_, j) => {
            const t = j / 9
            const x = s * (0.083 + 0.013 * t)
            const y = 1.986 - 0.004 * i + (0.013 - 0.012 * i) * t
            return [x, y, at(x, y) - 0.00012, 0.00007 + 0.00026 * sin(t * PI), 0.47 + 0.41 * t]
          }),
          0.00054,
          4,
        )
      }
    }
    if (p.elder) {
      // Sparse age spots cluster over the cheekbone and vary by face.
      for (let j = 0; j < 20; j++) {
        const a = sin(54.9 * j + 23 * age + s),
          b = cos(158.57 * j + s + age * 38)
        const x = s * (0.084 + 0.028 * a),
          y = 1.949 + 0.019 * b - 0.012 * a
        const r = 0.00063 + 0.00155 * (0.5 + 0.5 * cos(j * 2.9))
        g.oval([0x78462e, 0.03, -2], x, y, at(x, y) + 0.0001, r, r * 0.79, 0.00074, 4, 2)
      }
    }
    if (!p.mage && age > 0.42) {
      for (let i = 0; i < 3; i++) {
        g.cord(
          skin,
          Array.from({ length: 7 }, (_, j) => {
            const u = j / 6,
              x = s * (0.083 + u * 0.026)
            const y = 1.986 + u * 0.008 - (i + 1) * (0.012 * u + 0.0015)
            return [x, y, at(x, y), 0.0004 + 0.0006 * sin(PI * u), 0.6]
          }),
          0.0012,
          3,
        )
      }
    }
  }
  yield
  // A small band of enamel stays tucked just inside the upper lip.
  const mouthY = p.mage ? 1.8843 : 1.892
  g.grid([0xc3ac86, 0.04, -4], 16, 2, (u, v) => {
    const x = 2 * u - 1
    return [
      x * 0.034,
      mouthY - 0.0032 * (1 - x * x) * v,
      0.1621 - 0.013 * x * x,
      0.58 - 0.042 * cos(u * PI * 12),
    ]
  })
  // The lips part over a dark oral cavity. Weight both corners to the
  // cheeks so speech opens at the centre, without stretching the corners.
  const lipLine = (t) =>
    mouthY +
    (p.mage ? 0.00088 : 0.00084) * t -
    0.00062 * bell(t / 0.213) +
    0.00092 * bell((abs(t) - 0.27) / 0.21) +
    (p.mage ? (p.brine ? -0.0045 : p.mage === 'woman' ? 0.00246 : 0.00038) : -0.0015) * t * t
  g.grid(shadow, 22, 4, (u, v) => {
    const t = 2 * u - 1,
      w = 1 - t * t
    return [
      t * 0.042,
      lipLine(t) + 0.0015 - 0.004 * w * v,
      (p.mage ? at(0.042 * t, lipLine(t)) + 0.0054 * w : 0.1625 - 0.012 * t * t) + 0.0014 * v * w,
      0.58,
      ['head', 'jaw', v * w],
    ]
  })
  for (const upper of [true, false]) {
    const lip = p.darkElf
      ? [upper ? 0x745a5f : 0x956f6d, 0.035, -7]
      : p.brine
      ? [upper ? 0x372736 : 0x6a4950, 0.032, -7]
      : upper
      ? [p.mage === 'man' ? 0x83574c : 0x96534a, 0.033, -7]
      : [p.mage === 'man' ? 0x9d6657 : 0xb27065, 0.033, -7]
    g.grid(lip, p.mage ? 40 : 32, p.mage ? 8 : 6, (u, v) => {
      const t = u * 2 - 1,
        w = 1 - t * t
      const x = (p.mage ? (p.dwarf ? 0.0473 : 0.0441) : 0.046) * t
      const seam = lipLine(t)
      const fullness = p.darkElf
        ? upper
          ? 0.00945 + 0.00244 * bell((abs(t) - 0.27) / 0.219)
          : 0.0128
        : upper
        ? (p.mage ? 0.0082 : 0.0075) + 0.00238 * bell((abs(t) - 0.264) / 0.197)
        : p.mage
        ? 0.01225
        : 0.01
      // A fuller central pad blends into the lower lip. The lateral
      // corner recedes into the cheek instead of ending in a straight line.
      const pad = p.mage ? (upper ? 0.035 * t : 0.103 * bell((t + 0.051) / 0.47) - 0.09 * t * t) : 0
      const y =
        seam +
        (upper ? 1 : -1) *
          w *
          (0.00029 + fullness * v * (p.mage === 'woman' ? 1.038 : p.mage ? 0.91 : 1) * (1 + pad))
      const z =
        (p.mage ? at(x, seam) + 0.0081 * w : 0.1676 - 0.021 * t * t) +
        0.00011 * cos(66 * t + 0.64 * sin(42 * t) + 0.32 * v)
      // Two upper lobes meet at the philtrum. The lower lip rounds over
      // the teeth and rolls into the shadow above the chin.
      const relief = p.mage
        ? (upper ? 0.00348 + 0.00094 * bell((abs(t) - 0.23) / 0.218) : 0.00572) * (1 - 0.209 * v)
        : 0.0029
      const shade = p.mage
        ? 0.294 + 0.368 * sin(v * PI * 0.93) + 0.207 * w + 0.312 * v
        : 0.49 + 0.53 * sin(v * PI * 0.75)
      const jaw = upper ? 0 : w * (1 - 0.41 * v)
      return [
        x,
        y,
        z + (at(x, y) - z) * v + w * relief * sin(PI * v) - 0.0003 * v ** 3,
        shade + 0.033 * cos(73 * t + 0.32 * v),
        ['head', 'jaw', jaw],
      ]
    })
  }
  g.bone = 'head'
  if (p.darkElf) elvenFeatures(g, p, at, distant)
  if (p.mage && !p.brine) skinCoordinates(g, start, p.mage === 'woman', p.darkElf, p.dwarf)
  return at
}
