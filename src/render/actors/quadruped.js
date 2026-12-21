// A separate quadruped rig. The breast and pelvis carry opposing pairs of
// two-link legs. A hind hock bends towards the head, a fore elbow away.
import { Bone, Group, MathUtils, Object3D, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import { pawStance } from '../motion/paw-stance.js'
import { attackTrack, reaction } from '../motion/motion.js'
const { PI, sin, cos, min } = Math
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
  const paws = pawStance(hips, spine, legs)
  let pace = 0,
    tuck = 0
  const phase = Math.random() * tau
  let stride = phase,
    fall = 0
  function animate(t, dt, p = {}) {
    const { cast = 0, dead = false, hit = 0, moving = false, velocity = 3.5 } = p
    mesh.material = surface(hit, false, p.fade)
    if ((p.frozen && !dead) || (dead && fall > 0.999)) return
    pace = damp(pace, moving && !dead ? clamp(velocity / mesh.scale.z, 0, 6) : 0, 13, dt)
    fall = damp(fall, Number(dead), 8, dt)
    const pose = strike(cast, dt, dead)
    const { wind, swing, coil, drive } = pose
    tuck = damp(tuck, drive - 0.53 * coil, 13, dt)
    const check = tuck - drive
    const { stagger, flinch, lateral } = recoil(hit, dt, p.hitAngle)
    const speed = min(1, pace / 3.6)
    const rate = (1 + pace * 0.24) * min(1, pace)
    stride += dt * tau * rate
    const heave = 0.045 * speed * sin(2 * stride)
    const breath = 0.012 * sin(3.21 * t + phase)
    const lunge = 0.28 * swing - 0.14 * wind
    const press = pose.step * (1 - fall)
    hips.position.set(
      -0.087 * lateral,
      0.954 - 0.59 * fall - 0.111 * wind - 0.062 * press - 0.092 * stagger + heave + breath,
      -0.481 + lunge - 0.169 * stagger,
    )
    hips.rotation.set(0.092 * wind - 0.064 * swing, 0.074 * speed * cos(stride), 1.53 * fall)
    spine.rotation.set(
      -0.067 * wind + 0.125 * swing,
      -0.162 * speed * cos(stride),
      0.04 * speed * sin(stride),
    )
    head.rotation.set(
      0.109 * wind + 0.172 * check + 0.041 * sin(t * 2.66 + phase) - 0.26 * flinch,
      0.085 * sin(t * 1.72 + phase) + 0.17 * speed * cos(stride),
      0.17 * lateral,
    )
    jaw.rotation.x =
      0.055 + 0.052 * sin(5 * t + phase) + 0.73 * wind + 0.054 * swing + 0.063 * coil + 0.18 * stagger
    tail.rotation.set(0.21 * sin(t * 3 + phase) + 0.24 * speed - 0.34 * tuck, 0.49 * sin(t * 4.2 + phase), 0)
    brush.rotation.set(
      0.24 * sin(t * 3 + phase - 1.6) + 0.25 * wind - 0.29 * check,
      0.39 * sin(t * 4.2 + phase - 1.05),
      0,
    )
    if (phaseMotion) phaseMotion(t, dt, p, fall)
    paws(stride, speed, pace, rate, pose, fall)
  }
  animate(0, 0)
  return { root, tip, animate, dispose: () => bones.dispose() }
}
