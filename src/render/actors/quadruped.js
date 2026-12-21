// A separate quadruped rig. The breast and pelvis carry opposing pairs of
// two-link legs. A hind hock bends towards the head, a fore elbow away.
import { Bone, Group, MathUtils, Object3D, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import { attackTrack, reaction } from '../motion/motion.js'
const { PI, sin, cos, min, max, atan2, hypot, acos } = Math
const { damp, clamp } = MathUtils
const tau = PI * 2

const sides = [-1, 1]
const skins = new WeakMap()

// Shape builders own only the rest mesh. Each creature has a private rig,
// motion history and optional phase track, even when the mesh is shared.
export function quadruped(Suit, surface, build, { scale, motion } = {}) {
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
  if (!skins.has(build)) {
    const g = new Suit(Object.keys(b))
    build(g, legs)
    skins.set(build, g.geometry())
  }
  const root = new Group()
  const mesh = new SkinnedMesh(skins.get(build), surface(0, false))
  root.add(mesh)
  mesh.add(hips)
  const bones = new Skeleton(Object.values(b))
  mesh.bind(bones)
  if (scale) mesh.scale.set(...scale)
  const phaseMotion = motion?.(b, mesh)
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
    pace = damp(pace, moving && !dead ? clamp(velocity / mesh.scale.z, 0, 6) : 0, 13, dt)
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
    if (phaseMotion) phaseMotion(t, dt, p, fall)
  }
  animate(0, 0)
  return { root, tip, animate, dispose: () => bones.dispose() }
}
