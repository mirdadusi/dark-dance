// Sagittal section, transverse half width and skull centre in the rig's
// rest coordinates. The mandibular angle lies behind the chin. The cheek
// projects laterally below the temporal fossa, beside the eye socket.
export const skull = [
  [1.781, 0.009, 0.014, 0.093],
  [1.789, 0.038, 0.054, 0.081],
  [1.805, 0.064, 0.084, 0.065],
  [1.831, 0.092, 0.112, 0.042],
  [1.854, 0.11, 0.119, 0.034],
  [1.882, 0.119, 0.127, 0.031],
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

// The same displacement field is evaluated at vertices and at the roots
// of lashes, beard and lips. Use local coordinates for paired features.
export function relief({ mage, jaw, brow, age, nose }, x, y) {
  const r = abs(x)
  const woman = mage === 'woman'
  const patch = (a, b, w, h) => bell((r - a) / w) * bell((y - b) / h)
  const temple = patch(0.114, 2.008, 0.026, 0.043)
  const arc = patch(0.049, 2.013 + 0.09 * r, 0.05, 0.015)
  const socket = patch(0.051, 1.987, 0.046, 0.026)
  const hollow = patch(0.089, 1.896 + 0.2 * r, 0.03, 0.031)
  const cheek = patch(0.076, 1.944 + 0.061 * r, 0.044, 0.031)
  const lid = patch(0.056, 1.967 + 0.034 * r, 0.03, 0.008)
  const trough = patch(0.05, 1.966 - 0.152 * r, 0.038, 0.006)
  const glabella = patch(0, 2.015, 0.025, 0.025)
  const frown = patch(0.011 + 0.18 * (y - 2.021), 2.021, 0.003, 0.017)
  const fold = patch(0.036 - 0.49 * (y - 1.917), 1.904, 0.006, 0.027)
  const smile = patch(0.046, 1.889, 0.018, 0.024)
  const chin = patch(0, 1.821, 0.042, 0.027)
  const cleft = patch(0, 1.825, 0.008, 0.013)
  const crease = patch(0, 1.855 + 0.087 * r, 0.04, 0.008)
  const mouth = patch(0, 1.887, 0.047, 0.012)
  const philtrum = patch(0.009, 1.91, 0.005, 0.014)
  const arch = patch(0, 1.899, 0.046, 0.027)
  // Taper the bridge into the nasal root. The alar lobules flank a
  // projecting tip and columella. A soft plane links the nose to the lip.
  const bridge = patch(0, 1.967, 0.019 * nose, 0.046)
  const tip = patch(0, 1.938, 0.0175, 0.018)
  const septum = patch(0, 1.926, 0.008, 0.01)
  const wings = patch(0.021, 1.931, 0.01, 0.011)
  const nares = patch(0.0145, 1.924, 0.007, 0.004)
  const root = patch(0.02, 1.985, 0.009, 0.021)
  const planes =
    0.011 * cheek -
    0.004 * temple -
    0.008 * socket -
    0.0026 * hollow +
    0.008 * arc * brow +
    0.004 * glabella -
    age * 0.005 * frown +
    0.004 * lid -
    0.003 * trough * age
  const muzzle =
    0.006 * arch -
    0.003 * mouth -
    0.002 * fold -
    0.001 * smile +
    0.0017 * philtrum -
    0.0042 * crease +
    0.008 * chin * jaw -
    (woman ? 0.0006 : 0.0026) * cleft
  const nasal = nose * (0.032 * bridge + 0.031 * tip + 0.0046 * septum + 0.0165 * wings - 0.003 * nares)
  const forehead = patch(0, 2.05, 0.094, 0.035)
  const lines =
    patch(0.018, 2.046 + 0.002 * sin(x * 69), 0.078, 0.0024) +
    patch(0, 2.06 - 0.003 * sin(x * 53), 0.08, 0.002)
  const scar = woman ? 0 : patch(0.086 + 0.39 * (y - 1.948), 1.948, 0.002, 0.025)
  const depth = planes + muzzle + nasal - 0.0014 * lines * age - 0.001 * scar
  const value =
    0.95 +
    0.079 * cheek +
    0.043 * tip +
    0.042 * chin +
    0.082 * arc -
    0.617 * socket -
    0.12 * root -
    0.18 * age * frown -
    0.16 * fold -
    0.105 * smile -
    0.41 * mouth -
    0.17 * crease -
    0.25 * temple -
    0.12 * hollow -
    0.29 * age * trough -
    0.52 * nares -
    0.14 * lines * age -
    0.047 * forehead
  const jawHair = 1.87 + 0.096 * (r / 0.134) ** 2.4 + 0.004 * sin(137 * x)
  const beard = woman
    ? 0
    : clamp((jawHair - y) * 21 + 0.63) * 0.82 + 0.6 * patch(0, 1.901 - 4 * r * r, 0.06, 0.012)
  const shade = max(0.056, value) * (1 - min(0.91, beard))
  const red = 0.104 * cheek + 0.1 * tip + 0.082 * wings + 0.201 * mouth + 0.075 * socket
  return [
    depth,
    [shade * (1 + 0.11 * scar), shade * (1 - red), shade * (1 - 0.65 * red + 0.164 * socket + 0.24 * beard)],
  ]
}
