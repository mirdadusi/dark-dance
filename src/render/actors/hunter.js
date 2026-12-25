import { setRelativeRotation } from '../motion/joint-rotation.js'
import * as T from 'three'

const { PI, sin, cos, min, max, abs } = Math
const tau = 2 * PI
const vec = (x, y, z) => new T.Vector3(x, y, z)
const leather = [0x3e241e, 0.035, -1],
  wrap = [0x805038, 0.035, -1],
  brass = [0xb78446, 0.46]
const ivory = [0xd4c09a, 0.035, -4],
  sapwood = [0xc49767, 0.035, -1]

// The grip remains rigid. Both recurves rotate around its ends, keeping
// their ivory overlays, brass bindings and string nocks in the same skin.
export function bow(g, edge) {
  g.bone = 'hand-1'
  const x = -0.346
  g.cord(
    leather,
    [
      [x, 0.837, 0.108, 0.038],
      [x, 0.975, 0.109, 0.032],
      [x, 1.114, 0.108, 0.038],
    ],
    0.035,
    9,
  )
  for (const s of [-1, 1]) {
    const limb = 'fin' + s
    g.bone = limb
    const center = (t) => {
      const curve = t * t * (3 - 2 * t)
      const deflection = 0.327 * (0.41 * t * t + 0.59 * curve) - 0.045 * sin(t * PI * 2)
      return [x, 0.975 + s * (0.13 + 0.586 * t), 0.108 - deflection, 0.038 - 0.024 * t, 0.45 + 0.6 * t]
    }
    const p = (t, d = 0) => {
      const a = center(t)
      a[3] += d
      return a
    }
    g.cord(
      wrap,
      Array.from({ length: 25 }, (_, i) => p(i / 24)),
      0.032,
      8,
    )
    for (const side of [-1, 1]) {
      g.cord(
        sapwood,
        Array.from({ length: 15 }, (_, i) => {
          const [x, y, z, r] = p(i / 14)
          return [x + side * r * 0.93, y, z, 0.004]
        }),
        0.004,
        4,
      )
    }
    for (let i = 0; i < 15; i++) {
      const t = 0.027 + i * 0.025
      g.cord(i % 5 === 0 ? brass : leather, [p(t, 0.004), p(t + 0.018, 0.004)], 0.03, 8)
    }
    for (const t of [0.45, 0.65, 0.68, 0.94]) g.cord(brass, [p(t, 0.004), p(t + 0.023, 0.004)], 0.03, 8)
    g.cord(
      ivory,
      [
        p(0.59),
        [x - 0.02, 0.975 + s * 0.642, -0.056, 0.023],
        [x - 0.01, 0.975 + s * 0.781, -0.136, 0.01],
        p(1),
      ],
      0.01,
      6,
    )
    g.cord(
      brass,
      [
        p(0.93, 0.003),
        p(1, 0.007),
        [x, 0.975 + s * 0.792, -0.214, 0.014],
        [x, 0.975 + s * 0.854, -0.143, 0.001],
      ],
      0.014,
      7,
    )
  }
  g.cord(
    ivory,
    [
      [x, 0.975 - 0.716, -0.219, 0.003, 1, 'fin-1'],
      [x, 0.975, -0.344, 0.004, 1, 'arrow'],
      [x, 0.975 + 0.716, -0.219, 0.003, 1, 'fin1'],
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
    // Three split feather vanes wrap each shaft above the quiver rim.
    for (let vane = 0; vane < 3; vane++) {
      const a = (vane * tau) / 3 + 0.86 * i
      g.grid([vane ? 0x7d2226 : 0xd5c4a3, 0.036, -3], 2, 8, (u, v, j, k) => {
        const reach = u * (0.027 + 0.011 * v) * (k === 3 + (i % 4) ? 0.58 : 1)
        const t = 0.48 + 0.46 * v + 0.046 * u
        return [
          start + 0.156 * t + reach * cos(a),
          1.813 + (y - 1.813) * t - reach * cos(a) * 0.58,
          z + reach * sin(a),
          0.53 + 0.47 * v + 0.18 * cos(15 * v + i),
        ]
      })
    }
  }
}

// Two-bone reach for a moving bow. The wrists follow the shaft while
// the elbow of the drawing arm moves back as the hunter takes aim.
export const archerPose = (() => {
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
  return function aimBow(b, raised, step, { draw, loose, shaft }) {
    const yaw = 0.22 + 0.46 * raised
    b.spine.rotation.y = yaw
    b.head.rotation.y = -yaw * 0.86
    b.spine.rotation.x -= 0.183 * raised + 0.061 * loose
    b.head.rotation.x += 0.109 * raised
    aim.setFromEuler(angles.set(0.26 * (1 - raised) - 0.07 * loose, -yaw, 0.54 - 0.48 * raised, 'YXZ'))
    // Keep the bow arm extended. Pull the nock towards the cheek,
    // allowing the drawing hand to slip past it after release.
    const pull = 0.307 + 0.294 * draw
    // The string does not stretch. Intersect the string arc about
    // the arrow nock with the limb arc about each grip pivot. The
    // second solution bends the bow inwards, through the grip.
    const u = 0.13,
      v = pull + 0.03,
      y = 0.586,
      z = -0.327
    const l2 = 0.716 ** 2 + 0.01 ** 2
    const dot = u * y + v * z,
      cross = v * y - u * z
    const cosine = (l2 - u * u - v * v - y * y - z * z) / (2 * Math.hypot(dot, cross))
    const flex = Math.atan2(cross, dot) - Math.acos(T.MathUtils.clamp(cosine, -1, 1))
    b.fin1.rotation.x = flex
    b['fin-1'].rotation.x = -flex
    hold
      .set(
        -0.103 + 0.156 * raised,
        1.39 + 0.354 * raised + 0.046 * step,
        0.287 + 0.192 * raised - 0.294 * draw,
      )
      .applyAxisAngle(across, -yaw)
    b.arrow.position.copy(hold).sub(b.spine.userData.rest)
    b.arrow.quaternion.copy(aim)
    // The string's middle vertex lies exactly on this joint. Scaling
    // the shaft along Z therefore leaves the string connected.
    b.arrow.scale.z = Math.max(0.001, shaft)
    b.digits1.rotation.z = -0.41 + 0.51 * loose
    for (const s of [-1, 1]) {
      const arm = b['arm' + s],
        elbow = b['elbow' + s],
        hand = b['hand' + s]
      shoulder.copy(arm.userData.rest)
      line
        .set(s < 0 ? 0 : 0.031 + 0.112 * loose, 0.034, s < 0 ? pull : -0.024 - 0.405 * loose)
        .applyQuaternion(aim)
        .add(hold)
        .sub(shoulder)
      const u = elbow.position.length(),
        v = hand.position.length()
      const d = min(u + v - 0.001, max(line.length(), abs(u - v) + 0.001))
      line.normalize()
      const projection = (u * u - v * v + d * d) / (2 * d)
      // Project the draw elbow outwards in aiming space. A pole in
      // chest space could cross the nock line and flip through the hood.
      if (s > 0) bend.set(1, -0.66 + (draw + loose) * 0.81, 0).applyAxisAngle(across, -yaw)
      else bend.set(-1, -1, -0.79)
      bend.addScaledVector(line, -bend.dot(line)).normalize()
      upper
        .copy(line)
        .multiplyScalar(projection)
        .addScaledVector(bend, Math.sqrt(max(0, u * u - projection * projection)))
      forearm.copy(line).multiplyScalar(d).sub(upper)
      arm.quaternion.setFromUnitVectors(bend.copy(elbow.position).normalize(), upper.normalize())
      turn.setFromUnitVectors(bend.copy(hand.position).normalize(), forearm.normalize())
      setRelativeRotation(elbow, arm.quaternion, turn)
      setRelativeRotation(hand, turn, aim)
    }
  }
})()
