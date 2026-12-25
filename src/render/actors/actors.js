import { othrysMotion } from '../motion/othrys-motion.js'
import { mirethMotion } from '../motion/mireth-motion.js'
import { avaraMotion, pendantMotion } from '../motion/avara-motion.js'
import { abyssMotion } from '../motion/abyss-motion.js'
import { lunarMotion } from '../motion/lunar-motion.js'
import { hueColors, spellColors, castLight } from '../palette.js'
import { sunSuit, sunMantle, solarMotion } from './solar-regalia.js'
import { castingHand, castingJoints, castPhrase, rigHand } from './casting-hand.js'
import { duelMotion } from '../motion/duel-motion.js'
import { northernSuit, starMantle, cantorMotion } from './northern-regalia.js'
import { hadrun } from './hadrun.js'
import { mirrorHound } from './mirror-hound.js'
import * as T from 'three'
import { fieldArms, fieldCollar, weatherSuit } from './field-harness.js'
import { shipwreckGear, saltBlessing } from './shipwreck-gear.js'
import { brideSuit, brideVeil, bridalMotion } from './bride.js'
import { castingMotion, braceBow } from '../motion/choreography.js'
import { guard } from './guard.js'
import { foundryMotion } from '../motion/foundry-motion.js'
import { poseTransition } from '../motion/pose-transition.js'
import { archerPose, bow } from './hunter.js'
import { drownedFace, warband } from './warbands.js'
import { riftMantles, riftRegalia } from './rift-regalia.js'
import { rigPendants, abyssSuit, underCourt } from './under-court.js'
import { crownBand, fitCrown, neckWrap, marchingMage, warMantle, tailored, sabaton, villageStaff, forgeInlay } from './plating.js'
import { fittings } from './armorer.js'
import { vestures, heraldry } from './heraldry.js'
import { deepCourt, courts } from './deep-court.js'
import { celestialPlate, cuirass, hauberk } from './cuirass.js'
import { patternCache } from './pattern-cache.js'
import { OPEN, RING, LOFT, OVAL, DRAPE } from './patch-index.js'
import { finishNow } from '../slices.js'
import { MeshBuffer } from './mesh-buffer.js'
import { finishShader } from './surface-detail.js'
import { stageSculpt } from './features.js'
import { stageMageHead } from './mage-court.js'
import { face, skull, specter, helmDetail } from './portrait.js'
import { people, craftsman } from './people.js'
export { npcEyes } from './people.js'
import {
  drapery,
  shoulderGirdle,
  attackTrack,
  combatMotion,
  combatFootwork,
  footfall,
  locomotion,
  reaction,
  expression,
  followThrough,
  pinions,
  weightShift,
  schoolPose,
  footPlant,
} from '../motion/motion.js'

const { PI, sin, cos, abs, max, min } = Math
const tau = PI * 2
const clamp = (x) => Math.min(1, Math.max(x, 0))
const mix = (a, b, t) => a + (b - a) * t
const vec = (x, y, z) => new T.Vector3(x, y, z)
const patterns = patternCache(),
  materials = new Map()
const boneNames = ['hips', 'spine', 'head', 'mantle', 'hem', 'arrow', 'jaw', 'lids', 'pupils', 'brow']
for (const side of [-1, 1]) {
  for (const name of ['fin', 'tail', 'train', 'leg', 'knee', 'foot', 'arm', 'elbow', 'hand', 'digits'])
    boneNames.push(name + side)
}

const mageBones = boneNames.concat(castingJoints, 'diadem', 'comb')
const pendantBones = boneNames.concat('pendant-1', 'pendant1')
const hasPendants = (floor) => floor === 0 || floor === 3
const rigNames = (mage, abyss) => mage ? mageBones : hasPendants(abyss) ? pendantBones : boneNames
function skeleton(mage, archer, abyss) {
  const b = {}
  function joint(name, parent, x, y, z) {
    const bone = (b[name] = new T.Bone())
    bone.name = name
    bone.position.set(x, y, z)
    if (parent) {
      bone.position.sub(b[parent].userData.rest)
      b[parent].add(bone)
    }
    bone.userData.rest = vec(x, y, z)
  }
  joint('hips', null, 0, 1.04, 0)
  joint('spine', 'hips', 0, 1.22, 0)
  joint('head', 'spine', 0, 1.815, 0)
  joint('jaw', 'head', 0, 1.926, 0.032)
  joint('lids', 'head', 0, 1.986, 0.17)
  joint('pupils', 'lids', 0, 1.986, 0.172)
  joint('brow', 'head', 0, 2.025, 0.16)
  joint('mantle', 'spine', 0, 1.68, -0.18)
  joint('hem', 'mantle', 0, 0.95, -0.37)
  joint('arrow', 'spine', -0.346, 0.975, -0.344)
  // Mages use their two spare wing joints for a swinging braid.
  if (mage) {
    // The small civilian band and a metal war crown occupy one socket.
    // Hide the former inside the skull without changing shared geometry.
    joint('diadem', 'head', 0, 2.034, 0)
    joint('comb', 'head', 0, 2.094, -0.012)
    joint('fin1', 'head', 0.01, 1.95, -0.223)
    joint('fin-1', 'fin1', 0.022, 1.535, -0.403)
  }
  for (const s of [-1, 1]) {
    if (!mage && !archer) joint('fin' + s, 'spine', s * 0.186, 1.563, -0.106)
    joint('tail' + s, 'hem', s * 0.263, 0.746, -0.5)
    joint('train' + s, 'tail' + s, s * 0.38, 0.484, -0.569)
    joint('leg' + s, 'hips', s * 0.14, 1.04, 0)
    joint('knee' + s, 'leg' + s, s * 0.15, 0.59, 0.023)
    joint('foot' + s, 'knee' + s, s * 0.16, 0.135, 0)
    joint('arm' + s, 'spine', s * 0.308, 1.674, 0)
    joint('elbow' + s, 'arm' + s, s * 0.327, 1.3, 0)
    joint('hand' + s, 'elbow' + s, s * 0.346, 1.009, 0.078)
    joint('digits' + s, 'hand' + s, s * 0.346, 0.938, 0.089)
  }
  if (mage) rigHand(joint)
  if (hasPendants(abyss)) rigPendants(joint, abyss === 3)
  // The hunter reuses the two wing joints for the bending limbs of the bow.
  if (archer) for (const s of [-1, 1]) joint('fin' + s, 'hand-1', -0.346, 0.975 + 0.13 * s, 0.108)
  return b
}

// Material definitions use [sRGB color, metal fraction, light output].
const recess = [0x08070b],
  leather = [0x422c26, 0.035, -1],
  wrap = [0x78553b, 0.035, -1]
const steel = [0x677375, 0.52],
  bright = [0xc6d4d7, 0.5],
  gunmetal = [0x33373f, 0.48]
const brass = [0xb78446, 0.46],
  gold = [0xf8d686, 0.48],
  iron = [0x564744, 0.54]
const ivory = [0xc2aa8d, 0.1, -4],
  blood = [0x7d2226],
  cool = [0x45dcff, 0.1, 1.8]
const spark = [0xacffff, 0.1, 3],
  ember = [0xff4a12, 0.08, 2.4],
  fire = [0xffb341, 0.1, 3]
const fabrics = [
  [0x154160],
  [0x126065],
  [0x3e3377],
  [0x174c83],
  [0x0c5d53],
  [0x401820],
  [0x10556a],
  [0x711b32],
]
const tide = [0x51ffc2, 0.09, 1.9],
  cinder = [0xff612b, 0.08, 2.1],
  obsidian = [0x252731, 0.52]
const moon = [0x74e6ff, 0.1, 1.65],
  dawn = [0xffc247, 0.1, 1.85]
const jewels = [cool, cinder, moon, [0xb98dff, 0.12, 1.92], tide, cinder, moon, dawn]

// A parametric patch shares normals between its rows. Vertices can blend
// up to three bone transforms, keeping embroidery attached to the cape.
class Suit extends MeshBuffer {
  constructor(joints = boneNames, reduced = false) {
    super()
    this.reduced = reduced
    this.patches = []
    if (joints.length > 256) throw new RangeError('Actor rig exceeds the byte joint palette')
    this.boneNames = joints
    this.ids = Object.create(null)
    for (let i = 0; i < joints.length; i++) this.ids[joints[i]] = i
    this.bone = 'spine'
  }
  // Row bands retain global UVs and index offsets. Only the private
  // builder sees a strip whose final triangles reference the next band.
  *stageGrid(mat, cols, rows, point, loop = false, shape) {
    const pitch = loop ? cols : cols + 1
    this.reserve(pitch * (rows + 1))
    for (let first = 0; first <= rows; first += 6) {
      this.grid(mat, cols, rows, point, loop, first, Math.min(first + 5, rows), shape)
      yield
    }
  }
  grid(mat, cols, rows, point, loop = false, first = 0, last = rows, shape = loop ? RING : OPEN) {
    // A sliced face is one surface. Record it once, before the first band.
    if (!first) this.patches.push(cols, rows, shape)
    const pitch = loop ? cols : cols + 1
    this.reserve(pitch * (last - first + 1))
    const { xyz, paint, finish, joints, weights, indices, ids } = this
    const color = new T.Color(mat[0])
    // Pattern coordinates follow cloth, mail, fur and the rims of forged plates.
    const patterned =
      (mat[1] > 0.32 && !mat[2]) ||
      mat[2] === -12 ||
      mat[3] === 'mail' ||
      mat[3] === 'veil' ||
      mat[3] === 'heraldry' ||
      mat[2] === -3 ||
      mat[2] === -8 ||
      mat[3] === 'iris'
    for (let i = first; i <= last; i++)
      for (let j = 0; j < pitch; j++) {
        const [x, y, z, f = 1, skin = this.bone] = point(j / cols, i / rows, j, i)
        const vertex = this.vertexCount++
        const pos = vertex * 3, attr = vertex * 4
        xyz[pos] = x
        xyz[pos + 1] = y
        xyz[pos + 2] = z
        const rgb = Array.isArray(f)
        paint[pos] = color.r * (rgb ? f[0] : f)
        paint[pos + 1] = color.g * (rgb ? f[1] : f)
        paint[pos + 2] = color.b * (rgb ? f[2] : f)
        finish[attr] = mat[1] || 0
        finish[attr + 1] = mat[2] || 0
        finish[attr + 2] = patterned ? j / cols : -1
        finish[attr + 3] = patterned ? i / rows : -1
        if (typeof skin === 'string') {
          joints[attr] = joints[attr + 1] = ids[skin]
          joints[attr + 2] = 0
          weights[attr] = 1
          weights[attr + 1] = weights[attr + 2] = 0
        } else {
          const [a, b, t, c, u = 0] = skin
          joints[attr] = ids[a]
          joints[attr + 1] = ids[b]
          joints[attr + 2] = c ? ids[c] : 0
          weights[attr] = 1 - t - u
          weights[attr + 1] = t
          weights[attr + 2] = u
        }
        // The fourth influence is zero for all grids.
        if (i < rows && j < cols) {
          const d = j === pitch - 1 ? vertex - pitch + 1 : vertex + 1
          const k = this.indexCount
          indices[k] = vertex
          indices[k + 1] = indices[k + 4] = d
          indices[k + 2] = indices[k + 3] = vertex + pitch
          indices[k + 5] = d + pitch
          this.indexCount += 6
        }
      }
  }
  // Loft a sequence of elliptical rings in rest space.
  shell(mat, x, z, rings, n = 12, warp = null) {
    // Keep every authored height, joint and material boundary. Reduce
    // only radial samples of closed shapes on small in-world outfits.
    if (this.reduced && n > 6) n = Math.max(6, Math.ceil(n / 2))
    this.grid(
      mat,
      n,
      rings.length - 1,
      (u, v, j, i) => {
        const [y, rx, rz = rx, dx = 0, dz = 0, f = 1] = rings[i]
        const a = u * tau
        const p = [x + sin(a) * rx + dx, y, z + cos(a) * rz + dz, f]
        return warp ? warp(p, a, v, i) : p
      },
      true, 0, rings.length - 1, LOFT,
    )
  }
  oval(mat, x, y, z, rx, ry, rz, n = 10, m = 6, tilt = 0) {
    if (this.reduced) {
      if (n > 5) n = Math.max(5, Math.ceil(n / 2))
      if (m > 3) m = Math.max(3, Math.ceil(m / 2))
    }
    this.grid(
      mat,
      n,
      m,
      (u, v) => {
        const a = u * tau,
          b = PI * (v - 0.5)
        const X = sin(a) * cos(b) * rx,
          Y = sin(b) * ry
        return [
          x + X * cos(tilt) - Y * sin(tilt),
          y + Y * cos(tilt) + X * sin(tilt),
          z + cos(a) * cos(b) * rz,
          0.55 + 0.55 * v,
        ]
      },
      true, 0, m, OVAL,
    )
  }
  cord(mat, points, r = 0.012, n = 6) {
    if (this.reduced) n = Math.min(3, n)
    const path = points.map((p) => vec(...p))
    let pole = vec(0, 0, 1)
    if (abs(path[1].clone().sub(path[0]).normalize().z) > 0.87) pole = vec(0, 1, 0)
    const basis = path.map((p, i) => {
      const dir = path[min(i + 1, path.length - 1)]
        .clone()
        .sub(path[max(i - 1, 0)])
        .normalize()
      const a = dir.clone().cross(pole).normalize()
      pole = a.clone().cross(dir)
      return [a, pole]
    })
    this.grid(
      mat,
      n,
      path.length - 1,
      (u, v, j, i) => {
        const [x, y, z, rad = r, f = 1, skin] = points[i],
          [a, b] = basis[i]
        const s = sin(tau * u) * rad,
          c = cos(tau * u) * rad
        return [x + s * a.x + c * b.x, y + s * a.y + c * b.y, z + s * a.z + c * b.z, f, skin]
      },
      true,
    )
  }
}

// The caravan shares the same skinning, PBR shader and texture cache.
export function riggedMesh(joints, build) {
  const g = new Suit(Object.keys(joints))
  build(g)
  const model = new T.SkinnedMesh(g.geometry(), surface(0, false))
  for (const b of Object.values(joints)) if (!b.parent) model.add(b)
  model.bind(new T.Skeleton(Object.values(joints)))
  model.castShadow = model.receiveShadow = true
  return model
}

// Seamless mottling, scratches and a fine crossed warp in the cloth.
// The shader samples bind-space coordinates, keeping the detail on the
// moving surface. Cloth, worn metal and gems render in one draw call.
function* weave() {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  let seed = 84651
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const noise = new Float32Array(n * n)
  for (let i = 0; i < noise.length; i++) {
    if (i && i % 8192 === 0) yield
    noise[i] = rnd()
  }
  const stripe = new Float64Array(2 * n)
  const warp = new Float64Array(n)
  for (let i = 0; i < stripe.length; i++) stripe[i] = cos(i * PI * 0.5)
  for (let i = 0; i < n; i++) warp[i] = sin((i * PI) / 4)
  yield
  function sample(x, y, s) {
    // Both the texture and all four noise periods are powers of two.
    const a = Math.floor(x / s),
      b = Math.floor(y / s),
      mask = n / s - 1,
      next = (a + 1) & mask,
      top = b * n,
      bottom = ((b + 1) & mask) * n,
      f = x / s - a
    return mix(mix(noise[top + a], noise[top + next], f),
      mix(noise[bottom + a], noise[bottom + next], f), y / s - b)
  }
  for (let y = 0; y < n; y++) {
    if (y && y % 8 === 0) yield
    const weft = cos((y * PI) / 4)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      data[i] =
        255 * (0.3 * sample(x, y, 32) + 0.23 * sample(x, y, 8) + 0.18 * sample(x, y, 4) + 0.29 * rnd())
      data[i + 1] = rnd() * 150 + 52 + 50 * stripe[x + y]
      data[i + 2] = 255 * (0.25 + 0.5 * sample(x, y, 16) + 0.25 * warp[x] * weft)
      data[i + 3] = 255
    }
  }
  yield
  // Pack short directional scratches into the unused alpha channel.
  for (let i = 0; i < 375; i++) {
    const x = rnd() * n,
      y = rnd() * n,
      length = 3 + rnd() ** 3 * 37
    const a = (i % 2 ? 0.51 : 2.26) + rnd() * 0.47
    for (let d = 0; d < length; d++) {
      const u = (n + Math.floor(x + d * cos(a))) % n,
        v = (n + Math.floor(y + d * sin(a))) % n
      data[4 * (u + n * v) + 3] = 255 - 211 * sin((PI * d) / length)
    }
  }
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

