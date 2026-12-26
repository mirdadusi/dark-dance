// Sagittal section, transverse half width and skull centre in the rig's
// rest coordinates. The mandibular angle lies behind the chin. The cheek
// projects laterally below the temporal fossa, beside the eye socket.
export const skull = [
  [1.781, 0.009, 0.015, 0.087],
  [1.789, 0.036, 0.05, 0.077],
  [1.805, 0.057, 0.077, 0.061],
  [1.831, 0.083, 0.103, 0.046],
  [1.854, 0.101, 0.115, 0.037],
  [1.882, 0.114, 0.126, 0.032],
  [1.915, 0.125, 0.132, 0.026],
  [1.942, 0.131, 0.139, 0.021],
  [1.958, 0.133, 0.143, 0.018],
  [1.98, 0.134, 0.146, 0.016],
  [2.002, 0.132, 0.148, 0.014],
  [2.019, 0.13, 0.149, 0.014],
  [2.042, 0.132, 0.151, 0.012],
  [2.061, 0.135, 0.151, 0.01],
  [2.095, 0.128, 0.145, 0.003],
  [2.126, 0.108, 0.122, -0.009],
  [2.15, 0.079, 0.095, -0.007],
  [2.166, 0.041, 0.046, -0.007],
  [2.172, 0.003, 0.003, 0],
]
const { abs, exp, min, max, sin } = Math
const bell = (x) => exp(-x * x)
const clamp = (x) => max(0, min(1, x))

// Meet paired features across the bridge with a continuous tangent.
// This cubic has zero slope at the midline, and rejoins abs(x) at 9 mm
// with unit slope. Central forms still use the real distance to the axis.
export function pairedRadius(x) {
  const d = abs(x)
  if (d >= 0.009) return d
  const t = d / 0.009
  return d * t * (2 - t)
}

