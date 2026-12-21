import * as T from 'three'
import { riftMantles, riftRegalia } from './rift-regalia.js'
import { abyssSuit, underCourt } from './under-court.js'
import { marchingMage, warMantle, tailored, sabaton, villageStaff, forgeInlay } from './plating.js'
import { fittings } from './armorer.js'
import { vestures, heraldry } from './heraldry.js'
import { deepCourt, courts } from './deep-court.js'
import { sculpt } from './features.js'
import { mageHead } from './mage-court.js'
import { face, skull, specter, helmDetail } from './portrait.js'
import { people, craftsman } from './people.js'
export { npcEyes } from './people.js'
import {
  drapery,
  combatMotion,
  footfall,
  locomotion,
  reaction,
  expression,
  followThrough,
  pinions,
  weightShift,
  schoolPose,
  footPlant,
} from './motion.js'

const { PI, sin, cos, abs, max, min } = Math
const tau = PI * 2
const clamp = (x) => Math.min(1, Math.max(x, 0))
const mix = (a, b, t) => a + (b - a) * t
const vec = (x, y, z) => new T.Vector3(x, y, z)
const patterns = new Map(),
  materials = new Map()
const boneNames = ['hips', 'spine', 'head', 'mantle', 'hem', 'arrow', 'jaw', 'lids', 'pupils', 'brow']
for (const side of [-1, 1]) {
  for (const name of ['fin', 'tail', 'train', 'leg', 'knee', 'foot', 'arm', 'elbow', 'hand', 'digits'])
    boneNames.push(name + side)
}