let fabricTexture, weaving
function* stageWeave() {
  // A portrait opened during world loading drains this same job.
  while (!fabricTexture) {
    const row = (weaving ??= weave()).next()
    if (!row.done) yield
    else {
      fabricTexture = row.value
      weaving = undefined
    }
  }
}

function surface(hit, remote, fade = 0, school = '', heroFill = false) {
  const level = Math.round(clamp(hit) * 6),
    key = (heroFill ? 'hero:' : '') + school + (level + (remote ? 7 : 0) + fade * 14)
  if (materials.has(key)) return materials.get(key)
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
  if (fade) {
    m.transparent = true
    m.side = T.FrontSide
    m.depthWrite = false
    m.opacity = (1 - 0.18 * fade) ** 1.62
  }
  // Keep the distant ally tint neutral on skin, hair and insignia.
  if (remote) m.color.setRGB(0.968, 0.984, 1.02)
  m.emissive.setRGB(level * 0.044, level * 0.013, level * 0.006)
  if (!fabricTexture) finishNow(stageWeave())
  m.onBeforeCompile = (shader) => {
    shader.uniforms.weave = { value: fabricTexture }
    shader.uniforms.crest = { value: heraldry(school) }
    const [robe, gem] = vestures[school]
    shader.uniforms.orderDye = { value: new T.Color(robe) }
    shader.uniforms.orderLight = { value: new T.Color(gem) }
    shader.uniforms.enlisted = { value: school ? 1 : 0 }
    finishShader(shader, heroFill)
  }
  materials.set(key, m)
  return m
}

// A citizen crossing the camera switches to a transparent, front-face
// variant of the skin shader. Compile it before the first crowded street.
// Only position, normal and skinning flags are needed for program selection.
export function fadedActorSample() {
  return new T.SkinnedMesh(new T.PlaneGeometry(), surface(0, false, 1))
}

function cloak(...args) {
  return finishNow(stageCloak(...args))
}

function* stageCloak(g, cloth, trim, mage, ghost, archer, boss, gem, tier, town = false, distant = false) {
  const ragged = !mage,
    short = archer || (!mage && !ghost && !boss)
  const span = short ? 0.97 : 1.56
  const width = ghost ? 0.46 : short ? 0.37 : 0.642
  function panel(t, v, d = 0) {
    const pleat = cos(t * PI * 8.6 + 0.93 * sin(v * 5.7) - 0.87 * t * v)
    const fold =
      cos(t * PI * 3.4 + 0.46 * sin(v * 4) + 0.22) * (0.036 + 0.043 * v) + pleat * (0.006 + 0.011 * v)
    const rip = ragged ? (sin(t * 39) + 1.2 * cos(t * 24) + 1) * 0.063 : 0.018 * cos(t * 8)
    const y = 1.75 - span * v - abs(t) * 0.04 + (rip + 0.19 * t * t + 0.024 * sin(7 * t)) * v ** 6
    const x = t * (0.265 + width * v * 0.62) + v * v * 0.034
    const z = -0.191 - 0.115 * sin(PI * v) - 0.405 * v + fold + 0.105 * t * t - d
    const split = clamp((v - 0.6) / 0.21)
    const right = split * (0.5 + 0.5 * t)
    let skin =
      v < 0.39
        ? ['spine', 'mantle', v / 0.39]
        : v < 0.6
          ? ['mantle', 'hem', (v - 0.39) / 0.21]
          : ['hem', 'tail1', right, 'tail-1', split - right]
    if (v > 0.81) {
      // Weighted left/right panels taper into independently sprung corners.
      const tip = clamp((v - 0.81) / 0.19) * Math.pow(abs(t), 1.26)
      const other = t < 0 ? right : 1 - right
      skin = t < 0 ? ['tail-1', 'tail1', other, 'train-1', tip] : ['tail1', 'tail-1', other, 'train1', tip]
    }
    return [
      x,
      y,
      z,
      0.94 - 0.057 * pleat - 0.23 * cos(t * PI * 3.4 + 0.46 * sin(v * 4) + 0.22) - 0.3 * v,
      skin,
    ]
  }
  const cols = distant ? 15 : g.reduced ? 26 : town ? 36 : mage ? 60 : 44
  const rows = distant ? 8 : g.reduced ? 10 : town ? 14 : mage ? 24 : 16
  yield* g.stageGrid(
    mage && !town ? [cloth[0], 0, 0, 'heraldry'] : cloth,
    cols, rows,
    (u, v) => panel(u * 2 - 1, v),
    false, mage && !town && !distant ? DRAPE : OPEN,
  )
  if (distant) return
  // A mobile cape is only a few dozen pixels wide. Use broad welts on
  // the cloth grid instead of subpixel studs and scallops that sparkle
  // as the hem moves. The woven seal and rank-specific piping stay.
  const woven = mage && !town && g.reduced
  if (woven) {
    for (const s of [-1, 1])
      g.grid(trim, 1, rows, (u, v) => panel(s * (0.945 + 0.055 * u), v, 0.009), false, 0, rows, DRAPE)
    g.grid(trim, cols, 1, (u, v) => panel(u * 2 - 1, 0.941 + 0.025 * v, 0.012), false, 0, 1, DRAPE)
  } else {
    for (const s of [-1, 1]) {
      g.grid(trim, 1, 16, (u, v) => panel(s * (0.966 + 0.034 * u), v, 0.005))
      if (mage) g.grid(brass, 1, 16, (u, v) => panel(s * (0.9 + 0.012 * u), v, 0.009))
    }
    if (mage || boss)
      for (const v of [0.92, 0.96]) g.grid(trim, 44, 1, (u, t) => panel(u * 2 - 1, v + t * 0.014, 0.005))
  }
  if (mage || boss) {
    // The silver split-star insignia follows the moving folds of the cape.
    function stripe(a, b, c, d, w = 0.013, mat = gold) {
      const path = Array.from({ length: 13 }, (_, i) => {
        const [x, y, z, f, skin] = panel(mix(a, c, i / 12), mix(b, d, i / 12), 0.016)
        return [x, y, z, w, f, skin]
      })
      g.cord(mat, path, w, 5)
    }
    const rune = gem
    // Linked chevrons, couched down to the wool either side of the
    // clasp. Sampling the cape rig itself keeps them sewn to the folds.
    if (mage && !woven) {
      for (const side of [-1, 1]) {
        const brocade = (u, v) => {
          const diamond = Math.abs(((v * 10) % 1) - 0.5)
          return panel(side * (0.738 + diamond * 0.23 + 0.033 * u), 0.155 + v * 0.74, 0.011)
        }
        g.grid(trim, 1, 40, brocade)
        for (let j = 0; j < 4; j++) {
          const [x, y, z, shade, skin] = panel(0.81 * side, 0.226 + 0.148 * j, 0.019)
          g.grid(
            brass,
            6,
            3,
            (u, v) => [
              x + 0.012 * sin(tau * u) * sin(v * PI),
              y + 0.022 * cos(v * PI),
              z + 0.012 * cos(tau * u) * sin(v * PI),
              shade,
              skin,
            ],
            true,
          )
        }
      }
      // Embroidered shoulders, tiny brass buttons and a deep scalloped
      // border are fitted to the moving folds rather than a flat decal.
      for (const s of [-1, 1]) {
        const curve = (u, v) => {
          const a = 0.024 + 0.85 * u
          return panel(s * a, 0.119 + 0.147 * (1 - u) ** 2 + 0.02 * sin(PI * u * 6) + 0.012 * v, 0.012)
        }
        g.grid(trim, 28, 1, curve)
        for (let i = 0; i < 6; i++) {
          const [x, y, z, f, weight] = curve((i + 0.5) / 6, 1)
          g.grid(
            i % 3 === 0 ? gem : gold,
            6,
            4,
            (u, v) => [
              x + 0.012 * sin(tau * u) * sin(v * PI),
              y - 0.014 + 0.019 * cos(v * PI),
              z + 0.013 * cos(tau * u) * sin(v * PI),
              f,
              weight,
            ],
            true,
          )
        }
      }
      g.grid(trim, 106, 1, (u, v) => panel(2 * u - 1, 0.882 + 0.016 * cos(tau * u * 14) + 0.006 * v, 0.01))
      for (let i = 0; i < 14; i++) {
        const u = (i + 0.5) / 14
        g.grid(trim, 2, 2, (a, b) =>
          panel(2 * u - 1 + 0.031 * (2 * a - 1) * sin(PI * b), 0.894 + 0.015 * (2 * b - 1), 0.01),
        )
      }
    }
    if (mage) {
      // The school seal occupies the middle. Embossed piping on the
      // margins retains the original armor's rare and legendary gems.
      for (const s of [-1, 1]) {
        if (tier >= 3) stripe(s * 0.87, 0.24, s * 0.87, 0.875, 0.006, rune)
        if (tier >= 6) {
          stripe(s * 0.694, 0.35, s * 0.668, 0.82, 0.007, rune)
          // The moon or sun of each city oath remains sewn beneath
          // the school seal. Each loop has its own cloth weighting.
          const lunar = tier === 6
          const emblem = Array.from({ length: 33 }, (_, i) => {
            const a = lunar ? (i / 32 - 0.5) * 4.91 : (tau * i) / 32
            const r = lunar ? 0.092 : i % 2 ? 0.052 : i % 4 ? 0.078 : 0.11
            const [x, y, z, shade, skin] = panel(s * (0.384 + r * cos(a)), 0.781 + r * 0.37 * sin(a), 0.019)
            return [x, y, z, lunar ? 0.002 + 0.011 * sin((PI * i) / 32) : 0.006, shade, skin]
          })
          g.cord(rune, emblem, 0.006, 5)
        }
      }
      return
    }
    for (const s of [-1, 1]) {
      stripe(0, 0.1, s * 0.44, 0.346, 0.012, trim)
      stripe(s * 0.44, 0.346, 0, 0.574, 0.012, trim)
      stripe(s * 0.64, 0.18, 0, 0.45, 0.009, trim)
      stripe(0, 0.278, s * 0.115, 0.346, 0.013, rune)
      stripe(s * 0.115, 0.346, 0, 0.423, 0.013, rune)
    }
    stripe(0, 0.405, 0, 0.728, 0.012, trim)
    stripe(0, 0.7, 0, 0.76, 0.01, rune)
  }
}

function hood(g, cloth, trim, gem, ghost, archer) {
  g.bone = 'head'
  // From a flared cowl up to a deep pointed brow.
  const profile = [
    [1.73, 0.26, 0.26, -0.026, 0.86],
    [1.78, 0.278, 0.26, -0.03, 0.86],
    [1.85, 0.222, 0.237, -0.006, 0.75],
    [1.975, 0.203, 0.229, 0.012, 0.7],
    [2.074, 0.197, 0.235, 0.02, 0.57],
    [2.128, 0.175, 0.237, 0.015, 0.32],
    [2.154, 0.154, 0.229, 0.01, 0],
    [2.202, 0.136, 0.178, -0.035, 0],
    [2.228, 0.091, 0.115, -0.064, 0],
    [2.225, 0.061, 0.082, -0.132, 0],
    [2.169, 0.043, 0.045, -0.182, 0],
    [ghost ? 2.104 : 2.156, 0.002, 0.003, ghost ? -0.33 : -0.208, 0],
  ]
  function p(u, i, d = 0) {
    const [y, rx, rz, z, gap] = profile[i],
      a = mix(gap, tau - gap, u)
    const f = 1 + 0.032 * cos(a * 8 + i * 0.56) + 0.016 * sin(a * 13)
    return [
      (rx * f + d) * sin(a),
      y +
        max(0, 1 - abs(i - 8) * 0.37) * 0.019 * cos(a) +
        0.014 * max(0, 1 - abs(i - 8) * 0.4) * sin(a) ** 2 -
        0.044 * max(cos(a), 0) ** 9 * max(0, 1 - abs(i - 6) * 0.32),
      z + (rz * f + d) * cos(a),
      0.8 + (f - 1) * 7,
    ]
  }
  g.grid(cloth, 36, profile.length - 1, (u, v, j, i) => p(u, i))
  for (const s of [0, 1]) {
    g.cord(
      trim,
      profile.slice(0, 7).map((_, i) => p(mix(0.032, 0.968, s), i, 0.004).slice(0, 3)),
      0.004,
    )
  }
  // The seam follows the actual crown profile so it never floats over
  // the cloth. Roll a second layer over the opening to give it thickness.
  const seam = profile.slice(1).map((_, i) => p(0.5, i + 1, 0.002).slice(0, 3))
  g.cord(trim, seam, 0.004)
  for (const s of [0, 1]) {
    const path = profile.slice(0, 7).map((_, i) => p(s, i, -0.009).slice(0, 3))
    g.cord(cloth, path, 0.018, 8)
    g.cord(
      trim,
      profile.slice(0, 7).map((_, i) => p(s, i, 0.009).slice(0, 3)),
      0.008,
    )
  }
  g.oval(recess, 0, 1.956, 0.021, 0.165, 0.194, 0.097, 14, 8)
  if (archer || ghost) {
    // Bridge the underside of the cowl, leaving the orbital cavity open.
    g.oval(recess, 0, 2.094, 0.017, 0.176, 0.077, 0.119, 18, 8)
    for (const edge of [0, 1]) {
      const along = (i, t, offset) => {
        const u = edge ? 1 - offset : offset
        const a = p(u, i, 0.006), b = p(u, i + 1, 0.006)
        return a.slice(0, 3).map((v, j) => mix(v, b[j], t))
      }
      for (let i = 1; i < 6; i++) {
        for (let j = 0; j < 5; j++) {
          const t = 0.2 * j
          g.cord(leather, [along(i, t, 0.014), along(i, t + 0.127, 0.029)], 0.003, 4)
        }
      }
    }
  }
  if (ghost) {
    // Broken antlers project from the cowl, paired with a smaller inner
    // tine and a drop of ember visible even under a dark sky.
    for (const s of [-1, 1]) {
      g.cord(iron, [
        [s * 0.12, 2.035, -0.03, 0.047],
        [s * 0.23, 2.141, -0.007, 0.056],
        [s * 0.279, 2.24, -0.019, 0.032],
        [s * 0.319, 2.312, -0.11, 0.02],
        [s * 0.384, 2.366, -0.216, 0.001],
      ])
      g.cord(iron, [
        [s * 0.255, 2.204, -0.02, 0.051],
        [s * 0.214, 2.302, 0.027, 0.02],
        [s * 0.187, 2.391, 0.018, 0.001],
      ])
      g.cord(iron, [
        [s * 0.206, 2.126, -0.001, 0.041],
        [s * 0.311, 2.149, 0.048, 0.025],
        [s * 0.37, 2.208, 0.072, 0.001],
      ])
      g.oval(gem, s * 0.23, 2.156, 0.04, 0.019, 0.027, 0.015, 6, 4)
    }
  }
  if (archer || ghost) {
    skull(g, ghost, gem)
    drownedFace(g, ghost)
  } else {
    face(g, [0x98603f, 0.035, -2], [0x2a1812, 0.035, -3], gem, true)
    // Layered silk face wrapping beneath the shadow of the hood.
    const wrap = [0x282731]
    g.oval(wrap, 0, 1.869, 0.083, 0.162, 0.085, 0.134, 14, 7)
    for (let i = 0; i < 4; i++) {
      const row = (u, v) => {
        const a = (u - 0.5) * 2.45
        return [
          0.159 * sin(a),
          1.795 + 0.036 * i + v * 0.042 + 0.026 * abs(sin(a)) + 0.019 * (i % 2 ? 1 : -1) * sin(a),
          0.068 + (0.141 + i * 0.005 + 0.024 * cos(a) ** 9 + 0.005 * sin(v * PI)) * cos(a),
          0.55 + v * 0.55,
        ]
      }
      g.grid(wrap, 20, 2, row)
      if (i === 3) g.grid(trim, 20, 1, (u, v) => row(u, 0.93 + v * 0.105))
    }
    for (const side of [-1, 1]) {
      g.cord(trim, [
        [0, 2.117, 0.263, 0.004],
        [0.065 * side, 2.155, 0.24, 0.013],
        [0.126 * side, 2.174, 0.17, 0.004],
      ])
    }
    g.oval(trim, 0, 2.13, 0.263, 0.028, 0.05, 0.01, 4, 2)
    g.oval(gem, 0, 2.13, 0.274, 0.012, 0.026, 0.008, 4, 2)
  }
}