// The same displacement field is evaluated at vertices and at the roots
// of lashes, beard and lips. Use local coordinates for paired features.
export function relief({ mage, jaw, brow, age, nose, darkElf, playerFace }, x, y) {
  const r = playerFace ? pairedRadius(x) : abs(x)
  const woman = mage === 'woman'
  const patch = (a, b, w, h) => bell((a === 0 ? x : r - a) / w) * bell((y - b) / h)
  const temple = patch(0.114, 2.008, 0.026, 0.043)
  const arc = patch(0.049, 2.011 + 0.089 * r, 0.047, 0.018)
  const socket = patch(0.051, 1.987, 0.046, 0.026)
  const hollow = patch(0.092, 1.881 + 0.23 * r, 0.036, 0.032)
  const cheek = patch(0.072, 1.938 + 0.108 * r, 0.045, 0.038)
  const lid = patch(0.056, 1.967 + 0.034 * r, 0.03, 0.008)
  // The medial orbital furrow sweeps down from the nose, curving
  // back over the raised cheek. Narrow lines soften past the temple.
  const orbitY = 1.956 + 10.1 * (r - 0.055) ** 2 + 0.003 * x
  const trough = patch(0.054, orbitY, 0.031, 0.0056)
  const lidFold = patch(0.053, 1.969 + 8.3 * (r - 0.046) ** 2, 0.024, 0.0025)
  const bag = patch(0.051, orbitY + 0.0044, 0.031, 0.004)
  const canthus = patch(0.086, 1.981 - 0.27 * (r - 0.075), 0.015, 0.0028)
  const suture = patch(0.1, 1.969 - 0.42 * (r - 0.091), 0.014, 0.0024)
  const glabella = patch(0, 2.015, 0.025, 0.025)
  const frown = patch(0.011 + 0.18 * (y - 2.021), 2.021, 0.0047, 0.017)
  const fold = patch(0.037 - 0.446 * (y - 1.919), 1.904, 0.0063, 0.023)
  const smile = patch(0.045, 1.888, 0.0095, 0.013)
  const chin = patch(0, 1.821, 0.048, 0.027)
  const cleft = patch(0, 1.825, 0.008, 0.012)
  const crease = patch(0, 1.857 + 0.073 * r, 0.038, 0.011)
  const mouth = patch(0, 1.887, 0.047, 0.012)
  const philtrum = patch(0.0075 + 0.29 * (1.913 - y), 1.911, 0.0057, 0.012)
  const arch = patch(0, 1.899, 0.046, 0.027)
  // Taper the bridge into the nasal root. The alar lobules flank a
  // projecting tip and columella. A soft plane links the nose to the lip.
  const rootBlend = playerFace ? clamp((y - 1.95) / 0.064) : 0
  const spread = rootBlend * rootBlend * (3 - 2 * rootBlend)
  const bridge = patch(0, 1.968, 0.0146 * nose + 0.0026 + 0.005 * spread, 0.048) * (1 - 0.27 * spread)
  // A rounded dome flattens at the two tip cartilages. A broad Gaussian
  // would also push the wings forward and lengthen the profile.
  const tip = exp(-((abs(x) / 0.0164) ** 2.45 + (abs(y - 1.938) / 0.017) ** 2.45))
  const septum = patch(0, 1.924, 0.0086, 0.007)
  const wings = patch(0.021, 1.93, 0.0105, 0.0115)
  const nares = patch(0.015, 1.924 + 0.19 * (r - 0.015), 0.007, 0.0048)
  const root = patch(0.018, 1.985, 0.012, 0.021)
  const planes =
    (0.012 + 0.014 * x) * cheek -
    0.004 * temple -
    0.0092 * socket -
    0.0046 * hollow +
    0.008 * arc * brow +
    0.004 * glabella -
    age * 0.0038 * frown +
    0.0032 * lid -
    0.00145 * trough * age +
    age * (0.00165 * bag - 0.001 * lidFold - 0.002 * canthus - 0.001 * suture)
  const muzzle =
    0.006 * arch -
    0.003 * mouth -
    (0.0012 + age * 0.0028) * fold -
    0.0034 * smile +
    0.0021 * philtrum -
    0.0037 * crease +
    0.0065 * chin * jaw -
    (woman ? 0.0006 : 0.0026) * cleft
  const nasal =
    (0.52 + nose * 0.44) * (0.028 * bridge + 0.028 * tip + 0.0093 * septum + 0.0132 * wings - 0.0077 * nares)
  const forehead = patch(0, 2.05, 0.094, 0.035)
  const lines =
    patch(0.018, 2.046 + 0.002 * sin(x * 69), 0.078, 0.0024) +
    patch(0, 2.06 - 0.003 * sin(x * 53), 0.08, 0.002)
  const scar = woman || darkElf ? 0 : patch(0.086 + 0.39 * (y - 1.948), 1.948, 0.002, 0.025)
  const depth = darkElf
    ? planes +
      0.0027 * cheek -
      0.00185 * arc +
      0.0013 * socket +
      muzzle +
      0.00088 * fold +
      0.00123 * smile +
      nasal +
      0.003 * bridge -
      0.002 * wings +
      0.0028 * arch
    : planes + muzzle + nasal - 0.00159 * lines * age - 0.001 * scar
  const value =
    0.95 +
    0.079 * cheek +
    0.043 * tip +
    0.042 * chin +
    0.082 * arc -
    0.365 * socket -
    0.132 * root -
    0.18 * age * frown -
    0.088 * fold -
    0.22 * smile -
    0.342 * mouth -
    0.12 * crease -
    0.25 * temple -
    0.194 * hollow -
    age * (0.213 * trough + 0.162 * lidFold + 0.29 * canthus + 0.17 * suture) +
    0.031 * bag -
    0.52 * nares -
    0.13 * lines * age -
    0.047 * forehead
  const jawHair = 1.87 + 0.096 * (r / 0.134) ** 2.4 + 0.004 * sin(137 * x)
  const beard =
    woman || darkElf
      ? 0
      : clamp((jawHair - y) * 21 + 0.63) * 0.82 + 0.6 * patch(0, 1.901 - 4 * r * r, 0.06, 0.012)
  const projected = darkElf
    ? value +
      0.071 * socket +
      0.063 * fold +
      0.129 * smile +
      0.072 * root +
      0.061 * cheek +
      0.29 * lines * age
    : value
  const shade = max(0.056, projected) * (1 - min(0.91, beard))
  const red = 0.052 * cheek + 0.04 * tip + 0.043 * wings + 0.201 * mouth + 0.075 * socket
  return [
    depth,
    [shade * (1 + 0.11 * scar), shade * (1 - red), shade * (1 - 0.65 * red + 0.164 * socket + 0.24 * beard)],
  ]
}