function skeleton(mage) {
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
    joint('fin1', 'head', 0.01, 1.95, -0.223)
    joint('fin-1', 'fin1', 0.022, 1.535, -0.403)
  }
  for (const s of [-1, 1]) {
    if (!mage) joint('fin' + s, 'spine', s * 0.186, 1.563, -0.106)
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
class Suit {
  constructor(joints = boneNames) {
    this.boneNames = joints
    this.xyz = []
    this.paint = []
    this.finish = []
    this.indices = []
    this.joints = []
    this.weights = []
    this.bone = 'spine'
  }
  grid(mat, cols, rows, point, loop = false) {
    const pitch = loop ? cols : cols + 1
    const base = this.xyz.length / 3,
      color = new T.Color(mat[0])
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j < pitch; j++) {
        const [x, y, z, f = 1, skin = this.bone] = point(j / cols, i / rows, j, i)
        this.xyz.push(x, y, z)
        if (Array.isArray(f)) this.paint.push(color.r * f[0], color.g * f[1], color.b * f[2])
        else this.paint.push(color.r * f, color.g * f, color.b * f)
        // For a mage's robe, the last channels hold unwarped pattern coordinates.
        // On locks of hair they run around and along the strand.
        const textile = mat[3] === 'heraldry' || mat[2] === -3
        this.finish.push(mat[1] || 0, mat[2] || 0, textile ? j / cols : -1, textile ? i / rows : -1)
        const [a, b, t, c, u = 0] = typeof skin === 'string' ? [skin, skin, 0] : skin
        this.joints.push(
          this.boneNames.indexOf(a),
          this.boneNames.indexOf(b),
          c ? this.boneNames.indexOf(c) : 0,
          0,
        )
        this.weights.push(1 - t - u, t, u, 0)
        if (i < rows && j < cols) {
          const c = base + i * pitch + j,
            d = j === pitch - 1 ? c - pitch + 1 : c + 1
          this.indices.push(c, d, c + pitch, c + pitch, d, d + pitch)
        }
      }
  }
  // Loft a sequence of elliptical rings in rest space.
  shell(mat, x, z, rings, n = 12, warp = null) {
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
      true,
    )
  }
  oval(mat, x, y, z, rx, ry, rz, n = 10, m = 6, tilt = 0) {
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
      true,
    )
  }
  cord(mat, points, r = 0.012, n = 6) {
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
  geometry() {
    const g = new T.BufferGeometry()
    for (const [key, array, width] of [
      ['position', this.xyz, 3],
      ['color', this.paint, 3],
      ['finish', this.finish, 4],
      ['skinWeight', this.weights, 4],
    ]) {
      g.setAttribute(key, new T.Float32BufferAttribute(array, width))
    }
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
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
function weave() {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  let seed = 84651
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const noise = Float32Array.from({ length: n * n }, rnd)
  function sample(x, y, s) {
    const a = Math.floor(x / s),
      b = Math.floor(y / s)
    const at = (i, j) => noise[(i % (n / s)) + (j % (n / s)) * n]
    return mix(
      mix(at(a, b), at(a + 1, b), x / s - a),
      mix(at(a, b + 1), at(a + 1, b + 1), x / s - a),
      y / s - b,
    )
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      data[i] =
        255 * (0.3 * sample(x, y, 32) + 0.23 * sample(x, y, 8) + 0.18 * sample(x, y, 4) + 0.29 * rnd())
      data[i + 1] = rnd() * 150 + 52 + 50 * cos((x + y) * PI * 0.5)
      data[i + 2] = 255 * (0.25 + 0.5 * sample(x, y, 16) + 0.25 * sin((x * PI) / 4) * cos((y * PI) / 4))
      data[i + 3] = 255
    }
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

let fabricTexture
function surface(hit, remote, fade = 0, school = '') {
  const level = Math.round(clamp(hit) * 6),
    key = school + (level + (remote ? 7 : 0) + fade * 14)
  if (materials.has(key)) return materials.get(key)
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
  if (fade) {
    m.transparent = true
    m.side = T.FrontSide
    m.depthWrite = false
    m.opacity = (1 - 0.18 * fade) ** 1.62
  }
  if (remote) m.color.setRGB(0.92, 0.84, 1.13)
  m.emissive.setRGB(level * 0.27, level * 0.15, level * 0.11)
  fabricTexture ||= weave()
  m.onBeforeCompile = (shader) => {
    shader.uniforms.weave = { value: fabricTexture }
    shader.uniforms.crest = { value: heraldry(school) }
    const [robe, gem] = vestures[school]
    shader.uniforms.orderDye = { value: new T.Color(robe) }
    shader.uniforms.orderLight = { value: new T.Color(gem) }
    shader.uniforms.enlisted = { value: school ? 1 : 0 }
    shader.vertexShader =
      'attribute vec4 finish; varying vec4 vSurface; varying vec2 vPattern;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPattern = finish.zw;
        vSurface = vec4(finish.xy, position.xy + position.z * vec2(.49, -.74));`,
      )
    shader.fragmentShader =
      'uniform sampler2D weave, crest; uniform vec3 orderDye, orderLight; uniform float enlisted; varying vec2 vPattern; varying vec4 vSurface;\n' +
      shader.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
        vec4 patina = texture2D(weave, vSurface.zw*.93);
        vec3 fibers = patina.rgb - .5;
        float fabric = 1.-smoothstep(.0,.03,vSurface.x);
        float metal = smoothstep(.16,.44,vSurface.x);
        vec2 brocade=transpose(mat2(.86,-.51,.51,.86))*vSurface.zw*83.;
        float stitch = abs(sin(brocade.x)*cos(brocade.y));
        float embroidery = smoothstep(.61,.72,stitch) * (1.-smoothstep(.76,.87,stitch));
        embroidery *= 1.-smoothstep(.4,.96,fwidth(stitch));
        float scratch = (1.-patina.a)*metal;
        // Negative finish codes identify non-emissive surfaces. Skin uses
        // warmer scattered light at grazing angles, leather follows the grain.
        float hide = 1.-step(.4,abs(vSurface.y+1.));
        float skin = 1.-step(.4,abs(vSurface.y+2.));
        float hair = 1.-step(.4,abs(vSurface.y+3.));
        float bone = 1.-step(.4,abs(vSurface.y+4.));
        float reliefScale = 1.;
        float thread = 0.;
        vec3 herald = vec3(0.);
        float hairLine=0.;
        if(vSurface.y > .9){
          diffuseColor.rgb=mix(diffuseColor.rgb, orderLight * (.38 + max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)*.67),enlisted);
        }
        if(vSurface.x < .03 && abs(vSurface.y) < .02){
          float tint = max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
          diffuseColor.rgb=mix(diffuseColor.rgb, orderDye * clamp(tint*8.6,.15,1.52),enlisted*.96);
          if(vPattern.x>=0.){
            // Texture follows bind-space folds, not camera projection.
            herald=texture2D(crest,vec2(1.-vPattern.x,vPattern.y)).rgb;
            thread=herald.r;
            metal=max(metal,thread*.79);
            diffuseColor.rgb *= 1.+herald.b*.59;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.81,.51,.19)*(.43+.62*tint),thread);
            diffuseColor.rgb = mix(diffuseColor.rgb, orderLight *.91,herald.g);
          }
        }
        if(vSurface.y < 0.){
          vec3 grain = texture2D(weave,vSurface.zw*4.8).rgb-.5;
          float pores = grain.x*.37 + grain.y*.28;
          if(hair>.5){
            float along = vPattern.x * 93. + .17*sin(vPattern.y*17.);
            hairLine = (.46*sin(along) + .37*cos(along*2.35) + .17*cos(along*3.2-vPattern.y*6.))
                       *(1.-smoothstep(.2,2.4,fwidth(along)));
            diffuseColor.rgb*=1.+hairLine*.84;
          }
          if (abs(vSurface.y + 2.14) < .02) {
            // Small-scale complexion detail in portrait view, mipmapped
            // away before it shimmers at gameplay camera distances.
            vec2 poresMap = texture2D(weave,vSurface.zw*2.35).rg-.5;
            float spots = smoothstep(.18,.33,poresMap.x+.19*poresMap.y);
            diffuseColor.rgb *= 1. - vec3(.145,.26,.29)*spots;
            diffuseColor.rgb *= 1. + poresMap.y*.16;
            // Uneven warmth across capillaries and sun-darkened skin.
            diffuseColor.rgb *= 1. + vec3(.034,.12,.17) * (poresMap.x + fibers.z);
          }
          float veins = smoothstep(.19,.35,fibers.x);
          diffuseColor.rgb *= 1. + hide*(pores*.72-.24*veins) + skin*(.16*pores-.075*fibers.x)
            + bone*(.28*pores-.58*veins) + hair*(grain.x*.88+grain.y*.56);
          diffuseColor.rgb += hide*vec3(.09,.046,.026)*max(0.,.54-patina.a);
          reliefScale = 1. + hide*.48 + bone*1.1 - skin*.76;
        }
        metalnessFactor = vSurface.x - scratch*.18 + .44*thread;
        roughnessFactor = clamp(.86 - vSurface.x + fibers.x*.55 + fibers.z*.23, .21, 1.);
        diffuseColor.rgb *= 1. + fabric*(.32*embroidery + .65*fibers.z);
        diffuseColor.rgb += scratch*vec3(.13,.11,.08);
        roughnessFactor = clamp(roughnessFactor-hide*.29-skin*.13-hair*.19-thread*.44,.2,.96);
        diffuseColor.rgb *= 1. + (fibers.x*.95 + fibers.y*(.24 - .3*vSurface.x))*(1.-.81*skin);
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
        // Filter micro-relief out as an actor recedes into the crowd.
        float relief = fibers.x*.35 + fibers.y*.21 + fabric*embroidery*.15 - scratch*.34
                     + thread*.27 + hairLine*.14;
        vec2 slope = vec2(dFdx(relief),dFdy(relief));
        normal = normalize(normal + vec3(slope,0.)*reliefScale*(1.-smoothstep(4.,15.,vViewPosition.z)));
        vec3 eye = normalize(vViewPosition);
        vec3 reflective = inverseTransformDirection(reflect(-eye,normal), viewMatrix);
        float edge = pow(1.-clamp(dot(normal,eye),0.,1.),3.);
        // A broad cool reflection from above and a narrow fire-coloured
        // reflection below give convex metal pieces shape in deep shadows.
        vec3 upper = vec3(.45,.58,.74)*smoothstep(.08,.86,reflective.y);
        vec3 embers = vec3(.68,.35,.15)*pow(max(0.,1.-abs(reflective.y+.27)),15.);
        vec3 rim = vec3(.63,.76,.98)*edge;
        float polish = .84 - roughnessFactor;
        totalEmissiveRadiance += diffuseColor.rgb * (max(0.,vSurface.y) + .057 + edge*.18)
          + skin*diffuseColor.rgb*vec3(.23,.135,.11)*(.32+.81*edge)
          + orderLight*herald.g*.81 + rim * (.024+.14*metal+.056*hair)
          + (upper+embers)*metal*polish*(.068+diffuseColor.rgb);`,
        )
  }
  materials.set(key, m)
  return m
}

function cloak(g, cloth, trim, mage, ghost, archer, boss, gem, tier, town = false, distant = false) {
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
  g.grid(
    mage && !town ? [cloth[0], 0, 0, 'heraldry'] : cloth,
    distant ? 15 : town ? 36 : mage ? 60 : 44,
    distant ? 8 : town ? 14 : mage ? 24 : 16,
    (u, v) => panel(u * 2 - 1, v),
  )
  if (distant) return
  for (const s of [-1, 1]) {
    g.grid(trim, 1, 16, (u, v) => panel(s * (0.966 + 0.034 * u), v, 0.005))
    if (mage) g.grid(brass, 1, 16, (u, v) => panel(s * (0.9 + 0.012 * u), v, 0.009))
  }
  if (mage || boss) {
    for (const v of [0.92, 0.96]) g.grid(trim, 44, 1, (u, t) => panel(u * 2 - 1, v + t * 0.014, 0.005))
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
    if (mage)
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
    if (mage) {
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
  if (archer || ghost) skull(g, ghost, gem)
  else {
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
    g.oval(gem, s * 0.071, 1.961, 0.179, 0.065, 0.016, 0.018, 8, 4, s * 0.24)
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

function torso(g, cloth, trim, plate, gem, mage, ghost, armored, boss, tier, civilian = false) {
  g.bone = 'hips'
  g.oval(leather, 0, 1.058, 0, 0.244, 0.191, 0.154)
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
  if (armored || mage) {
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
      [1.61, 0.269, 0.237],
      [1.67, 0.323, 0.199],
      [1.74, 0.277, 0.216],
      [1.815, 0.204, 0.189],
    ],
    18,
    (p, a, v) => {
      p[1] += cos(a * 2 + v) * 0.019 - 0.035 * cos(a)
      return p
    },
  )
  // A pleated scarf wraps the neck, overlaps the shoulders and flares
  // over the back of the mantle. Several ridges catch the rim light.
  for (let i = 0; i < 3; i++) {
    const fold = (u, v, d = 0) => {
      const a = u * tau
      const r = 0.259 - i * 0.027 + 0.012 * sin(a * 7 + i * 0.89) + 0.018 * sin(v * PI) + d
      const back = 0.086 * max(-cos(a), 0) ** 3
      return [
        sin(a) * r * 1.14,
        1.65 +
          0.045 * i +
          v * 0.085 +
          0.026 * sin(a + i * 0.79) +
          0.051 * sin(a) ** 2 -
          back -
          0.019 * cos(a * 3 + 0.12 * i) -
          (mage ? 0.037 * max(cos(a), 0) : 0),
        cos(a) * (r * 0.87 + back),
        0.43 + 0.58 * sin(0.55 * v * PI),
      ]
    }
    g.grid(cloth, 32, 4, (u, v) => fold(u, v), true)
    if (i === 0) g.grid(trim, 32, 1, (u, v) => fold(u, 0.07 + 0.105 * v, 0.005), true)
  }
  g.oval(trim, 0, 1.63, 0.213, 0.069, 0.086, 0.041, 8, 3)
  g.oval(gem, 0, 1.63, 0.247, 0.037, 0.058, 0.02, 6, 3)
}

// Two split, embroidered lappets sit over the robe. Each is bound to the
// moving thigh on its own side, leaving the knees free during a cast.
function vestments(g, cloth, trim, plate, gem) {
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
    for (let i = 0; i < length; i++) {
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
  g.oval(armored ? iron : cloth, arm, 1.314, 0, 0.078, 0.108, 0.086)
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
function oathCrest(g, x, y, z, lunar, r) {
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
    arc(moon, curve(true), 8)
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
      arc(gold, [ray(0.39, 0.09, 0.064), ray(0.64, 0.073, 0.156), ray(j % 2 ? 0.98 : 1.24, 0.03, 0.003)], 4)
      arc(dawn, [ray(0.41, 0.16, 0.025), ray(0.66, 0.218, 0.04), ray(0.91, 0.115, 0.001)], 4)
    }
    g.oval(dawn, x, y, z, r * 0.494, r * 0.494, r * 0.38, 12, 8)
    g.oval([0xffeaae, 0.02, 2.4], x, y, z + r * 0.19, r * 0.27, r * 0.32, r * 0.253, 8, 6)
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
    g.oval(plate, 0, 1.502, 0.112, 0.259, 0.244, 0.145, 12, 8)
    oathCrest(g, 0, 1.507, 0.264, lunar, lunar ? 0.12 : 0.172)
    g.bone = 'head'
    for (const s of [-1, 1]) {
      g.cord(trim, [
        [s * 0.028, 2.105, 0.249, 0.016],
        [s * 0.151, 2.176, 0.157, 0.024],
        [s * 0.216, 2.255, 0.038, 0.025],
        [s * 0.22, 2.331, -0.05, 0.001],
      ])
      g.oval(gem, s * 0.157, 2.179, 0.173, 0.014, 0.026, 0.018, 6, 3)
    }
  }
  g.bone = 'head'
  g.cord(
    trim,
    Array.from({ length: 25 }, (_, i) => {
      const a = (PI * i) / 12
      return [0.214 * sin(a), 2.079 - 0.03 * cos(a * 3), 0.24 * cos(a) + 0.008, 0.016]
    }),
  )
  g.oval(trim, 0, 2.115, 0.245, 0.042, 0.112, 0.028, 5, 2)
  g.oval(gem, 0, 2.107, 0.268, 0.024, 0.064, 0.019, 5, 2)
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
        const x = s * (0.088 + k * 0.056)
        g.cord(
          plate,
          [
            [x, 2.061, 0.204 - 0.068 * k, 0.028],
            [x * 1.11, 2.157, 0.195 - 0.07 * k, 0.037],
            [x * 1.21, 2.28 + 0.058 * k, 0.172 - 0.096 * k, 0.001],
          ],
          0.038,
          5,
        )
        g.oval(gem, x * 1.11, 2.172, 0.22 - 0.07 * k, 0.013, 0.043, 0.012, 4, 2)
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
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.099
  const high = boss ? 1.959 : 1.224
  g.shell(
    leather,
    x,
    z,
    [
      [boss ? -0.163 : 0.684, 0.038],
      [high, 0.041],
    ],
    9,
  )
  g.oval(brass, x, boss ? -0.125 : 0.682, z, 0.074, 0.09, 0.07, 8, 4)
  if (boss) {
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
  } else {
    g.cord(brass, [
      [x - 0.264, 1.293, z, 0.001],
      [x - 0.16, 1.231, z, 0.032],
      [x, 1.193, z, 0.052],
      [x + 0.16, 1.231, z, 0.032],
      [x + 0.264, 1.293, z, 0.001],
    ])
    g.shell(
      bright,
      x,
      z,
      [
        [1.224, 0.106, 0.043],
        [1.359, 0.082, 0.032],
        [2.237, 0.06, 0.021],
        [2.445, 0],
      ],
      4,
    )
    g.cord(edge, [
      [x, 1.292, z + 0.04, 0.018],
      [x, 1.618, z + 0.038, 0.011],
      [x, 2.306, z + 0.022, 0.001],
    ])
  }
  g.bone = 'hand-1'
  if (boss) {
    for (const i of [-1, 0, 1])
      g.cord(iron, [
        [-x + i * 0.049, 1.03, z, 0.026],
        [-x + i * 0.069, 0.946, z + 0.131, 0.025],
        [-x + i * 0.095, 0.77, z + 0.24, 0.001],
      ])
    return
  }
  const shield = (u, v, d = 0) => [
    -x + (u - 0.5) * (0.58 - 0.52 * (1 - v) ** 3),
    0.395 + v * 1.08 - 0.087 * abs(2 * u - 1),
    0.266 - 0.129 * abs(u * 2 - 1) + d,
  ]
  g.grid(gunmetal, 8, 10, (u, v) => shield(u, v))
  for (const s of [0, 0.95]) {
    g.grid(brass, 1, 10, (u, v) => shield(s + 0.05 * u, v, 0.013))
    g.grid(brass, 8, 1, (u, v) => shield(u, s + 0.05 * v, 0.013))
  }
  // Hooked ridges and rivets give the shield a legible silhouette.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const [a, b, c] = shield(0.5 + s * 0.46, 0.24 + i * 0.137, 0.015)
      g.oval(iron, a, b, c, 0.014, 0.014, 0.018, 6, 3)
    }
    for (let i = 0; i < 3; i++) {
      g.cord(
        i === 1 ? iron : brass,
        [
          [-x, 0.635 + 0.17 * i, 0.273, 0.014],
          [-x + s * (0.134 + 0.034 * i), 0.854 + 0.142 * i, 0.202 - 0.012 * i, 0.025],
          [-x + s * (0.158 + 0.036 * i), 1.072 + 0.151 * i, 0.19 - 0.017 * i, 0.001],
        ],
        0.015,
        5,
      )
    }
  }
  g.oval(iron, -x, 0.998, 0.244, 0.145, 0.176, 0.093, 8, 4)
  g.oval(edge, -x, 0.998, 0.33, 0.041, 0.085, 0.02, 4, 2)
  g.cord(
    brass,
    [
      [-x, 0.49, 0.281],
      [-x, 1.385, 0.281],
    ],
    0.019,
  )
}

function bow(g, edge) {
  g.bone = 'hand-1'
  const x = -0.346
  for (const s of [-1, 1]) {
    g.cord(wrap, [
      [x, 0.976, 0.11, 0.036],
      [x, 0.976 + s * 0.25, 0.117, 0.039],
      [x, 0.976 + s * 0.546, -0.029, 0.026],
      [x, 0.976 + s * 0.697, -0.233, 0.021],
      [x, 0.976 + s * 0.891, -0.176, 0.007],
    ])
    g.cord(brass, [
      [x, 0.976 + s * 0.609, -0.102, 0.032],
      [x, 0.976 + s * 0.697, -0.233, 0.026],
      [x, 0.976 + s * 0.891, -0.176, 0.003],
    ])
  }
  g.cord(
    ivory,
    [
      [x, 0.26, -0.218],
      [x, 0.976, -0.344, 0.004, 1, 'arrow'],
      [x, 1.69, -0.218],
    ],
    0.004,
    4,
  )
  g.bone = 'arrow'
  g.cord(
    wrap,
    [
      [x, 0.975, -0.369],
      [x, 0.975, 0.638],
    ],
    0.011,
  )
  g.cord(edge, [
    [x, 0.975, 0.631, 0.042],
    [x, 0.975, 0.753, 0.001],
  ])
  g.bone = 'spine'
  g.cord(leather, [
    [-0.179, 1.067, -0.237, 0.105],
    [0.215, 1.834, -0.233, 0.132],
  ])
  g.cord(brass, [
    [0.19, 1.778, -0.233, 0.133],
    [0.215, 1.834, -0.233, 0.142],
  ])
  for (let i = 0; i < 6; i++) {
    const start = 0.138 + 0.087 * (i % 3),
      z = -0.288 + (i % 2) * 0.098,
      y = 2.052 + sin(i) * 0.056
    g.cord(
      wrap,
      [
        [start, 1.813, z],
        [start + 0.156, y, z],
      ],
      0.012,
      4,
    )
    g.cord(
      blood,
      [
        [start + 0.094, y - 0.097, z, 0.013],
        [start + 0.154, y, z, 0.048],
      ],
      0.03,
      4,
    )
  }
}

// Two-bone reach for a moving bow. The wrists follow the shaft while
// the elbow of the drawing arm moves back as the hunter takes aim.
const archerPose = (() => {
  const across = vec(0, 1, 0),
    shoulder = vec(),
    forearm = vec(),
    line = vec(),
    bend = vec(),
    upper = vec()
  const hold = vec()
  const aim = new T.Quaternion(),
    turn = new T.Quaternion(),
    angles = new T.Euler()
  return function aimBow(b, draw, step) {
    const yaw = 0.22 + 0.46 * draw
    b.spine.rotation.y = yaw
    b.head.rotation.y = -yaw * 0.86
    aim.setFromEuler(angles.set(0.26 * (1 - draw), -yaw, 0.54 - 0.48 * draw, 'YXZ'))
    hold
      .set(-0.103 + 0.04 * draw, 1.39 + 0.32 * draw + 0.046 * step, 0.291 + 0.04 * draw)
      .applyAxisAngle(across, -yaw)
    b.arrow.position.copy(hold).sub(b.spine.userData.rest)
    b.arrow.quaternion.copy(aim)
    for (const s of [-1, 1]) {
      const arm = b['arm' + s],
        elbow = b['elbow' + s],
        hand = b['hand' + s]
      shoulder.copy(arm.userData.rest)
      line
        .set(0, 0.034, s < 0 ? 0.281 + 0.223 * draw : -0.024)
        .applyQuaternion(aim)
        .add(hold)
        .sub(shoulder)
      const u = elbow.position.length(),
        v = hand.position.length()
      const d = min(u + v - 0.001, max(line.length(), abs(u - v) + 0.001))
      line.normalize()
      const projection = (u * u - v * v + d * d) / (2 * d)
      bend.set(s, s > 0 ? -0.67 + draw * 1.12 : -1, -0.79)
      bend.addScaledVector(line, -bend.dot(line)).normalize()
      upper
        .copy(line)
        .multiplyScalar(projection)
        .addScaledVector(bend, Math.sqrt(max(0, u * u - projection * projection)))
      forearm.copy(line).multiplyScalar(d).sub(upper)
      arm.quaternion.setFromUnitVectors(bend.copy(elbow.position).normalize(), upper.normalize())
      turn.setFromUnitVectors(bend.copy(hand.position).normalize(), forearm.normalize())
      elbow.quaternion.copy(arm.quaternion).invert().multiply(turn)
      hand.quaternion.copy(turn).invert().multiply(aim)
    }
  }
})()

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

function merchant(g, kind) {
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
      cloak(g, cloth, brass, true, false, false, false, stone, 0, true)
    torso(g, coat, brass, cloth, stone, true, false, false, false, 0, true)
    for (const s of [-1, 1])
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
    craftsman(g, kind)
    return
  }
  if (ysra || tovan) cloak(g, cloth, ysra ? bright : brass, true, false, false, false, stone, 0, true)
  torso(g, coat, brass, leather, stone, true, false, false, false, 0)
  for (const s of [-1, 1]) limbs(g, s, cloth, brass, leather, stone, false, false, false, false, 0)
  g.bone = 'head'
  sculpt(g, {
    skin: c,
    hair: d,
    iris: mara ? 0x77a872 : ysra ? 0x87bcef : tovan ? 0xd4a265 : 0x8c754b,
    jaw: mara ? 0.913 : ysra ? 0.876 : 1.04,
    age: mara ? 0.47 : ysra ? 0.32 : tovan ? 0.62 : 0.87,
    nose: mara ? 0.98 : ysra ? 0.93 : 1.15,
    brow: tovan ? 1.26 : mara ? 0.94 : 1.1,
  })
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

function distantOutfit(lady, weapon, armor) {
  const key = 'march-' + Number(lady) + armor + weapon
  if (patterns.has(key)) return patterns.get(key)
  const g = new Suit()
  cloak(g, fabrics[armor], brass, true, false, false, false, jewels[armor], armor, false, true)
  marchingMage(g, lady, armor, weapon, fabrics[armor], jewels[armor], jewels[weapon])
  const geometry = g.geometry()
  patterns.set(key, geometry)
  return geometry
}

function headGeometry(lady, close) {
  const key = 'mageHead-' + Number(lady) + '-' + Number(close)
  if (patterns.has(key)) return patterns.get(key)
  const g = new Suit()
  mageHead(g, lady, close)
  const geometry = g.geometry()
  patterns.set(key, geometry)
  return geometry
}

function outfit(kind, weapon, armor, hunt, accent, dungeon, wing, cave, rift, abyss) {
  const key =
    kind +
    '-' +
    weapon +
    '-' +
    armor +
    '-' +
    (hunt ?? '') +
    '-' +
    (dungeon ?? '') +
    '-' +
    (wing ?? '') +
    '-' +
    (cave ?? '') +
    '-' +
    (rift ?? '') +
    '-' +
    (abyss ?? '')
  if (patterns.has(key)) return patterns.get(key)
  const g = new Suit()
  if (Object.hasOwn(residents, kind)) {
    merchant(g, kind)
    const geometry = g.geometry()
    patterns.set(key, geometry)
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
  const cloth = palette
    ? palette.cloth
    : royal
      ? crypt
        ? [0x142932]
        : [0x4c0c1a]
      : hunt != null
        ? [[0x863b12], [0x103935], [0x271937]][hunt]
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
            : ember
  const facing = mage && armor === 0 ? leather : plate
  cloak(g, cloth, trim, mage, ghost, archer, boss, gem, armor)
  torso(g, cloth, trim, facing, gem, mage, ghost, armored, boss, armor)
  for (const s of [-1, 1]) limbs(g, s, cloth, trim, facing, gem, mage, ghost, armored, boss, armor)
  if (!boss) fittings(g, kind, trim, facing, gem, armor)
  if (mage) tailored(g, armor, plate, trim, gem)
  if (abyss != null) abyssSuit(g, abyss)
  else if (court && boss) deepCourt(g, kind, cave)
  else if (royal && wing === 0) hood(g, cloth, trim, gem, false, false)
  else if (armored) helmet(g, trim, gem, boss, royal ? 1 : (hunt ?? rift))
  else if (!mage) hood(g, cloth, trim, gem, ghost, archer)
  if (!mage && !boss && !court && hunt == null) warMantle(g, kind, plate, trim, gem)
  if (ghost) specter(g, gem)
  if (armored && abyss == null && !(court && boss) && wing !== 0)
    helmDetail(g, trim, gem, boss, royal ? 1 : (hunt ?? rift))
  if (mage) vestments(g, cloth, trim, plate, gem)
  if (royal) regent(g, dungeon, wing, trim, plate, gem)
  if (mage && armor >= 4) regalia(g, armor, plate, trim, gem)
  if (mage) staff(g, weapon)
  if (archer) bow(g, gem)
  if (royal && wing === 0) staff(g, crypt ? 6 : 7)
  else if (armored && abyss == null && !(court && boss))
    warGear(g, boss, hunt != null || royal || palette ? gem : ember)
  if (court && !boss) deepCourt(g, kind, cave)
  if (hunt != null) huntRegalia(g, hunt, trim, gem)
  if (rift != null) riftRegalia(g, rift)
  const geometry = g.geometry()
  patterns.set(key, geometry)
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
 * Each actor owns only its bone texture. Geometry and materials are shared. */
export function createActor(kind, hunt, accent, dungeon, wing, cave, rift, abyss) {
  if (kind !== 'warden') abyss = undefined
  const court = courts[cave]
  const elder = people[kind]?.elder
  if (court) accent = court.gem[0]
  if (abyss != null) accent = underCourt[abyss].gem[0]
  const mage = kind === 'mage',
    trader = Object.hasOwn(residents, kind),
    ghost = kind === 'wraith',
    archer = kind === 'archer',
    boss = kind === 'warden'
  const root = new T.Group(),
    b = skeleton(mage)
  const model = new T.SkinnedMesh(
    outfit(kind, 0, 0, hunt, accent, dungeon, wing, cave, rift, abyss),
    surface(0, false),
  )
  const bones = new T.Skeleton(boneNames.map((name) => b[name]))
  model.add(b.hips)
  model.bind(bones)
  model.castShadow = model.receiveShadow = true
  model.boundingSphere = new T.Sphere(vec(0, 1.04, 0), 2.52)
  root.add(model)
  // Face meshes are shared across robes and weapons. The portrait uses a
  // denser sculpt than the moving player, with the same expression bones.
  let visage, inlay
  if (mage) {
    visage = new T.SkinnedMesh(headGeometry(false, false), model.material)
    visage.name = 'mageHead'
    model.add(visage)
    visage.bind(bones, model.bindMatrix)
    visage.boundingSphere = new T.Sphere(vec(0, 1.65, 0), 1.46)
    visage.castShadow = visage.receiveShadow = true
  }
  // Scale the head about the neck socket, after saving the inverse bind
  // matrices. Helm, crown, eyes and cowl then articulate as a single piece.
  if (!boss) b.head.scale.setScalar(people[kind] ? 0.96 : trader ? 0.88 : 0.84)
  if (abyss != null) model.scale.setScalar(1.38 + 0.115 * (abyss % 3))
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
  if (mage) tip.position.set(0, 1.095, 0.022)
  else if (trader) tip.position.set(0, 0.134, 0.022)
  else if (archer) tip.position.set(0, 0, 1.097)
  else if (!ghost) tip.position.set(0, boss ? 1.09 : 1.35, 0.021)
  const magic = halo(mage ? 0x24cdff : accent || 0xff360d, mage ? 1.037 : 0.52)
  if (mage || archer || boss) tip.add(magic)
  const gaze = halo(mage ? 0x249cff : accent || 0xff2805, mage ? 0.196 : 0.382)
  if (!trader && !mage && hunt !== 2) b.head.add(gaze)
  gaze.position.set(0, 0.165, 0.231)
  const angle = new T.Euler(),
    desired = new T.Quaternion()
  const phase = Math.random() * tau
  const cape = drapery(b, phase)
  const fins = boss && court ? pinions(b, cave) : null
  const settle = weightShift()
  const plant = footPlant()
  const emote = mage || trader ? expression(phase) : null
  const recoil = reaction()
  const combat = (mage || ghost || boss || kind === 'knight') && combatMotion(b, kind, abyss)
  const advance = locomotion(phase, model.scale.y, boss)
  const follow = followThrough(boss || kind === 'knight')
  let fall = 0,
    equipped = 0,
    tailored = '',
    action = 0
  const tier = (value) => Math.max(0, Math.min(jewels.length - 1, value | 0))

  function animate(time, dt, params = {}) {
    const { moving, velocity, cast = 0, hit = 0, dead, weapon, armor, remote, spell } = params
    const lady = mage && params.appearance === 'woman'
    const distant = mage && remote && params.distant && !params.portrait
    if (mage) {
      const next = tier(weapon) + jewels.length * tier(armor) + (distant ? (lady ? 128 : 64) : 0)
      const order = Object.hasOwn(vestures, params.school) ? params.school : ''
      if (next !== equipped || order !== tailored) {
        tailored = order
        model.geometry = distant
          ? distantOutfit(lady, tier(weapon), tier(armor))
          : outfit(kind, tier(weapon), tier(armor))
        magic.material = haloMaterial(order ? vestures[order][1] : jewels[tier(weapon)][0])
        gaze.material = haloMaterial(order ? vestures[order][1] : jewels[tier(armor)][0])
        equipped = next
      }
    }
    model.material = surface(hit, remote, params.fade, tailored)
    if (mage) {
      visage.visible = !distant
      if (!distant) visage.geometry = headGeometry(lady, params.portrait === true)
      visage.material = model.material
      const temper = Math.min(5, tier(params.forged?.armor?.[armor]))
      const hone = Math.min(5, tier(params.forged?.weapon?.[weapon]))
      if (!distant && (temper || hone)) {
        const key = 'smith-' + temper + '-' + hone
        if (!patterns.has(key)) {
          const g = new Suit()
          forgeInlay(g, temper, hone)
          patterns.set(key, g.geometry())
        }
        if (!inlay) {
          inlay = new T.SkinnedMesh(patterns.get(key), model.material)
          inlay.name = 'forgeInlay'
          model.add(inlay)
          inlay.bind(bones, model.bindMatrix)
          inlay.boundingSphere = model.boundingSphere
        }
        inlay.geometry = patterns.get(key)
        inlay.material = model.material
        inlay.visible = true
      } else if (inlay) inlay.visible = false
      // Fit the robes around the same rig and weapon sockets. Keeping the
      // collider and movement identical makes appearance purely cosmetic.
      model.scale.set(lady ? 0.814 : 0.912, lady ? 0.977 : 1, lady ? 0.915 : 0.986)
      b.head.scale.set(lady ? 0.986 : 0.916, lady ? 0.818 : 0.836, lady ? 0.891 : 0.846)
    }
    const heading = params.yaw ?? root.rotation.y
    const bearing = (params.movingAngle ?? heading) - heading
    const { stride, speed, distance, across, ahead } = advance(moving && !dead, velocity, dt, bearing)
    const { stagger, flinch } = recoil(dead ? 0 : hit, dt)
    const lean = across * speed
    const aim = Math.atan2(sin(heading - root.rotation.y), cos(heading - root.rotation.y))
    const look = T.MathUtils.clamp(aim, -0.55, 0.55)
    const reactionScale = boss ? 0.39 : ghost ? 1.26 : 1
    const twist = lean * 0.26
    fall = T.MathUtils.damp(fall, dead ? 1 : 0, dead ? 5 : 12, dt)
    const breath = sin(time * 2.35 + phase),
      breeze = sin(time * 3.1 + phase)
    const gait = -sin(stride - 0.79) * speed * ahead,
      step = sin(2 * stride - 0.28) * speed
    const chopping = (boss || kind === 'knight') && (abyss != null || wing !== 0)
    const wind = chopping
      ? T.MathUtils.smoothstep(1 - cast, 0, 0.39) * T.MathUtils.smoothstep(cast, 0.055, 0.35)
      : 0
    const swing = chopping
      ? T.MathUtils.smoothstep(cast, 0, 0.072) * (1 - T.MathUtils.smoothstep(cast, 0.07, 0.29))
      : 0
    const reach = chopping ? Math.min(1, wind + swing) : sin(clamp(cast) * PI * 0.72)
    action = T.MathUtils.damp(action, dead ? 0 : reach, 32, dt)
    const attack = action * (1 - fall)
    const tempest = mage && spell === 4 ? attack : 0
    const nova = mage && spell === 2 ? attack : 0
    const blink = mage && spell === 3 ? attack : 0
    const fireball = mage && spell === 1 ? attack : 0
    const brace = mage ? attack * 0.34 + 0.66 * nova + 0.57 * blink : attack * 0.35
    const turn = cape(root.rotation.y, time, dt, speed * (0.5 + 0.5 * ahead), attack, step, fall)
    const idle = (1 - speed) * (1 - attack) * (1 - fall)
    const load = follow(chopping ? swing - 0.53 * wind : attack, dt) * (1 - fall)
    const lunge = chopping ? 0.113 * swing - 0.054 * wind : mage ? 0.067 * fireball : 0
    const shift = 0.54 * sin(time * 0.78 + phase) + 0.27 * sin(time * 0.413 + phase)
    b.hips.position.y =
      mix(1.013, 0.178, fall) +
      (0.006 * breath + speed * (-0.057 - 0.041 * step) - brace * 0.119 + 0.033 * tempest) * (1 - fall)
    b.hips.position.y -= 0.069 * stagger * reactionScale
    if (ghost) b.hips.position.y += (1 - fall) * (0.205 + 0.098 * breeze + 0.079 * attack)
    b.hips.position.z =
      (ghost ? 0.27 * attack - 0.061 * breath - 0.18 * load : lunge) - 0.16 * stagger * reactionScale
    b.hips.position.x = ghost ? breath * 0.051 : gait * 0.025 + idle * shift * 0.041
    b.hips.rotation.set(
      -1.59 * fall - 0.067 * stagger,
      0.137 * gait - 0.131 * idle + twist,
      0.03 * gait - 0.19 * fall,
    )
    b.spine.rotation.set(
      0.178 * speed * ahead -
        0.31 * stagger * reactionScale +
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
        0.19 * stagger * reactionScale,
    )
    b.head.rotation.set(
      (mage ? 0.035 : -0.078) +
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
      breath * 0.027 - 0.043 * idle * shift + 0.117 * lean - 0.33 * flinch,
    )
    // Shift weight before the blow. The head compensates for the lean
    // to keep a target in sight while the shoulders cross the hips.
    b.hips.rotation.y += 0.12 * load
    b.spine.rotation.x -= 0.19 * load
    b.spine.rotation.z += 0.13 * load
    b.head.rotation.x += 0.12 * load - 0.09 * swing
    b.head.rotation.y -= 0.32 * wind
    b.spine.scale.set(1 + 0.012 * breath, 0.998 + 0.004 * breath, 1 + 0.019 * breath)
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
      const f = emote(time, dt, params.talking && !dead, params.gaze)
      gesture = f.gesture
      b.lids.scale.y = dead ? 0.025 : 1 - 0.975 * f.blink
      b.pupils.position.x = f.shift
      b.brow.position.y = 0.21 + f.brow - 0.003 * attack
      b.jaw.rotation.x = 0.114 * f.jaw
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
      b.jaw.rotation.x = 0.055 + 0.32 * attack + 0.036 * breath - 0.09 * flinch + 0.21 * load
      if (ghost) {
        b.head.rotation.z += idle * (0.18 * sin(time * 0.89 + phase) + 0.062 * breeze) + load * 0.24
        b.head.rotation.x -= 0.12 * attack + 0.07 * load
      }
      b.jaw.rotation.z = 0.024 * breeze
    }
    magic.scale.setScalar((mage ? 1.073 : 0.61) * (0.94 + 0.1 * sin(time * 6 + phase) + attack * 0.7))
    magic.visible = gaze.visible = !dead && !params.fade

    if (archer) archerPose(b, attack, step)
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
        armX = -0.142 + 0.235 * pumping - 0.863 * attack - 1.39 * tempest + 0.66 * nova + 0.94 * blink
        armZ = 0.475 - 0.231 * attack + 0.081 * idle * breath + 0.861 * nova
        elbowX = -0.616 - 0.165 * attack + 0.31 * tempest
        elbowZ = -0.23
        tilt =
          0.072 +
          0.095 * pumping +
          0.831 * attack +
          0.021 * breath -
          0.815 * tempest -
          0.67 * nova -
          0.94 * blink
        roll = -0.14 - 0.107 * attack - 0.62 * nova - 0.23 * fireball
      } else if (mage) {
        armX -= 0.851 * attack + 0.293 * fireball + 0.274 * nova + 0.15 * idle * breath
        armZ += 0.166 * attack + 0.622 * nova + 0.66 * tempest + 0.05 * idle
        elbowX -= 0.248 * attack + 0.297 * idle + 0.531 * fireball
        elbowZ -= 0.139 * idle
        hand.rotation.set(
          -0.21 * attack - 0.34 * fireball,
          0.68 * tempest + 0.51 * nova,
          -0.14 * breath - 0.64 * attack,
        )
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
    if (mage && tailored && tempest) schoolPose(b, tailored, tempest, load)
    const lungeStep = combat ? combat(time, dt, params, speed, fall, stagger, flinch, wind, swing) : 0
    if (!ghost)
      for (const side of [-1, 1])
        footfall(b, side, stride, speed, fall, distance, brace, across, ahead, lungeStep)
    if (lady) {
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
  }
  animate(0, 0)
  return { root, tip, animate, dispose: () => bones.dispose() }
}