function helmet(g, trim, gem, boss, hunt) {
  g.bone = 'head'
  g.oval(recess, 0, 1.98, 0.018, 0.175, 0.2, 0.17)
  g.shell(
    gunmetal,
    0,
    0,
    [
      [2.005, 0.209, 0.204],
      [2.143, 0.185, 0.177],
      [2.218, 0.111, 0.134],
      [2.251, 0.001, 0.001],
    ],
    14,
  )
  g.shell(
    steel,
    0,
    0,
    [
      [1.758, 0.153, 0.127],
      [1.832, 0.171, 0.19],
      [1.93, 0.19, 0.207],
    ],
    14,
    (p) => {
      p[1] -= max(0, p[2]) * 0.27
      p[2] += max(p[2], 0) ** 2
      return p
    },
  )
  for (const s of [-1, 1]) {
    g.cord(
      trim,
      [
        [0, 1.964, 0.221],
        [s * 0.14, 2.025, 0.16],
        [s * 0.205, 2.043, 0.017],
        [s * 0.152, 2.02, -0.122],
      ],
      0.017,
    )
    // A real slit cuts into the dark padding, with a tiny point of light inside.
    g.oval(recess, s * 0.071, 1.961, 0.184, 0.064, 0.02, 0.014, 8, 4, s * 0.24)
    g.oval([gem[0],0.04,0.68], s * 0.066, 1.962, 0.196, 0.034, 0.007, 0.007, 8, 4, s * 0.24)
    g.oval(gem, s * 0.061, 1.961, 0.203, 0.006, 0.01, 0.003, 5, 3)
    g.oval(iron, s * 0.175, 1.962, 0, 0.052, 0.161, 0.116)
    for (let i = 1; i <= 3; i++)
      g.cord(
        recess,
        [
          [s * i * 0.033, 1.844, 0.225 - i * i * 0.002],
          [s * i * 0.038, 1.731, 0.202 - i * i * 0.005],
        ],
        0.009,
        4,
      )
    if (hunt != null) continue
    if (boss) {
      g.cord(
        iron,
        [
          [s * 0.113, 2.08, 0.04, 0.098],
          [s * 0.237, 2.119, 0.018, 0.111],
          [s * 0.35, 2.24, -0.067, 0.083],
          [s * 0.392, 2.365, -0.128, 0.054],
          [s * 0.35, 2.515, -0.165, 0.034],
          [s * 0.275, 2.66, -0.16, 0.001],
        ],
        0.075,
        10,
      )
      g.cord(trim, [
        [s * 0.174, 2.1, 0.035, 0.114],
        [s * 0.23, 2.122, 0.023, 0.121],
        [s * 0.275, 2.163, -0.017, 0.104],
      ])
      g.cord(ember, [
        [s * 0.169, 2.107, 0.145, 0.022],
        [s * 0.28, 2.171, 0.07, 0.013],
        [s * 0.364, 2.255, 0.008, 0.001],
      ])
    } else {
      g.cord(iron, [
        [s * 0.165, 2.063, 0.01, 0.063],
        [s * 0.207, 2.22, -0.064, 0.047],
        [s * 0.173, 2.387, -0.132, 0.001],
      ])
    }
  }
  g.cord(
    trim,
    [
      [0, 1.858, 0.245, 0.023],
      [0, 2.012, 0.209, 0.034],
      [0, 2.156, 0.136, 0.047],
      [0, 2.28, 0, 0.027],
      [0, 2.179, -0.168, 0.021],
      [0, 2.039, -0.202, 0.013],
    ],
    0.02,
    6,
  )
  g.oval(gem, 0, 2.07, 0.2, 0.024, 0.054, 0.027, 4, 2)
}

function torso(...args) {
  return finishNow(stageTorso(...args))
}

function* stageTorso(g, cloth, trim, plate, gem, mage, ghost, armored, boss, tier, civilian = false) {
  g.bone = 'hips'
  g.oval(leather, 0, 1.058, 0, 0.244, 0.191, 0.154, 8, 5)
  // Vents at the front of the robe let the shins part while running.
  const length = ghost ? 1.058 : mage ? 0.95 : 0.624
  const drape = (u, v, d = 0) => {
    const a = mix(0.07 + v * 0.49, tau - 0.07 - v * 0.49, u)
    const fold = cos(a * 13 + v * 0.9)
    const r = 0.209 + v * (mage ? 0.219 : 0.142) + 0.031 * v * fold + d
    const x = r * sin(a)
    const y =
      1.219 -
      length * v +
      v ** 4 * (0.033 * fold + 0.065 * (1 - cos(a * 3)) + (ghost ? sin(a * 8) * 0.16 : 0))
    const z = (r * 0.754 + 0.068 * v) * cos(a) - 0.043 * v
    return [x, y, z, 0.72 + fold * 0.23, ['hips', 'leg' + (x < 0 ? -1 : 1), ghost ? 0 : v * 0.77]]
  }
  g.grid(cloth, 44, 10, (u, v) => drape(u, v))
  for (const u of [0, 0.987]) g.grid(trim, 1, 10, (t, v) => drape(u + t * 0.013, v, 0.005))
  if (mage) g.grid(trim, 44, 1, (u, t) => drape(u, 0.954 + t * 0.021, 0.003))
  g.bone = 'spine'
  g.shell(
    armored ? gunmetal : cloth,
    0,
    0,
    [
      [1.12, 0.201, 0.145],
      [1.261, 0.186, 0.139],
      [1.46, 0.246, 0.18],
      [1.609, 0.29, 0.198],
      [1.711, 0.277, 0.145],
      [1.82, 0.122, 0.114],
    ],
    16,
  )
  g.shell(
    leather,
    0,
    0,
    [
      [1.136, 0.225, 0.178],
      [1.259, 0.221, 0.162],
    ],
    18,
  )
  for (const y of [1.133, 1.253])
    g.shell(
      trim,
      0,
      0,
      [
        [y, 0.226, 0.179],
        [y + 0.011, 0.226, 0.179],
      ],
      18,
    )
  g.oval(trim, 0, 1.193, 0.17, 0.078, 0.073, 0.029, 8, 3)
  g.oval(gem, 0, 1.193, 0.202, 0.025, 0.041, 0.016, 4, 2)
  if (civilian) return
  if (mage) {
    yield* cuirass(g, tier, plate, trim)
    yield
  } else if (armored) {
    for (let i = 0; i < 3; i++) {
      const h = 1.289 + i * 0.111
      g.shell(
        plate,
        0,
        0,
        [
          [h, 0.227 + i * 0.019, 0.168 + i * 0.019],
          [h + 0.041, 0.239 + i * 0.019, 0.183 + i * 0.019],
          [h + 0.167, 0.235 + i * 0.02, 0.178 + i * 0.014],
        ],
        14,
        (p, a) => {
          p[1] -= 0.073 * max(0, cos(a)) ** 4
          return p
        },
      )
    }
  }
  for (const s of [-1, 1]) {
    g.oval(leather, s * 0.231, 1.13, 0.027, 0.072, 0.089, 0.092, 8, 5)
    g.oval(trim, s * 0.231, 1.15, 0.107, 0.016, 0.016, 0.014, 6, 4)
    g.cord(
      trim,
      [
        [s * 0.234, 1.693, 0.1],
        [s * 0.152, 1.599, 0.193],
        [0, 1.431, 0.223],
      ],
      0.017,
    )
    g.cord(
      trim,
      [
        [s * 0.204, 1.53, 0.129],
        [s * 0.116, 1.44, 0.197],
        [0, 1.343, 0.206],
      ],
      0.009,
    )
    if (boss || tier >= 2)
      g.cord(
        gem,
        [
          [s * 0.211, 1.663, 0.142],
          [s * 0.124, 1.591, 0.205],
          [0, 1.465, 0.228],
        ],
        0.012,
      )
  }
  g.shell(
    cloth,
    0,
    0,
    [
      [1.61, 0.269, mage ? 0.196 : 0.237],
      [1.67, mage ? 0.265 : 0.323, mage ? 0.17 : 0.199],
      [1.74, mage ? 0.22 : 0.277, mage ? 0.144 : 0.216],
      [1.815, mage ? 0.148 : 0.204, mage ? 0.114 : 0.189],
    ],
    18,
    (p, a, v) => {
      p[1] += cos(a * 2 + v) * 0.019 - 0.035 * cos(a)
      // Tuck the inner lining beneath the throat, clear of the lower jaw.
      if (mage) {
        p[1] -= 0.021 * v * Math.max(cos(a), 0)
        p[3] = 1 - 0.66 * v * v
      }
      return p
    },
  )
  if (mage) neckWrap(g, cloth, trim, gem, mage)
  else fieldCollar(g, cloth, armored, ghost)
}

// Two split, embroidered lappets sit over the robe. Each is bound to the
// moving thigh on its own side, leaving the knees free during a cast.
function vestments(g, cloth, trim, plate, gem, celestial) {
  g.bone = 'hips'
  for (const s of [-1, 1]) {
    const lappet = (u, v, d = 0) => {
      const t = u * 2 - 1
      const x = s * (0.135 + t * (0.064 + 0.025 * v) + 0.108 * v)
      const wave = cos(u * PI * 2.7 + v * 0.9)
      return [
        x,
        1.16 - v * 0.79 + 0.17 * t * t * v ** 7,
        0.15 + 0.155 * v - 0.036 * t + wave * 0.012 + d,
        0.94 + 0.24 * wave - 0.29 * v,
        ['hips', 'leg' + s, v * 0.85],
      ]
    }
    g.grid(cloth, 10, 14, (u, v) => lappet(u, v))
    for (const y of [0.015, 0.94]) g.grid(trim, 1, 14, (u, v) => lappet(y + u * 0.046, v, 0.006))
    for (const y of [0.905, 0.956]) g.grid(trim, 10, 1, (u, v) => lappet(u, y + v * 0.018, 0.006))
    for (let j = 0; j < 4; j++) {
      const a = (i) => lappet(0.5 + 0.32 * sin((i * PI) / 2), 0.73 + 0.11 * cos((i * PI) / 2), 0.009)
      const [x, y, z, , skin] = a(j)
      const [X, Y, Z, , other] = a(j + 1)
      g.cord(
        trim,
        [
          [x, y, z, 0.008, 1, skin],
          [X, Y, Z, 0.008, 1, other],
        ],
        0.008,
        4,
      )
    }
  }
  g.bone = 'spine'
  for (const s of [-1, 1]) {
    // Layered gorget with fluted shoulders and an articulated chain.
    for (let i = 0; i < 3; i++) {
      const curve = (u, v, d = 0) => [
        s * (0.064 + 0.218 * u + 0.012 * i),
        1.635 + 0.108 * u - 0.044 * i - 0.084 * v + 0.062 * u * u,
        0.221 - 0.069 * u * u + 0.013 * sin(u * PI * 4.5) + d + 0.014 * i,
        0.53 + 0.52 * v,
      ]
      g.grid(i === 0 ? cloth : plate, 15, 3, (u, v) => curve(u, v))
      g.grid(trim, 15, 1, (u, v) => curve(u, 0.85 + 0.15 * v, 0.006))
    }
    const length = 11
    // Leave the central recess free for the sunstone or crescent.
    for (let i = celestial ? 6 : 0; i < length; i++) {
      const u = i / length
      g.oval(
        i % 2 ? brass : trim,
        0.224 * s * u,
        1.493 + 0.105 * u * u,
        0.259 - 0.069 * u * u,
        0.012,
        0.013,
        0.012,
        5,
        3,
      )
    }
    g.oval(trim, 0.26 * s, 1.695, 0.149, 0.034, 0.049, 0.021, 7, 4)
    g.oval(gem, 0.26 * s, 1.695, 0.168, 0.013, 0.022, 0.011, 4, 2)
  }
  if (celestial) return
  g.oval(trim, 0, 1.492, 0.264, 0.04, 0.063, 0.016, 4, 2)
  g.oval(gem, 0, 1.497, 0.279, 0.019, 0.036, 0.01, 4, 2)
}

function limbs(g, s, cloth, trim, plate, gem, mage, ghost, armored, boss, tier, civilian = false) {
  const x = s * 0.149
  if (!ghost) {
    g.bone = 'leg' + s
    g.shell(
      cloth,
      x,
      0,
      [
        [0.532, 0.095, 0.096, 0, 0.02],
        [0.7, 0.109],
        [0.921, 0.134, 0.138],
        [1.095, 0.121],
      ],
      10,
    )
    g.oval(cloth, x, 0.59, 0.023, 0.099, 0.108, 0.103, 9, 5)
    for (const y of [0.68, 0.76])
      g.shell(
        leather,
        x,
        0,
        [
          [y, 0.114, 0.122],
          [y + 0.034, 0.119, 0.122],
        ],
        10,
      )
    g.bone = 'knee' + s
    g.shell(
      armored ? iron : leather,
      x,
      0,
      [
        [0.093, 0.079],
        [0.24, 0.088],
        [0.386, 0.114],
        [0.482, 0.107],
        [0.54, 0.092, 0.096, 0, 0.023],
        [0.63, 0.088, 0.09, 0, 0.021],
      ],
      10,
    )
    for (const y of [0.23, 0.446])
      g.shell(armored ? trim : wrap, x, 0, [
        [y, 0.105, 0.116],
        [y + 0.04, 0.111, 0.114],
      ])
    if (armored || mage) {
      g.oval(plate, x, 0.535, 0.081, 0.099, 0.123, 0.064, 8, 5)
      g.cord(
        trim,
        [
          [x, 0.187, 0.079, 0.011],
          [x, 0.339, 0.115, 0.019],
          [x, 0.457, 0.124, 0.016],
          [x, 0.515, 0.144, 0.011],
          [x, 0.623, 0.123, 0.001],
        ],
        0.017,
        5,
      )
      g.oval(trim, x, 0.536, 0.145, 0.034, 0.039, 0.013, 6, 3)
      g.oval(plate, x, 0.389, 0.072, 0.097, 0.117, 0.052, 8, 4)
    }
    g.bone = 'foot' + s
    sabaton(g, s, plate, trim, armored || (mage && tier > 1))
  }
  g.bone = 'arm' + s
  const arm = s * 0.318
  const radial = armored ? 1.19 : ghost ? 0.93 : 1
  g.shell(
    cloth,
    arm,
    0,
    [
      [1.273, 0.071],
      [1.386, 0.104],
      [1.413, 0.098],
      [1.537, 0.113],
      [1.671, 0.108],
    ],
    10,
  )
  if (civilian) {
    g.shell(
      plate,
      arm,
      0,
      [
        [1.383, 0.11],
        [1.466, 0.135],
        [1.584, 0.154],
        [1.658, 0.147],
        [1.716, 0.125],
        [1.748, 0.061],
        [1.754, 0],
      ],
      18,
      (p, a, v) => {
        const fold = cos(a * 9 + v * 1.6)
        p[0] += 0.009 * fold * sin(a)
        p[2] += 0.009 * fold * cos(a)
        p[3] = 0.75 + 0.19 * fold
        return p
      },
    )
    for (const y of [1.402, 1.429])
      g.shell(
        trim,
        arm,
        0,
        [
          [y, 0.126],
          [y + 0.011, 0.136],
        ],
        14,
      )
  } else {
    const n = armored ? 3 : 2
    for (let i = 0; i < n; i++) {
      const y = 1.451 + (armored ? 0 : 0.066) + i * 0.081
      const r = radial * (0.142 + i * 0.011)
      const wing = (p, a, v) => {
        p[1] += 0.032 * s * sin(a) + 0.012 * cos(a * 3)
        return p
      }
      g.shell(
        plate,
        arm,
        0,
        [
          [y, r, r * 1.14],
          [y + 0.049, r * 1.02, r * 1.12],
          [y + 0.132, r * 0.62, r * 0.76],
          [y + 0.142, 0],
        ],
        12,
        wing,
      )
      g.shell(
        trim,
        arm,
        0,
        [
          [y - 0.004, r * 1.02, r * 1.155],
          [y + 0.018, r * 1.036, r * 1.165],
        ],
        12,
        wing,
      )
    }
    g.oval(trim, s * 0.351, 1.696, 0.117, 0.058, 0.075, 0.038, 8, 4)
    g.oval(gem, s * 0.351, 1.696, 0.154, 0.025, 0.037, 0.017, 6, 3)
    // Cold-forged edge and peened fasteners over the shoulder plates.
    for (const z of [-1, 1]) {
      g.cord(
        trim,
        [
          [s * 0.252, 1.691, z * 0.106, 0.007],
          [s * 0.319, 1.743, z * 0.069, 0.013],
          [s * 0.401, 1.742, z * 0.068, 0.012],
          [s * (0.318 + 0.135 * radial), 1.661, z * 0.099, 0.004],
        ],
        0.008,
        5,
      )
      for (let i = 0; i < 3; i++) {
        const a = 0.43 + i * 0.42
        g.oval(
          trim,
          s * (0.317 + 0.152 * radial * sin(a)),
          1.639 + 0.04 * sin(a),
          z * 0.174 * radial * cos(a),
          0.013,
          0.014,
          0.013,
          6,
          3,
        )
      }
    }
    if (armored || tier >= 4 || ghost) {
      const length = boss ? 0.248 : ghost ? 0.163 : 0.084 + 0.029 * tier
      for (const z of [-0.082, 0.054]) {
        g.cord(
          plate,
          [
            [s * 0.399, 1.695, z, 0.072],
            [s * (0.426 + length * 0.41), 1.753 + length * 0.33, z - 0.015, 0.061],
            [s * (0.425 + length), 1.754 + length, z - 0.077, 0.001],
          ],
          0.02,
          7,
        )
      }
    }
  }
  g.bone = 'elbow' + s
  g.oval(armored ? iron : cloth, arm, 1.314, 0, 0.078, 0.108, 0.086, 8, 4)
  g.shell(
    plate,
    s * 0.335,
    0,
    [
      [1.009, 0.069, 0.062, 0, 0.073],
      [1.112, 0.082, 0.084, 0, 0.054],
      [1.23, 0.093, 0.105, 0, 0.023],
      [1.304, 0.087, 0.089],
    ],
    10,
  )
  for (const i of [0, 1, 2]) {
    const y = 1.042 + i * 0.105,
      r = 0.078 + 0.012 * i
    g.shell(
      trim,
      s * 0.336,
      0.068 - i * 0.024,
      [
        [y, r, r + 0.007],
        [y + 0.022, r, r + 0.008],
      ],
      10,
    )
  }
  g.bone = 'hand' + s
  const hand = s * 0.346
  g.oval(ghost ? iron : leather, hand, 0.978, 0.089, 0.062, 0.091, 0.069, 8, 5)
  g.oval(plate, hand + s * 0.049, 0.966, 0.083, 0.026, 0.057, 0.058, 8, 4)
  if (s < 0 && g.boneNames === mageBones) return castingHand(g, leather, plate, trim)
  if (ghost) g.oval(gem, hand + s * 0.07, 0.952, 0.082, 0.009, 0.031, 0.011, 5, 3)
  for (let i = 0; i < 4; i++) {
    const z = 0.137 - 0.028 * i
    const open = ghost || (mage && s < 0)
    const m = ghost ? ivory : leather
    if (open) {
      g.bone = 'digits' + s
      const tip = ghost ? 0.627 + i * 0.026 : 0.843 + i * 0.007
      const spread = (1.5 - i) * (ghost ? 0.049 : 0.012)
      const reach = ghost ? 0.057 : 0.012
      g.cord(
        m,
        [
          [hand, 0.938, z, 0.016],
          [hand + s * reach * 0.17, 0.905, z + spread * 0.41, 0.017],
          [hand + s * reach, (0.956 + tip) * 0.5, z + spread, ghost ? 0.024 : 0.014],
          [hand + s * reach * 0.32, mix(0.92, tip, 0.78), z + spread * 1.3, 0.015],
          [hand - s * (ghost ? 0.068 : 0.035), tip, z + spread * 1.21, ghost ? 0.001 : 0.01],
        ],
        0.019,
        5,
      )
      g.bone = 'hand' + s
    } else g.oval(iron, hand - s * 0.029, 0.939, z, 0.056, 0.039, 0.019, 6, 4)
  }
  g.oval(leather, hand - s * 0.034, 0.989, 0.138, 0.047, 0.034, 0.041, 7, 5)
}

