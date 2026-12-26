import { setRelativeRotation } from './joint-rotation.js'
import { Euler, MathUtils, Quaternion, Vector3 } from 'three'

const { clamp } = MathUtils
const { PI, cos, sin, max, min, sqrt, abs } = Math
const tau = PI * 2

// Solve in the mesh's local world, before applying the creature's
// render scale or facing angle. Only the front pair inherits spine roll.
// A fore elbow folds towards the tail, a hind hock towards the skull.
export function pawStance(hips, spine, legs, root, scale) {
  const shoulder = new Vector3()
  const frontFrame = new Quaternion()
  const axis = new Vector3(),
    pole = new Vector3(),
    thigh = new Vector3(),
    shank = new Vector3(),
    rest = new Vector3()
  const first = new Quaternion(),
    last = new Quaternion(),
    desired = new Quaternion(),
    angles = new Euler()
  const states = legs.map((leg) => ({
    ...leg, socket: new Vector3(), target: new Vector3(), pitch: 0, level: 0,
    ground: null, x: 0, z: 0, height: 0,
  }))
  return (stride, speed, pace, rate, pose, fall, ground, dt) => {
    const sn = ground ? sin(root.rotation.y) : 0
    const cs = ground ? cos(root.rotation.y) : 1
    const weight = 1 - Math.exp(-31 * dt)
    const support = 0.52 - 0.2 * speed
    // At very low pace the cadence falls with speed. Keep shortening the
    // step so the last paw settles instead of sliding after the stop.
    const span = clamp((pace * support) / max(rate, 1), 0, 0.87)
    const step = pose.step * (1 - fall)
    shoulder.copy(spine.position).applyQuaternion(hips.quaternion)
    frontFrame.multiplyQuaternions(hips.quaternion, spine.quaternion)
    let ceiling = hips.position.y
    for (const state of states) {
      const { fore, side, upper, socket, target, a, d } = state
      const k = fore ? 1 : -1
      const frame = fore ? frontFrame : hips.quaternion
      socket.copy(upper.position).applyQuaternion(frame)
      if (fore) socket.add(shoulder)
      // Diagonal paws touch together at a trot. During a bite the
      // forepaws separate slightly and brace before the jaws close.
      const u = (stride / tau + (k * side > 0 ? 0.5 : 0)) % 1
      const w = max(0, (u - support) / (1 - support))
      const gait = sin(PI * w)
      const reach = (u < support ? 0.5 - u / support : -0.5 * cos(PI * w) - 0.09 * sin(tau * w)) * span
      const plant = fore ? step * (0.39 + 0.04 * side) : 0
      const active = fore ? sin(PI * step) * (0.128 + 0.016 * side) : 0
      const rise = gait ** 1.25 * (0.29 + 0.049 * cos(PI * w)) * speed
      state.pitch = 0.71 * speed * gait * (1 - w) + active * 1.35
      target.set(side * (0.175 + 0.053 * plant), 0.109 + rise + active, k * 0.481 + reach + plant)
      // Use the nearby height query in world coordinates before solving
      // reach. Ease back to flat support when the camera moves away.
      let level = 0
      if (ground) {
        const x = root.position.x + cs * target.x * scale.x + sn * target.z * scale.z
        const z = root.position.z - sn * target.x * scale.x + cs * target.z * scale.z
        // The terrain height function is static. A planted paw can
        // reuse its exact sample while the animal breathes or recoils.
        if (state.ground !== ground || x !== state.x || z !== state.z) {
          state.ground = ground
          state.x = x
          state.z = z
          state.height = ground(x, z)
        }
        level = clamp((max(-0.43, state.height) - root.position.y) / scale.y, -0.14, 0.14)
      }
      state.level += (level - state.level) * weight
      target.y += state.level
      const dx = target.x - socket.x - hips.position.x
      const dz = target.z - socket.z - hips.position.z
      const extent = sqrt(max(0, (a + d - 0.001) ** 2 - dx * dx - dz * dz))
      ceiling = min(ceiling, target.y - socket.y + extent)
    }
    // Compress the body just enough to reach the ground instead of
    // stretching a limb or allowing it to hover during support.
    hips.position.y -= min(0.16, hips.position.y - ceiling) * (1 - fall)
    for (const { fore, side, upper, lower, foot, a, d, socket, target, pitch } of states) {
      const frame = fore ? frontFrame : hips.quaternion
      axis.copy(target).sub(socket).sub(hips.position)
      axis.y = min(-0.174, axis.y)
      const length = clamp(axis.length(), abs(a - d) + 0.001, a + d - 0.0001)
      axis.normalize()
      const along = (length * length + a * a - d * d) / (2 * length)
      pole.set(side * 0.047, 0, fore ? -1 : 1)
      pole.addScaledVector(axis, -pole.dot(axis)).normalize()
      thigh
        .copy(axis)
        .multiplyScalar(along)
        .addScaledVector(pole, sqrt(max(0, a * a - along * along)))
      shank.copy(axis).multiplyScalar(length).sub(thigh)
      first.setFromUnitVectors(rest.copy(lower.position).normalize(), thigh.normalize())
      last.setFromUnitVectors(rest.copy(foot.position).normalize(), shank.normalize())
      setRelativeRotation(upper, frame, first)
      setRelativeRotation(lower, first, last)
      desired.setFromEuler(angles.set(pitch, side * 0.046, 0))
      setRelativeRotation(foot, last, desired)
      if (fall > 0.001) {
        upper.quaternion.slerp(first.identity(), fall)
        lower.quaternion.slerp(first, fall)
        foot.quaternion.slerp(first, fall)
      }
    }
  }
}