// The archivist's crescent and smith's eight-point sun appear on both
// the weapon finials and breastplates. Positions are relative to the grip.
function amberSetting(g,x,y,z,r){
  // Separate octants keep a crisp facet normal. Repeat the crown cut
  // on the back of the staff, the side seen from the walking camera.
  const amber=[0xc06422,0.07,0.61]
  const bands=[
    [0,-0.304,0],[0.223,-0.304,0],[0.424,-0.123,0.167],[0.461,-0.042,0],
    [0.461,0.042,0],[0.424,0.123,0.167],[0.223,0.304,0],[0,0.304,0],
  ]
  for(let i=0;i<8;i++){
    const facet=(u,v,j,k)=>{
      const [radius,depth,twist]=bands[k]
      const a=(i+u-0.5)*PI/4+twist
      const inclusion=0.78+0.18*cos(i*3.6+k*2.7)+0.13*sin(3*k)
      return [x+r*radius*sin(a),y+r*radius*cos(a),z+r*depth,inclusion]
    }
    g.grid(amber,1,7,facet)
  }
  g.grid(brass,16,3,(u,v)=>{
    const a=tau*u
    const radius=r*(0.44+0.059*sin(PI*v))
    return [x+radius*sin(a),y+radius*cos(a),z+r*(v-0.5)*0.239,0.72+0.22*sin(v*PI)]
  },true)
}

function oathCrest(g, x, y, z, lunar, r, chest = false) {
  function arc(mat, path, n = 6) {
    g.cord(
      mat,
      path.map(([u, v, w, d]) => [x + u * r, y + v * r, z + w * r, d * r]),
      0.012,
      n,
    )
  }
  if (lunar) {
    // The asymmetric cutout is a tapered crystal, held within a silver rim.
    const curve = (inner) =>
      Array.from({ length: 26 }, (_, i) => {
        const t = i / 25,
          a = (t - 0.5) * 4.65
        const d = sin(PI * t)
        return [
          0.19 - cos(a) * (inner ? 0.75 : 0.75 + 0.155 * d),
          sin(a) * 0.89,
          inner ? 0.035 : -0.035,
          (inner ? 0.24 : 0.095) * d + 0.008,
        ]
      })
    arc(bright, curve(false))
    arc([0x83c6ce, 0.13, 0.61], curve(true), 8)
    g.oval(spark, x - r * 0.54, y, z + r * 0.203, r * 0.106, r * 0.225, r * 0.076, 5, 2)
  } else {
    const ring = Array.from({ length: 33 }, (_, i) => [
      0.663 * sin((tau * i) / 32),
      0.663 * cos((tau * i) / 32),
      0,
      0.095,
    ])
    arc(brass, ring)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      const ray = (u, w, d) => [u * sin(a), u * cos(a), w, d]
      // A shorter upper ray clears the clasp on the forged collar.
      const extent = chest && j === 0 ? 0.91 : j % 2 ? 0.98 : 1.24
      arc(gold, [ray(0.39, 0.09, 0.064), ray(0.64, 0.073, 0.156), ray(extent, 0.03, 0.003)], 4)
      arc([0xfac168,0.16,0.67], [ray(0.41, 0.16, 0.025), ray(0.66, 0.218, 0.04), ray(0.91, 0.115, 0.001)], 4)
    }
    amberSetting(g,x,y,z,r)
  }
}

function oathStaff(g, x, z, tier) {
  const lunar = tier === 6
  oathCrest(g, x, 2.092, z, lunar, lunar ? 0.364 : 0.327)
  // Silver branches curl around the moon, two gilt tines cradle the sun.
  for (const s of [-1, 1]) {
    const points = lunar
      ? [
          [0, 1.851, 0.06],
          [0.206, 1.93, 0.032],
          [0.331, 2.09, 0.026],
          [0.358, 2.265, 0.012],
          [0.296, 2.418, 0.001],
        ]
      : [
          [0, 1.785, 0.06],
          [0.173, 1.898, 0.039],
          [0.276, 2.019, 0.001],
        ]
    g.cord(
      lunar ? bright : brass,
      points.map(([u, y, d]) => [x + s * u, y, z - 0.04, d]),
    )
    if (lunar) {
      for (let j = 1; j < 4; j++) {
        const [u, y] = points[j]
        g.oval(bright, x + s * (u + 0.036), y + 0.031, z - 0.037, 0.022, 0.073, 0.026, 5, 2, -s * 0.66)
      }
    }
    g.cord(
      jewels[tier],
      Array.from({ length: 22 }, (_, j) => {
        const t = j / 21
        const d = s * (0.044 + 0.04 * t)
        return [x + d * cos(t * 7), 1.272 + 0.56 * t, z + d * sin(t * 7), 0.003 + t * 0.01]
      }),
      0.01,
      4,
    )
  }
}

function regalia(g, tier, plate, trim, gem) {
  if (tier >= 6) {
    g.bone = 'spine'
    const lunar = tier === 6
    celestialPlate(g, lunar, plate, trim)
    oathCrest(g, 0, 1.467, 0.282, lunar, lunar ? 0.116 : 0.139, true)
    g.bone = 'head'
    for (const s of [-1, 1]) {
      g.cord(trim, [
        [s * 0.019, 2.112, 0.183, 0.012],
        [s * 0.124, 2.15, 0.117, 0.018],
        [s * 0.167, 2.241, 0.029, 0.017],
        [s * 0.172, 2.307, -0.05, 0.001],
      ])
      g.oval(gem, s * 0.124, 2.15, 0.132, 0.009, 0.02, 0.009, 6, 3)
    }
  }
  g.bone = 'head'
  g.cord(
    trim,
    Array.from({ length: 25 }, (_, i) => {
      const a = (PI * i) / 12
      return [...crownBand(a, 0.05).slice(0, 3), 0.009]
    }),
  )
  g.oval(trim, 0, 2.112, 0.184, 0.036, 0.072, 0.019, 8, 3)
  g.oval(gunmetal, 0, 2.111, 0.193, 0.025, 0.055, 0.014, 8, 3)
  g.oval(gem, 0, 2.111, 0.203, 0.018, 0.046, 0.012, 6, 3)
  for (const s of [-1, 1]) {
    g.bone = 'head'
    if (tier === 5) {
      // Swept horns flare above the broken iron circlet.
      g.cord(
        plate,
        [
          [s * 0.127, 2.06, 0, 0.088],
          [s * 0.227, 2.14, -0.024, 0.084],
          [s * 0.314, 2.247, -0.121, 0.064],
          [s * 0.348, 2.347, -0.135, 0.035],
          [s * 0.326, 2.445, -0.079, 0.001],
        ],
        0.062,
        9,
      )
      g.cord(gem, [
        [s * 0.163, 2.09, 0.081, 0.013],
        [s * 0.267, 2.183, 0.017, 0.017],
        [s * 0.33, 2.286, -0.053, 0.009],
        [s * 0.339, 2.407, -0.087, 0.002],
      ])
      g.cord(trim, [
        [s * 0.177, 2.11, -0.012, 0.09],
        [s * 0.194, 2.126, -0.015, 0.09],
      ])
    } else if (tier === 4) {
      for (let k = 0; k < 3; k++) {
        const x = s * (0.072 + k * 0.044)
        g.cord(
          plate,
          [
            [x, 2.091, 0.16 - 0.054 * k, 0.028],
            [x * 1.11, 2.157, 0.146 - 0.051 * k, 0.037],
            [x * 1.21, 2.28 + 0.058 * k, 0.14 - 0.078 * k, 0.001],
          ],
          0.038,
          5,
        )
        g.oval(gem, x * 1.11, 2.172, 0.174 - 0.051 * k, 0.013, 0.043, 0.012, 4, 2)
      }
    }
    g.bone = 'arm' + s
    g.cord(gem, [
      [s * 0.342, 1.69, 0.176, 0.02],
      [s * 0.44, 1.752, 0.105, 0.017],
      [s * 0.514, 1.837, 0.094, 0.015],
      [s * 0.613, 1.935, 0.029, 0.001],
    ])
    for (let i = 0; i < 3; i++) {
      const y = 1.469 + i * 0.069
      g.cord(
        plate,
        [
          [s * 0.35, y, 0.111, 0.051],
          [s * 0.472, y + 0.022, 0.053, 0.064],
          [s * (0.576 + 0.024 * i), y + 0.041, -0.06, 0.003],
        ],
        0.045,
        6,
      )
      g.cord(gem, [
        [s * 0.393, y - 0.018, 0.135, 0.007],
        [s * 0.488, y + 0.02, 0.11, 0.013],
        [s * (0.56 + 0.024 * i), y + 0.04, -0.026, 0.001],
      ])
    }
    g.bone = 'elbow' + s
    g.cord(gem, [
      [s * 0.336, 1.033, 0.143, 0.009],
      [s * 0.336, 1.16, 0.145, 0.013],
      [s * 0.336, 1.31, 0.108, 0.001],
    ])
  }
}

function relic(g, x, z, tier) {
  const deep = tier === 4,
    gem = deep ? tide : cinder
  for (const s of [-1, 1]) {
    // Drowned silver tines, or the scorched prongs of a coal basket.
    const fork = deep
      ? [
          [0.04, 1.757, 0.048],
          [0.213, 1.957, 0.056],
          [0.24, 2.143, 0.038],
          [0.211, 2.274, 0.053],
          [0.267, 2.514, 0.001],
        ]
      : [
          [0.04, 1.783, 0.042],
          [0.132, 1.947, 0.067],
          [0.183, 2.106, 0.037],
          [0.293, 2.207, 0.057],
          [0.331, 2.366, 0.001],
        ]
    g.cord(
      deep ? bright : obsidian,
      fork.map(([dx, y, r]) => [x + s * dx, y, z, r]),
      0.04,
      7,
    )
    g.cord(
      gem,
      fork.map(([dx, y, r]) => [x + s * (dx - r * 0.73), y, z + r * 0.61, r * 0.29]),
      0.014,
      5,
    )
    g.oval(gem, x + s * fork[3][0], fork[3][1], z + 0.04, 0.031, 0.067, 0.028, 4, 2)
    if (deep) {
      g.cord(bright, [
        [x + s * 0.21, 2.04, z, 0.028],
        [x + s * 0.334, 2.126, z, 0.043],
        [x + s * 0.368, 2.255, z, 0.001],
      ])
      g.oval(tide, x + s * 0.334, 2.126, z + 0.04, 0.016, 0.034, 0.014, 4, 2)
    }
    const spiral = Array.from({ length: 18 }, (_, j) => {
      const a = j * 0.28,
        v = j / 17,
        r = 0.062 + 0.066 * v
      return [x + s * r * cos(a), 1.351 + 0.52 * v, z + s * r * sin(a), 0.002 + 0.011 * v]
    })
    g.cord(gem, spiral, 0.01, 5)
  }
  if (deep) {
    g.oval(gem, x, 2.13, z, 0.096, 0.264, 0.098, 7, 2)
    g.oval(spark, x, 2.126, z, 0.104, 0.128, 0.107, 5, 2)
    g.oval(bright, x, 2.43, z, 0.04, 0.16, 0.045, 5, 2)
  } else {
    g.oval(cinder, x, 2.078, z, 0.124, 0.188, 0.112, 6, 3)
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7,
        r = 0.09,
        h = 0.32 + 0.161 * cos(i * 4)
      g.cord(
        i % 2 ? fire : cinder,
        [
          [x + r * sin(a), 2.025, z + r * cos(a), 0.046],
          [x + 1.23 * r * sin(a + 0.45), 2.142, z + 1.23 * r * cos(a + 0.45), 0.049],
          [x + r * sin(a + 0.79), 2.123 + h * 0.5, z + r * cos(a + 0.79), 0.029],
          [x + 0.178 * sin(a + 0.945), 2.123 + h, z + 0.123 * cos(a + 0.945), 0.001],
        ],
        0.027,
        6,
      )
    }
    g.oval(fire, x, 2.211, z, 0.076, 0.24, 0.082, 5, 2)
  }
}

function staff(g, tier) {
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.1
  const metal = [brass, brass, bright, gunmetal, bright, iron, bright, gold][tier]
  g.shell(
    leather,
    x,
    z,
    [
      [-0.088, 0.002],
      [0.02, 0.04],
      [0.52, 0.029],
      [1.011, 0.036],
      [1.673, 0.034],
      [1.876, 0.055],
    ],
    10,
  )
  for (const y of [0.002, 0.065, 0.212, 0.723, 0.832, 1.076, 1.137, 1.531, 1.692, 1.764]) {
    g.shell(
      metal,
      x,
      z,
      [
        [y, 0.039],
        [y + 0.016, 0.05],
        [y + 0.032, 0.04],
      ],
      10,
    )
  }
  for (const start of [0.271, 1.179]) {
    for (const s of [-1, 1])
      g.cord(
        metal,
        Array.from({ length: 26 }, (_, i) => [
          x + s * 0.032 * sin(i * 0.36),
          start + 0.014 * i,
          z + s * 0.032 * cos(i * 0.36),
        ]),
        0.006,
        4,
      )
  }
  g.shell(
    gunmetal,
    x,
    z,
    [
      [1.742, 0.044],
      [1.803, 0.073],
      [1.871, 0.111],
      [1.956, 0.057],
      [2, 0.001],
    ],
    10,
  )
  g.shell(
    metal,
    x,
    z,
    [
      [1.794, 0.064],
      [1.867, 0.123],
      [1.89, 0.104],
    ],
    10,
  )
  if (tier < 4) return villageStaff(g, x, z, tier, metal)
  if (tier >= 6) return oathStaff(g, x, z, tier)
  relic(g, x, z, tier)
}

function warGear(g, boss, edge = ember) {
  if (!boss) return fieldArms(g, edge)
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.099
  g.shell(
    leather,
    x,
    z,
    [
      [-0.163, 0.038],
      [1.959, 0.041],
    ],
    9,
  )
  g.oval(brass, x, -0.125, z, 0.074, 0.09, 0.07, 8, 4)
  // Axe blades with a pronounced concave inner edge.
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      function blade(u, v) {
        const r = 0.05 + 0.56 * u - 0.135 * (1 - (v * 2 - 1) ** 2)
        return [
          x + s * r,
          1.973 + (v - 0.5) * (0.233 + 0.644 * u * u),
          z + f * 0.102 * (1 - u),
          0.5 + u * 0.85,
        ]
      }
      g.grid(steel, 7, 12, (u, v) => blade(u * 0.937, v))
      g.grid(edge, 1, 12, (u, v) => blade(0.937 + u * 0.063, v))
    }
  g.oval(iron, x, 2, z, 0.177, 0.196, 0.137, 8, 4)
  g.oval(edge, x, 2, z + 0.111, 0.072, 0.122, 0.056, 6, 2)
  g.cord(iron, [
    [x, 1.95, z, 0.087],
    [x, 2.2, z, 0.067],
    [x, 2.475, z, 0.001],
  ])
  g.bone = 'hand-1'
  for (const i of [-1, 0, 1])
    g.cord(iron, [
      [-x + i * 0.049, 1.03, z, 0.026],
      [-x + i * 0.069, 0.946, z + 0.131, 0.025],
      [-x + i * 0.095, 0.77, z + 0.24, 0.001],
    ])
}

const residents = {
  ...Object.fromEntries(
    Object.entries(people).map(([id, p]) => [id, [p.cloth, p.lining, p.skin, p.hair, [p.stone, 0.1, 0.51]]]),
  ),
  brewer: [0x996323, 0x632815, 0xcc976e, 0x61392d, [0xffba57, 0, 0.62]],
  scribe: [0x204342, 0x387454, 0xa36951, 0x252229, tide],
  mara: [0x93492b, 0x5d2231, 0xd6956c, 0x381e1d, [0xffab31, 0, 1.12]],
  orin: [0x196050, 0x477d6c, 0x995a38, 0xb2a28a, [0x7be6cf, 0, 0.81]],
  ysra: [0x165868, 0x134355, 0xd49d87, 0xdddbea, moon],
  tovan: [0x79314e, 0x542441, 0x78442f, 0x271f1d, dawn],
}

function* merchant(g, kind) {
  const [a, b, c, d, stone] = residents[kind]
  const coat = [a],
    cloth = [b],
    skin = [c, 0.035, -2],
    hair = [d, 0.035, -3]
  const mara = kind === 'mara',
    ysra = kind === 'ysra' || kind === 'scribe',
    tovan = kind === 'tovan'
  if (people[kind]) {
    if (kind === 'sister' || kind === 'astronomer' || people[kind].elder)
      yield* stageCloak(g, cloth, brass, true, false, false, false, stone, 0, true)
    torso(g, coat, brass, cloth, stone, true, false, false, false, 0, true)
    yield
    for (const s of [-1, 1]) {
      limbs(
        g,
        s,
        coat,
        brass,
        kind === 'armorer' ? steel : cloth,
        stone,
        true,
        false,
        false,
        false,
        0,
        kind !== 'armorer',
      )
      yield
    }
    yield* craftsman(g, kind)
    return
  }
  if (ysra || tovan) yield* stageCloak(g, cloth, ysra ? bright : brass, true, false, false, false, stone, 0, true)
  torso(g, coat, brass, leather, stone, true, false, false, false, 0)
  yield
  for (const s of [-1, 1]) {
    limbs(g, s, cloth, brass, leather, stone, false, false, false, false, 0)
    yield
  }
  g.bone = 'head'
  yield* stageSculpt(g, {
    skin: c,
    hair: d,
    iris: mara ? 0x77a872 : ysra ? 0x87bcef : tovan ? 0xd4a265 : 0x8c754b,
    jaw: mara ? 0.913 : ysra ? 0.876 : 1.04,
    age: mara ? 0.47 : ysra ? 0.32 : tovan ? 0.62 : 0.87,
    nose: mara ? 0.98 : ysra ? 0.93 : 1.15,
    brow: tovan ? 1.26 : mara ? 0.94 : 1.1,
  })
  yield
  g.oval(hair, 0, 2.025, -0.038, 0.157, 0.168, 0.158, 14, 8)
  for (const s of [-1, 1]) g.oval(gold, s * 0.141, 1.912, 0.013, 0.01, 0.018, 0.01, 6, 3)
  if (mara || ysra) {
    // A pair of braided locks.
    for (const s of [-1, 1]) {
      for (let j = 0; j < 9; j++) {
        g.oval(
          hair,
          s * (0.13 + 0.012 * (j % 2)),
          2.048 - j * 0.043,
          0.053 + j * 0.017,
          0.042,
          0.058,
          0.044,
          7,
          4,
        )
      }
      g.oval(gold, s * 0.137, 1.703, 0.191, 0.031, 0.023, 0.039, 6, 4)
    }
    if (ysra) {
      // A silver-lined hood cut away from her face and braids.
      const brim = (u, t) => {
        const a = (u - 0.5) * PI
        const flare = abs(a) * 0.026 + 0.027 * cos(t * PI)
        const r = 0.235 + flare
        return [r * sin(a), 1.719 + 0.583 * cos(a) ** 0.63 - t * t * 0.171, 0.208 - t * 0.431]
      }
      g.grid(cloth, 24, 9, brim)
      g.grid(bright, 24, 1, (u, v) => {
        const [x, y, z] = brim(u, v * 0.07)
        return [x * 1.013, y + 0.006, z + 0.002]
      })
      g.oval(cloth, 0, 1.943, -0.164, 0.234, 0.244, 0.127)
      g.oval(moon, 0, 2.269, 0.217, 0.024, 0.044, 0.018, 6, 2)
    } else {
      const bend = (p, a) => {
        p[1] += 0.031 * cos(a * 3) + 0.042 * sin(a) + 0.045 * cos(a)
        return p
      }
      g.shell(
        cloth,
        0,
        0,
        [
          [2.023, 0.133],
          [2.034, 0.353],
          [2.053, 0.348],
          [2.105, 0.157],
        ],
        26,
        bend,
      )
      g.shell(
        gold,
        0,
        0,
        [
          [2.035, 0.356],
          [2.048, 0.356],
        ],
        26,
        bend,
      )
      g.shell(coat, 0, 0, [
        [2.044, 0.18],
        [2.158, 0.187],
        [2.25, 0.148, 0.156, -0.031],
        [2.281, 0.058, 0.058, -0.068],
        [2.282, 0, 0, -0.068],
      ])
      g.shell(
        brass,
        0,
        0,
        [
          [2.131, 0.193],
          [2.164, 0.193],
        ],
        18,
      )
      g.cord(
        ivory,
        [
          [0.13, 2.143, 0.127, 0.013],
          [0.227, 2.266, 0.068, 0.052],
          [0.291, 2.357, 0.037, 0.035],
          [0.376, 2.443, -0.008, 0.001],
        ],
        0.025,
      )
      g.oval(gold, 0.131, 2.14, 0.135, 0.047, 0.048, 0.028, 8, 4)
      g.oval(stone, 0.131, 2.14, 0.159, 0.026, 0.031, 0.014, 6, 3)
    }
  } else {
    g.bone = 'jaw'
    for (let i = -11; i <= 11; i++) {
      const x = 0.009 * i
      g.cord(
        hair,
        [
          [x, 1.862 + abs(x) * 0.79, 0.136 - x * x * 6, 0.011],
          [x * 0.92, 1.843, 0.165 - x * x * 5.7, 0.023, 0.67 + 0.22 * cos(i * 7)],
          [x * 0.76, 1.791, 0.202 - x * x * 3, 0.018, 1.1 + 0.36 * cos(i * 7)],
          [x * 0.47, 1.689 + abs(x) * 0.67 + 0.025 * sin(i * 1.6), 0.185, 0.002],
        ],
        0.028,
      )
    }
    g.bone = 'head'
    for (const s of [-1, 1])
      for (let k = 0; k < 8; k++)
        g.cord(
          hair,
          [
            [0.004 * s, 1.919 - 0.0015 * k, 0.17, 0.005],
            [0.022 * s, 1.914 - 0.0018 * k, 0.181, 0.009, 0.81 + 0.21 * sin(k * 2)],
            [0.057 * s, 1.898 - 0.002 * k, 0.166, 0.007],
            [0.079 * s, 1.901 - 0.003 * k, 0.146, 0.001],
          ],
          0.005,
          5,
        )
    if (tovan) {
      for (let j = -4; j <= 4; j++) {
        const x = j * 0.04
        const y = 2.187 - 4.7 * x * x
        g.cord(hair, [
          [x, y - 0.079, 0.099, 0.028],
          [x, y, -0.012, 0.039],
          [x, y - 0.041, -0.171, 0.038],
          [x, y - 0.143, -0.219, 0.041],
          [x * 1.216, 1.818, -0.253, 0.031],
          [x * 1.48, 1.614 + 0.054 * cos(j), -0.339, 0.016],
        ])
        if (!(j % 2)) g.oval(brass, x * 1.216, 1.818, -0.253, 0.037, 0.031, 0.036)
      }
      g.bone = 'spine'
      g.oval(cloth, 0, 1.744, -0.046, 0.315, 0.119, 0.249)
      for (const sign of [-1, 1]) {
        g.bone = 'arm' + sign
        g.oval(brass, sign * 0.342, 1.67, -0.01, 0.202, 0.135, 0.198, 10, 5)
        oathCrest(g, sign * 0.364, 1.652, 0.194, false, 0.061)
      }
    } else {
      for (let i = 0; i < 4; i++)
        g.oval(
          i % 2 ? coat : cloth,
          0,
          2.105 + i * 0.038,
          0,
          0.214 - i * 0.011,
          0.091,
          0.203,
          14,
          6,
          i % 2 ? 0.19 : -0.19,
        )
      g.oval(gold, 0, 2.125, 0.202, 0.042, 0.072, 0.022, 6, 3)
      g.oval(stone, 0, 2.125, 0.224, 0.022, 0.042, 0.013, 6, 2)
    }
  }
  g.bone = 'spine'
  g.oval(leather, 0, 1.396, -0.227, 0.273, 0.324, 0.127, 9, 6)
  g.cord(wrap, [
    [-0.267, 1.655, -0.272, 0.089],
    [0.267, 1.655, -0.272, 0.085],
  ])
  for (const s of [-1, 1])
    g.cord(brass, [
      [s * 0.141, 1.655, -0.272, 0.093],
      [s * 0.166, 1.655, -0.272, 0.093],
    ])
  g.cord(wrap, [
    [-0.198, 1.733, 0.119, 0.041],
    [0, 1.502, 0.231, 0.038],
    [0.215, 1.177, 0.095, 0.044],
  ])
  g.oval(wrap, 0.226, 1.08, 0.109, 0.106, 0.166, 0.079, 10, 5)
  g.oval(gold, 0.226, 1.12, 0.185, 0.021, 0.02, 0.014, 6, 3)
  // Mara offers a potion. Orin carries a rolled parchment.
  g.bone = 'hand1'
  if (tovan) {
    // Forging hammer with a flared striking face.
    g.cord(wrap, [
      [0.346, 0.758, 0.097, 0.032],
      [0.346, 1.278, 0.097, 0.034],
    ])
    g.cord(
      gunmetal,
      [
        [0.06, 1.254, 0.097, 0.002],
        [0.214, 1.254, 0.097, 0.079],
        [0.346, 1.254, 0.097, 0.104],
        [0.492, 1.254, 0.097, 0.09],
        [0.543, 1.254, 0.097, 0.126],
        [0.551, 1.254, 0.097, 0.001],
      ],
      0.04,
      6,
    )
    g.oval(dawn, 0.346, 1.254, 0.192, 0.039, 0.054, 0.022, 6, 2)
  } else if (mara || kind === 'brewer') {
    g.shell(
      stone,
      0.346,
      0.1,
      [
        [1.015, 0.031],
        [1.046, 0.072],
        [1.118, 0.083],
        [1.171, 0.037],
        [1.229, 0.029],
      ],
      10,
    )
    g.shell(gold, 0.346, 0.1, [
      [1.179, 0.036],
      [1.225, 0.038],
    ])
    g.shell(wrap, 0.346, 0.1, [
      [1.225, 0.032],
      [1.257, 0.033],
      [1.261, 0],
    ])
  } else {
    g.shell(
      ivory,
      0.346,
      0.1,
      [
        [0.749, 0.001],
        [0.755, 0.049],
        [1.277, 0.048],
        [1.277, 0.001],
      ],
      10,
    )
    for (const y of [0.812, 1.145])
      g.shell(blood, 0.346, 0.1, [
        [y, 0.055],
        [y + 0.033, 0.055],
      ])
    g.oval(brass, 0.346, 1.152, 0.152, 0.031, 0.04, 0.019, 7, 4)
  }
}

// All three hunt regalia use the same skinned draw as the underlying suit.
// Wings flex with the mantle, the crowns and stars follow the head.
function huntRegalia(g, hunt, trim, gem) {
  g.bone = 'head'
  const bronze = [0x9d5428, 0.57],
    vine = [0x304c36, 0.19],
    glass = [0x1b102d, 0.51]
  if (hunt === 0) {
    // Layered bronze sun mask, surrounded by alternating broken and intact rays.
    for (const s of [-1, 1]) {
      g.oval(bronze, s * 0.079, 1.897, 0.218, 0.088, 0.128, 0.047, 7, 5, -s * 0.42)
      g.oval(gem, s * 0.071, 1.967, 0.253, 0.061, 0.012, 0.014, 7, 3, s * 0.21)
    }
    g.cord(trim, [
      [0, 2.14, 0.16, 0.046],
      [0, 2.027, 0.239, 0.062],
      [0, 1.886, 0.305, 0.037],
      [0, 1.753, 0.238, 0.003],
    ])
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.31
      const ray = (r, w) => [sin(a) * r, 2.02 + cos(a) * r, -0.048, w]
      const tip = 0.55 - (Math.abs(i) % 2) * 0.14
      g.cord(trim, [ray(0.18, 0.044), ray(0.26, 0.061), ray(tip, 0.002)], 0.02, 4)
      g.oval(gem, 0.238 * sin(a), 2.02 + 0.238 * cos(a), 0.018, 0.024, 0.024, 0.016)
    }
    g.bone = 'mantle'
    for (const s of [-1, 1]) {
      g.cord(bronze, [
        [s * 0.21, 1.65, -0.17, 0.08],
        [s * 0.75, 2.12, -0.32, 0.104],
        [s * 1.04, 2.37, -0.41, 0.006],
      ])
      for (let j = 0; j < 7; j++) {
        const f = j / 6,
          broken = s === 1 ? j === 2 || j === 3 : j === 4
        const x = s * (broken ? 0.84 : 1.04 + 0.17 * sin(f * PI)),
          y = broken ? 2.16 - f * 0.64 : 2.55 - f * 1.55
        const base = 1.99 - f * 0.45
        g.cord(
          j % 2 ? brass : trim,
          [
            [s * 0.39, base, -0.32, 0.086],
            [s * 0.71, base + 0.24 - f * 0.33, -0.43, 0.112],
            [x, y, -0.55, broken ? 0.069 : 0.002],
          ],
          0.026,
          4,
        )
        g.cord(gem, [
          [s * 0.43, base, -0.229, 0.016],
          [s * 0.71, base + 0.24 - f * 0.33, -0.314, 0.013],
          [x, y, -0.49, 0.001],
        ])
      }
    }
  } else if (hunt === 1) {
    // An openwork diadem of twisted roots. Thorns follow each curl, with
    // luminous buds where they intertwine.
    for (const s of [-1, 1]) {
      g.bone = 'head'
      g.cord(trim, [
        [0, 2.132, 0.172, 0.045],
        [s * 0.224, 2.04, 0.052, 0.061],
        [s * 0.39, 2.22, -0.077, 0.042],
        [s * 0.44, 2.49, -0.13, 0.002],
      ])
      g.cord(vine, [
        [s * 0.095, 2.141, 0.053, 0.077],
        [s * 0.19, 2.347, 0.045, 0.04],
        [s * 0.118, 2.572, 0.009, 0.001],
      ])
      g.oval(gem, s * 0.264, 2.173, 0.045, 0.043, 0.094, 0.035, 6, 3, -s * 0.44)
      for (let k = 0; k < 3; k++) {
        g.bone = k === 0 ? 'spine' : 'mantle'
        const points = []
        for (let i = 0; i < 31; i++) {
          const f = i / 30,
            a = f * tau * 1.28 + k * 1.38
          const x = s * (0.38 + 0.25 * k + 0.133 * sin(a)),
            y = 1.8 - f * (1.46 - 0.31 * k) + 0.21 * k,
            z = (k === 0 ? 0.194 : -0.37) + 0.112 * cos(a)
          points.push([x, y, z, 0.038 * (1 - 0.83 * f)])
          if (i % 5 === 3) {
            g.cord(vine, [
              [x, y, z, 0.039],
              [x + s * 0.141, y + 0.078, z + 0.026, 0.001],
            ])
            g.oval(gem, x, y, z + 0.024, 0.022, 0.035, 0.02, 6, 3)
          }
        }
        g.cord(vine, points)
      }
    }
    g.bone = 'head'
    g.oval(gem, 0, 2.3, 0.118, 0.049, 0.15, 0.043, 5, 2)
  } else {
    // A convex void with a fixed field of tiny stars beneath the glass.
    g.oval([0x05020d], 0, 1.967, 0.18, 0.186, 0.244, 0.124, 12, 8)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 16)
      g.oval(
        gem,
        0.15 * r * sin(a),
        1.98 + 0.185 * r * cos(a),
        0.306 - 0.045 * r * r,
        0.009,
        0.012,
        0.009,
        5,
        2,
      )
    }
    for (const s of [-1, 1]) {
      g.cord(
        glass,
        [
          [s * 0.13, 2.061, 0, 0.117],
          [s * 0.284, 2.211, 0, 0.091],
          [s * 0.247, 2.604, -0.091, 0.002],
        ],
        0.037,
        5,
      )
      g.cord(gem, [
        [s * 0.11, 2.106, 0.094, 0.016],
        [s * 0.296, 2.206, 0.087, 0.022],
        [s * 0.247, 2.6, -0.091, 0.001],
      ])
    }
    for (let i = 0; i < 10; i++) {
      const start = (i * tau) / 10,
        r = i % 3 ? 0.53 : 0.585
      const arc = (z, w) =>
        Array.from({ length: 8 }, (_, j) => {
          const a = start + j * 0.071
          return [r * sin(a), 2.1 + r * cos(a), z, w]
        })
      g.cord(glass, arc(-0.19, 0.042))
      g.cord(gem, arc(-0.154, 0.013))
      g.oval(gem, r * sin(start), 2.1 + r * cos(start), -0.182, 0.033, 0.055, 0.022, 5, 2)
    }
  }
}

// The dungeon lords wear spoked reliquaries, the two wing keepers wear
// a votive halo and a heavy visor respectively. All pieces ride the rig.
function regent(g, dungeon, wing, trim, plate, gem) {
  const ash = dungeon === 0
  g.bone = 'spine'
  if (wing !== 1 && (ash || wing === 0)) {
    const radius = wing === 0 ? 0.525 : 0.763
    const point = (angle, r, d = 0) => [sin(angle) * r, 1.976 + cos(angle) * r, -0.42 + d]
    for (const r of [radius, radius - 0.061]) {
      const loop = Array.from({ length: 45 }, (_, i) => point((i / 44 - 0.5) * 4.57, r))
      g.cord(r === radius ? trim : gem, loop, r === radius ? 0.021 : 0.011)
    }
    for (let j = -7; j <= 7; j++) {
      const a = j * 0.31
      const size = j % 2 ? 0.097 : wing === 0 ? 0.14 : 0.29
      g.cord(ash ? ivory : trim, [
        [...point(a, radius - 0.115), 0.012],
        [...point(a, radius), 0.05],
        [...point(a + (ash ? 0 : 0.1), radius + size, -0.08), 0.002],
      ])
      g.oval(gem, ...point(a, radius, 0.045), 0.024, 0.033, 0.019, 5, 3)
    }
  }
  if (!ash && wing == null) {
    // The Lord of Cinders has a pair of fluted volcanic horns instead of
    // the Bone Prior's sunburst. Cracks glow between dark ridges.
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const d = 0.094 * j
        const rise = 1 - 0.24 * j
        const point = (r, y, z, w) => [s * (r - d), 1.71 + rise * y, z - 0.12 * j, w * rise]
        g.cord(
          obsidian,
          [
            point(0.46, 0.005, -0.11, 0.169),
            point(0.62, 0.42, -0.22, 0.173),
            point(0.89, 0.71, -0.37, 0.102),
            point(0.92, 1.08, -0.42, 0.054),
            point(0.81, 1.48, -0.41, 0.001),
          ],
          0.088,
          9,
        )
        g.cord(gem, [
          point(0.42, 0.06, 0.025, 0.037),
          point(0.62, 0.42, -0.038, 0.018),
          point(0.89, 0.71, -0.27, 0.018),
          point(0.92, 1.08, -0.364, 0.008),
          point(0.81, 1.48, -0.41, 0.001),
        ])
      }
    }
  }
  g.bone = 'head'
  if (wing === 1) {
    g.shell(
      plate,
      0,
      0,
      [
        [1.754, 0.188, 0.239],
        [1.815, 0.204, 0.259],
        [1.948, 0.198, 0.238],
        [2.033, 0.216, 0.213],
      ],
      18,
    )
    for (let i = -3; i <= 3; i++) {
      g.cord(gem, [
        [i * 0.041, 1.931, 0.246 - 0.006 * i * i, 0.012],
        [i * 0.047, 1.793, 0.262 - 0.007 * i * i, 0.004],
      ])
    }
    for (const y of [2.019, 2.079]) {
      g.shell(
        trim,
        0,
        0,
        [
          [y, 0.224, 0.225],
          [y + 0.024, 0.219, 0.225],
        ],
        18,
      )
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      g.cord(ash ? ivory : trim, [
        [i * 0.071, 2.051, 0.176 - 0.015 * i * i, 0.032],
        [i * 0.087, 2.167, 0.151 - 0.015 * i * i, 0.05],
        [i * 0.113, 2.39 - 0.051 * abs(i), 0.04, 0.002],
      ])
    }
  }
  for (const s of [-1, 1]) {
    g.bone = 'arm' + s
    for (let i = 0; i < 3; i++) {
      const r = 0.49 - i * 0.027
      const tip = 0.986 - i * 0.153
      const y = 1.667 - 0.09 * i
      g.cord(plate, [
        [r * s, y, 0, 0.148],
        [(r + 0.19) * s, y + 0.09, -0.084, 0.099],
        [tip * s, y + (wing === 1 ? 0.093 : 0.41), -0.34, 0.001],
      ])
      g.cord(gem, [
        [r * s, y, 0.15, 0.02],
        [(r + 0.19) * s, y + 0.09, 0.018, 0.026],
        [tip * s, y + (wing === 1 ? 0.093 : 0.41), -0.34, 0.002],
      ])
    }
  }
}

function* stageDistantOutfit(lady, weapon, armor, elf, dwarf) {
  const key = 'march-' + Number(lady) + armor + weapon + (dwarf ? '-dwarf' : elf ? '-elf' : '')
  if (patterns.has(key)) return patterns.get(key)
  const g = new Suit()
  yield* stageCloak(g, fabrics[armor], brass, true, false, false, false, jewels[armor], armor, false, true)
  marchingMage(g, lady, armor, weapon, fabrics[armor], jewels[armor], jewels[weapon], elf, dwarf)
  if (patterns.has(key)) return patterns.get(key)
  const geometry = yield* g.stageGeometry()
  if (patterns.has(key)) return patterns.get(key)
  patterns.set(key, geometry, g.patches)
  return geometry
}

function headGeometry(...args) {
  return finishNow(stageHead(...args))
}

function* stageHead(lady, close, elf = false, dwarf = false) {
  const key = 'mageHead-' + Number(lady) + '-' + Number(close) + (dwarf ? '-dwarf' : elf ? '-elf' : '')
  if (patterns.has(key)) return patterns.get(key)
  const g = new Suit(mageBones)
  yield* stageMageHead(g, lady, close, elf, dwarf)
  yield
  fitCrown(g)
  yield
  if (patterns.has(key)) return patterns.get(key)
  const geometry = yield* g.stageGeometry()
  if (patterns.has(key)) return patterns.get(key)
  patterns.set(key, geometry, g.patches)
  return geometry
}

function outfitKey(kind, weapon, armor, hunt, dungeon, wing, cave, rift, abyss, rank = 0, sailor = false) {
  return [kind, weapon, armor, hunt, dungeon, wing, cave, rift, abyss, rank].join('-') + (sailor ? '-coast' : '')
}

const tier = (value) => Math.max(0, Math.min(jewels.length - 1, value | 0))

function inlayStyle(params) {
  const temper = Math.min(5, tier(params.forged?.armor?.[params.armor]))
  const hone = Math.min(5, tier(params.forged?.weapon?.[params.weapon]))
  const salt = !params.remote && params.eirnQuest === 6
  const sun = !!params.sunMantle
  const stars = !!params.starMantle
  if (!(temper || hone || salt || sun || stars)) return
  const key = 'smith-' + temper + '-' + hone + (salt ? '-salt' : '') + (sun ? '-sun' : '') + (stars ? '-stars' : '')
  return { key, temper, hone, salt, sun, stars }
}

function* stageInlay({ key, temper, hone, salt, sun, stars }) {
  const g = new Suit()
  forgeInlay(g, temper, hone)
  yield
  if (salt) saltBlessing(g)
  if (sun) sunMantle(g)
  if (stars) starMantle(g)
  yield
  const geometry = yield* g.stageGeometry()
  if (patterns.has(key)) return patterns.get(key)
  patterns.set(key, geometry, g.patches)
  return geometry
}

// Pin the selected buffers during interleaved jobs. Only complete outfits
// become visible. Cancelling releases the pins without touching a live rig.
export function* prepareActor(kind, params = {}, existing) {
  yield* stageWeave()
  const reduced = params.reduced === true && !params.portrait
  const pressure = params.portrait ? undefined : params.pressure
  if (kind !== 'mage') {
    const { hunt, accent, dungeon, wing, cave, rift, abyss, rank, variant } = params
    return yield* buildActor({ reduced, pressure }, kind, hunt, accent, dungeon, wing, cave, rift, abyss, rank, variant)
  }
  const lady = params.appearance === 'woman'
  const dwarf = params.dwarf === true
  const elf = !dwarf && params.darkElf === true
  const distant = params.remote && params.distant && !params.portrait
  const weapon = tier(params.weapon), armor = tier(params.armor)
  const body = {}, face = {}
  try {
    patterns.attach(body, distant
      ? yield* stageDistantOutfit(lady, weapon, armor, elf, dwarf)
      : yield* stageOutfit(kind, weapon, armor, reduced))
    yield
    patterns.attach(face, distant
      ? yield* stageHead(false, false)
      : yield* stageHead(lady, params.portrait === true, elf, dwarf))
    yield
    const style = !distant && inlayStyle(params)
    if (style && !patterns.has(style.key)) yield* stageInlay(style)
    if (!existing) return yield* buildActor({ body: body.geometry, head: face.geometry, params, reduced, pressure }, kind)
    existing.animate(0, 0, params)
    return existing
  } finally {
    patterns.release(face)
    patterns.release(body)
  }
}

export const stageResident = prepareActor

function outfit(...args) {
  return finishNow(stageOutfit(...args))
}

function* stageOutfit(
  kind,
  weapon,
  armor,
  reduced = false,
  hunt,
  accent,
  dungeon,
  wing,
  cave,
  rift,
  abyss,
  rank = 0,
  sailor = false,
) {
  const key = outfitKey(kind, weapon, armor, hunt, dungeon, wing, cave, rift, abyss, rank, sailor) +
    (reduced ? '-reduced' : '')
  if (patterns.has(key)) return patterns.get(key)
  const g = new Suit(rigNames(kind === 'mage', abyss), reduced)
  const north = kind === 'cantor' || kind === 'frost'
  if (north || kind === 'kiln' || kind === 'azra' || kind === 'vessa' || Object.hasOwn(residents, kind)) {
    if (north) northernSuit(g, kind === 'cantor', cloak, torso, limbs)
    else if (kind === 'kiln' || kind === 'azra') sunSuit(g, kind === 'azra', cloak, torso, limbs)
    else if (kind === 'vessa') brideSuit(g)
    else yield* merchant(g, kind)
    yield
    if (patterns.has(key)) return patterns.get(key)
    const geometry = yield* g.stageGeometry()
    if (patterns.has(key)) return patterns.get(key)
    patterns.set(key, geometry, g.patches)
    return geometry
  }
  const mage = kind === 'mage',
    ghost = kind === 'wraith',
    archer = kind === 'archer'
  const boss = kind === 'warden',
    armored = boss || kind === 'knight'
  const crypt = dungeon === 0
  const royal = boss && dungeon != null && abyss == null
  const court = courts[cave]
  const palette = underCourt[abyss] ?? court ?? riftMantles[rift]
  const company = rank && !palette && hunt == null
  const uniform = rank === 2 ? [0x521e21, 0x27342d, 0x261728] : [0x30262e, 0x48322a, 0x1e2a35]
  const cloth = palette
    ? palette.cloth
    : royal
      ? crypt
        ? [0x142932]
        : [0x4c0c1a]
      : hunt != null
        ? [[0x863b12], [0x103935], [0x271937]][hunt]
        : company
          ? [uniform[ghost ? 2 : archer ? 1 : 0]]
          : mage
            ? fabrics[armor]
            : ghost
              ? [0x342636]
              : archer
                ? [0x65362b]
                : blood
  const trim = palette
    ? palette.trim
    : royal
      ? crypt
        ? bright
        : gold
      : hunt != null
        ? [gold, [0x57b8a5, 0.42], [0x8558a5, 0.44]][hunt]
        : mage
          ? [brass, bright, gold, gold, bright, brass, bright, gold][armor]
          : boss
            ? brass
            : ghost
              ? iron
              : steel
  const plate = palette
    ? palette.plate
    : royal
      ? crypt
        ? [0x465b63, 0.49]
        : obsidian
      : hunt != null
        ? [[0xa35b2d, 0.56], [0x314d4e, 0.49], obsidian][hunt]
        : mage
          ? [steel, gunmetal, steel, bright, bright, obsidian, steel, brass][armor]
          : armored
            ? iron
            : leather
  const gem = palette
    ? palette.gem
    : royal
      ? [dungeonColor(dungeon, wing), 0.1, 2.41]
      : hunt != null
        ? [accent, 0.1, 2.04]
        : mage
          ? jewels[armor]
          : boss
            ? fire
            : company
              ? [rank === 2 ? 0xd887fc : 0x69c4ff, 0.08, 2.1]
              : ember
  const facing = mage && armor === 0 ? leather : plate
  yield* stageCloak(g, cloth, trim, mage, ghost, archer, boss, gem, armor)
  yield
  yield* stageTorso(g, cloth, trim, facing, gem, mage, ghost, armored, boss, armor)
  yield
  for (const s of [-1, 1]) {
    limbs(g, s, cloth, trim, facing, gem, mage, ghost, armored, boss, armor)
    yield
  }
  if (!boss) fittings(g, kind, trim, facing, gem, armor)
  if (mage) {
    yield
    tailored(g, armor, plate, trim, gem)
    yield
    hauberk(g, trim)
    yield
  }
  if (abyss != null) yield* abyssSuit(g, abyss)
  else if (court && boss) deepCourt(g, kind, cave)
  else if (royal && wing === 0) hood(g, cloth, trim, gem, false, false)
  else if (armored) helmet(g, trim, gem, boss, royal ? 1 : hunt ?? rift)
  else if (!mage) hood(g, cloth, trim, gem, ghost, archer)
  if (!mage && !boss && !court && hunt == null) {
    yield
    warMantle(g, kind, plate, trim, gem)
    yield
    warband(g, kind, rank)
  }
  if (!mage) yield
  if (ghost) specter(g, gem)
  if (armored && abyss == null && !(court && boss) && wing !== 0)
    helmDetail(g, trim, gem, boss, royal ? 1 : hunt ?? rift)
  if (mage) vestments(g, cloth, trim, plate, gem, armor >= 6)
  if (royal) regent(g, dungeon, wing, trim, plate, gem)
  if (mage && armor >= 4) {
    yield
    regalia(g, armor, plate, trim, gem)
  }
  yield
  const garmentIndices = g.indexCount
  if (mage) staff(g, weapon)
  if (archer) bow(g, gem)
  if (royal && wing === 0) staff(g, crypt ? 6 : 7)
  else if (armored && abyss == null && !(court && boss))
    warGear(g, boss, hunt != null || royal || palette || company ? gem : ember)
  if (court && !boss) deepCourt(g, kind, cave)
  if (hunt != null) huntRegalia(g, hunt, trim, gem)
  if (rift != null) riftRegalia(g, rift)
  if (!mage) {
    for (let first = 0; first < g.vertexCount; first += 4096) {
      yield
      weatherSuit(g, first, Math.min(first + 4096, g.vertexCount))
    }
  }
  if (sailor) shipwreckGear(g, kind)
  yield
  if (patterns.has(key)) return patterns.get(key)
  const geometry = yield* g.stageGeometry()
  if (patterns.has(key)) return patterns.get(key)
  if (mage) geometry.userData.garmentIndices = garmentIndices
  patterns.set(key, geometry, g.patches)
  return geometry
}

let haloTexture
const flares = new Map()
function haloMaterial(color) {
  if (!haloTexture) {
    const n = 64,
      data = new Uint8Array(n * n * 4).fill(255)
    for (let i = 0; i < n * n; i++) {
      const r = Math.hypot((i % n) - 31.5, (i >> 6) - 31.5) / 32
      data[i * 4 + 3] = 255 * clamp(1 - r) ** 3
    }
    haloTexture = new T.DataTexture(data, n, n)
    haloTexture.magFilter = T.LinearFilter
    haloTexture.needsUpdate = true
  }
  if (!flares.has(color))
    flares.set(
      color,
      new T.SpriteMaterial({
        map: haloTexture,
        color,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    )
  return flares.get(color)
}
function halo(color, size) {
  const sprite = new T.Sprite(haloMaterial(color))
  sprite.scale.setScalar(size)
  return sprite
}

export function dungeonColor(dungeon, wing) {
  return wing === 0 ? '#87dfff' : wing === 1 ? '#ffb058' : dungeon === 0 ? '#67eed9' : '#ff601b'
}

/** Facing along +Z with feet on the origin. Animation values use seconds.
 * Actors share geometry and surface materials. The Bride also owns a veil material. */
export function createActor(...args) {
  return finishNow(buildActor(undefined, ...args))
}

function* buildActor(initial, kind, hunt, accent, dungeon, wing, cave, rift, abyss, rank = 0, variant) {
  const reduced = initial?.reduced ?? false
  const pressure = initial?.pressure
  if (kind === 'warden' && variant === 'hadrun') return yield* hadrun(Suit, surface)
  if (kind === 'wraith' && variant === 'hound') return yield* mirrorHound(Suit, surface)
  const solar = kind === 'warden' && (variant === 'kiln' || variant === 'azra')
  const azra = solar && variant === 'azra'
  const bride = kind === 'warden' && variant === 'vessa'
  const choir = kind === 'warden' && variant === 'cantor'
  const frost = kind === 'knight' && variant === 'frost'
  const sailor = variant === 'sailor'
  if (cave != null || hunt != null || (kind !== 'knight' && kind !== 'archer' && kind !== 'wraith')) rank = 0
  rank = T.MathUtils.clamp(rank | 0, 0, 2)
  if (kind !== 'warden') abyss = undefined
  const court = courts[cave]
  const elder = people[kind]?.elder
  if (solar) accent = azra ? 0xffae45 : 0x72ffd6
  if (sailor) accent = 0x7eddff
  if (court) accent = court.gem[0]
  if (abyss != null) accent = underCourt[abyss].gem[0]
  const mage = kind === 'mage',
    trader = Object.hasOwn(residents, kind),
    ghost = kind === 'wraith',
    archer = kind === 'archer',
    boss = kind === 'warden'
  const root = new T.Group(),
    b = skeleton(mage, archer, abyss)
  const model = new T.SkinnedMesh(
    initial?.body ?? (yield* stageOutfit(
      solar || choir || frost || bride ? variant : kind,
      0,
      0,
      reduced,
      hunt,
      accent,
      dungeon,
      wing,
      cave,
      rift,
      abyss,
      rank,
      sailor,
    )),
    surface(0, false),
  )
  patterns.attach(model)
  const names = rigNames(mage, abyss)
  const bones = new T.Skeleton(names.map((name) => b[name]))
  model.add(b.hips)
  model.bind(bones)
  model.castShadow = model.receiveShadow = true
  model.boundingSphere = new T.Sphere(vec(0, 1.04, 0), 2.52)
  root.add(model)
  // Face meshes are shared across robes and weapons. The portrait uses a
  // denser sculpt than the moving player, with the same expression bones.
  let visage, inlay
  if (mage) {
    visage = new T.SkinnedMesh(initial?.head ?? headGeometry(false, false), model.material)
    patterns.attach(visage)
    visage.name = 'mageHead'
    model.add(visage)
    visage.bind(bones, model.bindMatrix)
    visage.boundingSphere = new T.Sphere(vec(0, 1.65, 0), 1.46)
    visage.castShadow = visage.receiveShadow = true
  }
  // Scale the head about the neck socket, after saving the inverse bind
  // matrices. Helm, crown, eyes and cowl then articulate as a single piece.
  if (!boss) b.head.scale.setScalar(people[kind] ? 0.96 : trader ? 0.88 : 0.84)
  if (people[kind]?.dwarf) b.head.scale.set(0.925, 1.14, 0.94)
  if (choir) {
    model.scale.set(1.583, 1.49, 1.61)
    b.head.scale.setScalar(0.91)
  } else if (frost) model.scale.set(1.177, 1.115, 1.16)
  else if (solar) {
    b.head.scale.setScalar(azra ? 1 : 0.945)
    model.scale.set(...(azra ? [1.71, 2.13, 1.87] : [2.26, 1.94, 1.98]))
  } else if (bride) {
    b.head.scale.setScalar(0.905)
    model.scale.set(1.66, 1.86, 1.68)
  } else if (abyss != null) model.scale.setScalar(1.38 + 0.115 * (abyss % 3))
  else if (hunt === 0) model.scale.set(1.66, 1.53, 1.55)
  else if (hunt === 1) model.scale.set(1.54, 1.66, 1.54)
  else if (hunt === 2) model.scale.set(1.94, 1.77, 1.85)
  else if (wing === 0) model.scale.set(1.24, 1.36, 1.24)
  else if (wing === 1) model.scale.set(1.58, 1.39, 1.47)
  else if (boss && cave === 0) model.scale.set(1.45, 1.585, 1.51)
  else if (boss && cave === 1) model.scale.set(1.91, 1.625, 1.74)
  else if (boss) model.scale.set(1.81, 1.53, 1.68)
  else if (ghost) model.scale.set(0.972, 1.035, 0.97)
  else if (archer) model.scale.setScalar(0.968)
  else if (people[kind]) model.scale.set(people[kind].width, people[kind].height, 1)
  else if (trader)
    model.scale.set(
      ...(kind === 'mara' || kind === 'ysra' || kind === 'scribe'
        ? [0.916, 0.969, 0.94]
        : [1.105, 1.013, 1.014]),
    )
  else if (!mage) model.scale.set(1.14, 1.02, 1.1)

  const tip = new T.Object3D()
  const grip = archer ? 'arrow' : 'hand1'
  b[grip].add(tip)
  if (solar) tip.position.set(0, azra ? 1.073 : 0.152, azra ? 0.022 : 0.095)
  else if (bride) tip.position.set(0, 1.029, 0.041)
  else if (mage) tip.position.set(0, 1.095, 0.022)
  else if (trader) tip.position.set(0, 0.134, 0.022)
  else if (archer) tip.position.set(0, 0, 1.097)
  else if (!ghost) tip.position.set(0, boss ? 1.09 : 1.35, 0.021)
  const magic = halo(mage ? 0x24cdff : accent || 0xff360d, mage ? 1.037 : 0.52)
  if (mage || archer || boss) tip.add(magic)
  const gaze = halo(mage ? 0x249cff : accent || 0xff2805, mage ? 0.196 : 0.246)
  if (!trader && !mage && hunt !== 2) b.head.add(gaze)
  if (archer) {
    gaze.scale.setScalar(0.135)
    gaze.position.set(0.06, 0.165, 0.196)
  } else if (solar) gaze.position.set(0, 0.177, azra ? 0.173 : 0.395)
  else if (bride) gaze.position.set(0, 0.245, 0.228)
  else gaze.position.set(0, 0.165, ghost ? 0.19 : 0.231)
  const angle = new T.Euler(),
    desired = new T.Quaternion()
  const phase = Math.random() * tau
  const cape = drapery(b, phase)
  const fins = boss && court ? pinions(b, cave) : null
  const veil = bride && brideVeil(model, new Suit())
  const tide = bride && bridalMotion(b, veil, magic, gaze, haloMaterial(0x54fbd9), haloMaterial(0xffbf55))
  const sunlight = solar && solarMotion(b, azra)
  const eclipse = solar && lunarMotion(b, azra)
  const rigging = hasPendants(abyss) && avaraMotion(b, abyss === 3)
  const pendants = hasPendants(abyss) && pendantMotion(b, abyss === 3)
  const highlands = (abyss === 4 || abyss === 5) && othrysMotion(b, abyss === 4)
  const orchard = (abyss === 1 || abyss === 2) && mirethMotion(b, abyss === 1)
  const courtStrike = abyss != null && abyssMotion(b, abyss)
  const song = choir && cantorMotion(b)
  const foundry = (choir || abyss === 4) && foundryMotion(b, choir)
  const gestureTrack = mage && castPhrase(b)
  const casting = mage && castingMotion(b)
  const duel = mage && duelMotion(b)
  const settle = weightShift()
  const plant = footPlant()
  const feet = !ghost && !bride && footfall(b, root, model.scale)
  const emote = mage || trader || azra ? expression(phase) : null
  const recoil = reaction()
  const combat = !bride && (ghost || boss || kind === 'knight') && combatMotion(b, kind, abyss)
  const chopping = (boss || kind === 'knight') && (abyss != null || wing !== 0)
  const strike = !mage && !trader && attackTrack(kind, chopping || ghost)
  const ready = (mage || ghost || kind === 'knight') && guard(kind)
  const advance = locomotion(phase, model.scale.y, boss)
  const follow = followThrough(boss || kind === 'knight')
  const transition = poseTransition(b, mage, boss || kind === 'knight', ghost)
  const shoulders = (mage || kind === 'knight' || ghost || solar) && shoulderGirdle(b, mage, boss)
  const footwork = (mage || kind === 'knight') && combatFootwork(b, kind === 'knight')
  let equipped = 0,
    portrait = 0,
    tailored = '',
    action = 0

  function animate(time, dt, params = {}) {
    const { moving, velocity, cast = 0, hit = 0, dead, weapon, armor, remote, spell } = params
    const lady = mage && params.appearance === 'woman'
    const dwarf = mage && params.dwarf === true
    const elf = mage && !dwarf && params.darkElf === true
    const distant = mage && remote && params.distant && !params.portrait
    if (mage) {
      const next =
        tier(weapon) +
        jewels.length * tier(armor) +
        (distant ? (lady ? 128 : 64) + (dwarf ? 384 : elf ? 192 : 0) : 0)
      const order = Object.hasOwn(vestures, params.school) ? params.school : ''
      if (next !== equipped || order !== tailored) {
        tailored = order
        patterns.attach(
          model,
          distant
            ? finishNow(stageDistantOutfit(lady, tier(weapon), tier(armor), elf, dwarf))
            : outfit(kind, tier(weapon), tier(armor), reduced),
        )
        gaze.material = haloMaterial(order ? vestures[order][1] : jewels[tier(armor)][0])
        equipped = next
      }
      // Halo materials are cached across actors. Switch the reference, never
      // mutate the base color of another mage wearing the same equipment.
      const flash = cast > 0 && castLight(spell, cast) > 0.18 && (hueColors[params.hue] || spellColors[spell])
      magic.material = haloMaterial(flash || (order ? vestures[order][1] : jewels[tier(weapon)][0]))
    }
    const heroFill = mage && !remote && !params.portrait && params.heroFill
    model.material = surface(hit, remote, params.fade, tailored, heroFill)
    if (mage) {
      const crown = tier(armor) >= 4
      b.diadem.scale.setScalar(crown ? 0.01 : 1)
      const fit = crown ? 0.6 : lady || dwarf || elf ? 0.73 : 1
      b.comb.scale.set(fit, 1, fit)
      visage.visible = !distant
      const close = params.portrait === true
      const faceKey = Number(lady) + (close ? 2 : 0) + (dwarf ? 8 : elf ? 4 : 0)
      if (!distant && portrait !== faceKey) {
        patterns.attach(visage, headGeometry(lady, close, elf, dwarf))
        portrait = faceKey
      }
      visage.material = model.material
      const style = !distant && inlayStyle(params)
      const detail = style && (patterns.get(style.key) ?? finishNow(stageInlay(style)))
      if (detail) {
        if (!inlay) {
          inlay = new T.SkinnedMesh(detail, model.material)
          inlay.name = 'forgeInlay'
          model.add(inlay)
          inlay.bind(bones, model.bindMatrix)
          inlay.boundingSphere = model.boundingSphere
        }
        patterns.attach(inlay, detail)
        inlay.material = model.material
        inlay.visible = true
      } else if (inlay) inlay.visible = false
      // Fit the robes around the same rig and weapon sockets. Keeping the
      // collider and movement identical makes appearance purely cosmetic.
      if (dwarf) {
        model.scale.set(lady ? 0.97 : 1.055, lady ? 0.755 : 0.78, lady ? 0.99 : 1.08)
        b.head.scale.set(lady ? 0.937 : 0.918, 1.16, lady ? 0.95 : 0.924)
      } else {
        model.scale.set(lady ? 0.814 : 0.912, lady ? 0.977 : 1, lady ? 0.915 : 0.986)
        b.head.scale.set(lady ? 0.986 : 0.916, lady ? 0.818 : 0.836, lady ? 0.891 : 0.846)
      }
    }
    if (pressure) {
      const constrained = !params.portrait && pressure()
      patterns.display(model, constrained && !distant)
      if (visage?.visible) patterns.display(visage, constrained)
      if (inlay?.visible) patterns.display(inlay, constrained)
    }
    const fall = transition.advance(params, dt)
    if (fall === null) {
      if (strike) strike(0, dt, true)
      action = 0
      return
    }
    const heading = params.yaw ?? root.rotation.y
    const bearing = (params.movingAngle ?? heading) - heading
    const { stride, speed, distance, across, ahead } = advance(
      moving && !dead,
      velocity,
      dt,
      bearing,
      model.scale.y,
    )
    const impact = recoil(dead ? 0 : hit, dt, params.hitAngle)
    const { stagger, flinch } = impact
    const lean = across * speed
    const aim = Math.atan2(sin(heading - root.rotation.y), cos(heading - root.rotation.y))
    const look = T.MathUtils.clamp(aim, -0.55, 0.55)
    const reactionScale = boss ? 0.39 : ghost ? 1.26 : 1
    const twist = lean * 0.26
    const breath = sin(time * 2.35 + phase),
      breeze = sin(time * 3.1 + phase)
    const gait = -sin(stride - 0.79) * speed * ahead,
      step = sin(2 * stride - 0.28) * speed
    const pose = strike && strike(cast, dt, dead || params.frozen)
    const wind = pose ? pose.wind : 0
    const swing = pose ? pose.swing : 0
    const reach = pose ? pose.reach : sin(clamp(cast) * PI * 0.72)
    action = mage ? casting.prepare(dead ? 0 : cast, spell) : T.MathUtils.damp(action, dead ? 0 : reach, 32, dt)
    const attack = action * (1 - fall)
    const tempest = mage && spell === 4 ? attack : 0
    const nova = mage && spell === 2 ? attack : 0
    const blink = mage && spell === 3 ? attack : 0
    const fireball = mage && spell === 1 ? attack : 0
    const brace = mage ? attack * 0.34 + 0.66 * nova + 0.57 * blink : attack * 0.35
    const turn = cape(root.rotation.y, time, dt, speed * (0.5 + 0.5 * ahead), attack, step, fall)
    if (bride) {
      tide(time, dt, params, fall, impact, turn, speed, look, pose)
      transition.finish(dt)
      return
    }
    const idle = (1 - speed) * (1 - attack) * (1 - fall)
    const load = follow(chopping ? swing - 0.53 * wind : attack, dt) * (1 - fall) * (mage ? 0.3 : 1)
    const lunge = chopping ? 0.113 * swing - 0.054 * wind : 0
    const shift = 0.54 * sin(time * 0.78 + phase) + 0.27 * sin(time * 0.413 + phase)
    b.hips.position.y =
      mix(1.013, 0.178, fall) +
      (0.006 * breath + speed * (-0.057 - 0.041 * step) - brace * 0.119 + 0.033 * tempest) * (1 - fall)
    b.hips.position.y -= 0.069 * stagger * reactionScale
    if (ghost) b.hips.position.y += (1 - fall) * (0.205 + 0.098 * breeze + 0.079 * attack)
    b.hips.position.z =
      (ghost ? 0.27 * attack - 0.061 * breath - 0.18 * load : lunge) - 0.16 * impact.recoil * reactionScale
    b.hips.position.x = ghost ? breath * 0.051 : gait * 0.025 + idle * shift * 0.041
    b.hips.rotation.set(
      -1.59 * fall - 0.067 * stagger,
      0.137 * gait - 0.131 * idle + twist,
      0.03 * gait - 0.19 * fall,
    )
    b.spine.rotation.set(
      0.178 * speed * ahead -
        0.31 * impact.recoil * reactionScale +
        0.023 * breath +
        attack * 0.08 +
        0.27 * swing -
        0.21 * wind +
        0.23 * blink -
        0.27 * tempest +
        (ghost ? 0.22 + attack * 0.14 : archer ? 0.106 : 0),
      -0.253 * gait -
        0.4 * attack +
        0.63 * wind +
        0.26 * nova +
        0.094 * idle -
        0.16 * turn -
        twist * 0.76 +
        0.17 * stagger +
        look * 0.28,
      0.023 * step +
        0.047 * idle * shift +
        0.081 * fireball -
        0.09 * tempest -
        0.149 * lean +
        0.27 * impact.lateral * reactionScale,
    )
    b.head.rotation.set(
      (mage ? -0.021 : -0.078) +
        0.035 * breath -
        0.16 * speed * ahead -
        0.173 * tempest +
        0.124 * nova -
        0.27 * flinch * reactionScale +
        (ghost ? -0.12 : 0),
      0.124 * gait +
        0.093 * breeze +
        0.27 * attack +
        0.19 * idle * shift -
        0.18 * turn -
        twist * 0.24 -
        0.34 * flinch +
        look * 0.49,
      breath * 0.027 - 0.043 * idle * shift + 0.117 * lean - 0.32 * impact.whip * reactionScale,
    )
    // Shift weight before the blow. The head compensates for the lean
    // to keep a target in sight while the shoulders cross the hips.
    b.hips.rotation.y += 0.12 * load
    b.spine.rotation.x -= 0.19 * load
    b.spine.rotation.z += 0.13 * load
    b.head.rotation.x += 0.12 * load - 0.09 * swing
    b.head.rotation.y -= 0.32 * wind
    // Breathing must not stretch the hunter's bow and string.
    if (!archer) b.spine.scale.set(1 + 0.012 * breath, 0.998 + 0.004 * breath, 1 + 0.019 * breath)
    if (fins) fins(time + phase, dt, wind, swing, attack, breath, stagger, fall)
    if (!ghost && !trader) {
      const transfer = settle(stride, speed, step, attack, fall, dt)
      b.hips.position.y -= transfer.impact
      b.hips.rotation.z += transfer.bank
      b.spine.rotation.z -= transfer.bank * 1.42
      b.head.rotation.z += transfer.bank * 0.35
      b.spine.rotation.x += transfer.pitch
      b.head.rotation.x -= transfer.pitch * 0.73
    }
    let gesture = 0
    if (emote) {
      // In the mirror the body turns first. Let the eyes hold the lens
      // briefly, then release it smoothly before the face reaches profile.
      const closeUp = mage && params.portrait && params.faceCamera && !dead
      let gazeTarget = params.gaze
      if (closeUp) {
        const angle = root.rotation.y + b.spine.rotation.y
        const facing = T.MathUtils.smoothstep(cos(angle), 0.2, 0.82)
        gazeTarget = -sin(angle) * facing
      }
      const f = emote(time, dt, params.talking && !dead, gazeTarget, params.alert || attack > 0.2)
      gesture = f.gesture
      // A blink travels mainly from the upper lid. Let its meeting
      // point fall with the eye, preserving the round iris during a
      // normal fixation and concealing it as the lids meet.
      const relaxed = mage || azra || people[kind]?.mage ? f.rest : 0
      b.lids.scale.y = dead ? 0.025 : (1 - 0.975 * f.blink) * (1 - relaxed)
      b.lids.position.y = 0.171 - (dead ? 0.0036 : 0.0032 * f.blink + 0.0043 * relaxed)
      b.pupils.scale.y = 1 + relaxed + (mage ? 0.89 : 0.58) * f.blink * (1 - f.blink)
      b.pupils.position.x = f.shift
      b.pupils.position.y = f.drop + 0.0014 * relaxed + (mage ? 0.00043 : 0)
      b.brow.position.y = 0.21 + f.brow - 0.003 * attack - 0.013 * relaxed
      b.jaw.rotation.x = 0.114 * f.jaw
      if (closeUp) {
        // Keep a little breathing motion. Compensate for it with a much
        // smaller movement of the pupil under the stationary eyelids.
        b.head.rotation.y = b.head.rotation.y * 0.32 + f.look * 0.36
        const residual = (0.65 * f.look - b.head.rotation.y) * 0.012
        b.pupils.position.x = T.MathUtils.clamp(0.66 * f.shift + residual, -0.0031, 0.0031)
      }
      if (trader) {
        b.head.rotation.x = 0.023 * breath + f.nod + 0.014 * sin(3.12 * time + phase)
        b.head.rotation.y = look * 0.41 + f.look * 0.74 + (0.084 - 0.061 * f.speech) * breeze
        b.head.rotation.z += 0.045 * f.speech * sin(2.4 * time + phase)
        b.spine.rotation.x += 0.035 * gesture
        b.spine.rotation.y += f.look * 0.26
        if (elder) {
          b.spine.rotation.x += 0.105 + 0.029 * breath
          b.head.rotation.x -= 0.081
          b.head.rotation.z += 0.033 * sin(0.74 * time + phase)
          b.hips.position.z = -0.048
        }
      }
    } else if (ghost || archer) {
      // The jaw opens before the draw arm reaches its anchor.
      b.jaw.rotation.x = 0.055 + 0.353 * Math.sqrt(attack) + 0.036 * breath - 0.09 * flinch + 0.21 * load
      if (ghost) {
        b.head.rotation.z += idle * (0.18 * sin(time * 0.89 + phase) + 0.062 * breeze) + load * 0.24
        b.head.rotation.x -= 0.12 * attack + 0.07 * load
      }
      b.jaw.rotation.z = 0.024 * breeze
    }
    // The stone carries its own emission. Only a live spell should
    // expand the mage's additive halo beyond the metal setting.
    gaze.visible = !dead && !params.fade
    magic.visible = gaze.visible && (!mage || cast > 0)
    magic.scale.setScalar(
      mage ? 0.21 + 1.38 * attack : 0.61 * (0.94 + 0.1 * sin(time * 6 + phase) + attack * 0.7),
    )

    if (archer) {
      archerPose(b, attack, step, pose)
      braceBow(b, pose, speed, fall)
      magic.visible = magic.visible && pose.shaft > 0.72
    }
    // A lateral impact turns the shoulder away from its source before
    // the hips and neck catch up. Keep the shot direction independent.
    b.hips.position.x -= 0.107 * impact.lateral * reactionScale
    b.spine.rotation.y += 0.22 * impact.lateral * reactionScale
    b.head.rotation.y -= 0.29 * impact.whip * reactionScale
    if (!ghost && !trader) plant(b, speed, dt, stagger, fall, gait, attack)
    for (const s of [-1, 1]) {
      if (archer) continue
      const curl = ghost
        ? 0.37 + 0.21 * sin(time * 2.7 + phase + s) - 0.49 * attack - 0.36 * load
        : trader
          ? 0.64 - 0.7 * gesture
          : mage
            ? 0.34 + 0.084 * breath - 0.45 * attack - 0.32 * load
            : 0
      b['digits' + s].rotation.z = -s * curl
      const arm = b['arm' + s],
        elbow = b['elbow' + s],
        hand = b['hand' + s]
      const pumping = gait * s * (1 - attack)
      let armX = 0.13 + 0.504 * pumping,
        armZ = 0.193 + 0.031 * breath + 0.17 * speed
      let elbowX = -0.43 - 0.474 * speed,
        elbowZ = -0.032
      let tilt = null,
        roll = 0
      if (trader) {
        armX = s === 1 ? -0.224 + 0.079 * breath : 0.135 + pumping * 0.51
        armZ = 0.21
        elbowX = s === 1 ? -1.348 + 0.149 * breeze : -0.55
        elbowZ = s === 1 ? -0.62 : -0.12
        tilt = -0.057 + 0.058 * breath
        roll = kind === 'mara' ? 0.071 : 0.63
        if (s < 0) {
          armX -= gesture * 0.75
          armZ += gesture * 0.49
          elbowX -= gesture * 0.79
          elbowZ -= gesture * 0.28
          hand.rotation.set(-0.27 * gesture, -0.86 * gesture, -0.6 * gesture)
          tilt = null
        }
        if (people[kind] && s === 1) {
          armX = -0.175 + 0.065 * breath - 0.12 * gesture
          elbowX = -0.815 + 0.16 * breeze - 0.31 * gesture
          elbowZ = -0.18
          roll = 0.04 * sin(time * 1.77 + phase)
        }
        if (elder && s === 1) {
          armX = -0.223 + 0.013 * breath
          elbowX = -0.69 + 0.027 * breath
          armZ = 0.19
          roll = -0.037 + 0.008 * breeze
          tilt = -0.138 - 0.039 * breath
        }
        if ((kind === 'tovan' || kind === 'armorer') && s === 1) {
          armX = -0.102 + 0.041 * breath
          elbowX = -0.59 + 0.111 * breeze
          elbowZ = -0.194
          roll = -0.14
        }
      } else if (ghost) {
        armX = -0.56 + 0.21 * s * breeze - 0.893 * attack + (0.38 + 0.23 * s) * load
        elbowX = -0.3 - 0.14 * s * breeze - 0.36 * load
        armZ = 0.441 + 0.199 * s * breath - 0.281 * attack + 0.35 * load
        hand.rotation.set(
          -0.27 + 0.25 * sin(time * 4 + phase + s) - 0.49 * attack,
          0.31 * s * attack,
          s * (0.16 + 0.1 * breeze),
        )
      } else if (mage && s === 1) {
        armX = -0.142 + 0.235 * pumping
        armZ = 0.475 + 0.081 * idle * breath
        elbowX = -0.616
        elbowZ = -0.23
        tilt = 0.072 + 0.095 * pumping + 0.021 * breath
        roll = -0.14
      } else if (mage) {
        armX -= 0.15 * idle * breath
        armZ += 0.05 * idle
        elbowX -= 0.297 * idle
        elbowZ -= 0.139 * idle
        hand.rotation.set(0, 0, -0.14 * breath)
      } else if (abyss == null && wing === 0 && s === 1) {
        armX = -0.31 - 0.74 * attack
        armZ = 0.49 + 0.14 * attack
        elbowX = -0.39 - 0.66 * attack
        tilt = 0.046 + 0.64 * attack
        roll = -0.174
      } else if (s === 1) {
        armX = -0.183 + 0.374 * pumping - 1.071 * attack - 0.82 * wind
        armZ = 0.455 + 0.224 * attack
        elbowX = -0.457 - 0.586 * attack + 0.57 * swing
        tilt = 0.254 + 0.13 * pumping + 1.59 * swing - 1.28 * wind
        roll = -0.344 + attack * 0.406
      } else {
        armX = -0.24 - 0.152 * attack + 0.166 * pumping - 0.37 * wind + 0.35 * swing
        tilt = -0.03
        roll = 0.188
      }
      arm.rotation.set(armX + 0.24 * stagger, 0, s * (armZ + 0.28 * stagger - 0.25 * s * lean * pumping))
      elbow.rotation.set(elbowX, 0, s * elbowZ)
      if (tilt !== null) {
        desired.setFromEuler(angle.set(tilt - (s > 0 ? 0.43 : 0.19) * load, 0.073 * load, roll - 0.18 * load))
        hand.quaternion.multiplyQuaternions(arm.quaternion, elbow.quaternion).invert().multiply(desired)
      }
    }
    const lungeStep = combat ? combat(time, dt, params, speed, fall, stagger, flinch, pose) : 0
    if (ready) ready(b, dt, params.alert, attack, fall, stagger)
    let stance = footwork && footwork(cast, spell, pose, speed, fall)
    if (courtStrike) {
      const avara = rigging && rigging(dt, params.avara, speed, fall)
      const mireth = orchard && orchard(dt, params.mireth, speed, fall, pose)
      const othrys = highlands && highlands(dt, params.othrys, speed, fall, pose)
      stance = avara || mireth || othrys || courtStrike(pose, dt, speed, fall)
    }
    if (shoulders) shoulders(dt, attack, wind, swing, spell, step, stagger, fall)
    if (sunlight) {
      sunlight(time, dt, params, pose, fall, impact)
      stance = eclipse(dt, params.lunar, fall, speed)
    }
    const chant = foundry && foundry(dt, params.foundry, fall)
    if (song) song(time, dt, params, fall, chant)
    if (mage) {
      casting.apply(params, speed, fall, stagger, flinch)
      gestureTrack(params, speed, fall)
      duel.sample(time, params, speed, fall)
      if (tailored && tempest) schoolPose(b, tailored, 0.59 * tempest, load)
    }
    if (feet) feet(stride, speed, fall, distance, brace, across, ahead, lungeStep, params.ground, dt, stance, params.waterDepth)
    if (kind === 'knight' && pose.cross) {
      // The wrist rolls over after contact as the body turns through the
      // cut. The shield checks the rotation and the head tracks the mark.
      b.hand1.rotateZ(0.61 * pose.cross)
      b.arm1.rotation.y += 0.15 * pose.cross
      b['arm-1'].rotation.z += 0.19 * pose.cross
      b.spine.rotation.y -= 0.16 * pose.cross
      b.head.rotation.y += 0.13 * pose.cross
    }
    if (lady || elf) {
      const sway = b.fin1.rotation,
        end = b['fin-1'].rotation
      // The trailing half settles after the root when the mage changes
      // bearing. Counter the neck so the braid clears the moving mantle.
      const dip = 0.022 + 0.33 * speed + 0.15 * attack - b.head.rotation.x
      sway.x = T.MathUtils.damp(sway.x, dip + 0.06 * step, 13, dt)
      sway.z = T.MathUtils.damp(sway.z, 0.17 * gait - 0.43 * turn + 0.05 * breeze, 10, dt)
      end.z = T.MathUtils.damp(end.z, sway.z * 1.7 + 0.026 * breath, 6, dt)
      end.x = T.MathUtils.damp(end.x, (dip - sway.x) * 0.81 + 0.105 * speed, 8, dt)
    }
    if (params.jump > 0) {
      // Draw the lead knee up while the rear boot trails. Keep the casting hand free.
      const tuck = params.jump * (0.65 + 0.35 * params.jump)
      b.leg1.rotation.x -= 0.98 * tuck
      b.knee1.rotation.x += 1.12 * tuck
      b['leg-1'].rotation.x += 0.19 * tuck
      b['knee-1'].rotation.x += 0.64 * tuck
      b['arm-1'].rotation.z -= 0.54 * tuck
      b.spine.rotation.x += 0.12 * tuck
      b.head.rotation.x -= 0.09 * tuck
    }
    if (pendants) pendants(dt, fall)
    transition.finish(dt)
  }
  animate(0, 0, initial?.params)
  return {
    root,
    tip,
    animate,
    duelBeat: duel.cue,
    dispose() {
      patterns.release(model)
      if (visage) patterns.release(visage)
      if (inlay) patterns.release(inlay)
      if (veil) veil.material.dispose()
      bones.dispose()
    },
  }
}
