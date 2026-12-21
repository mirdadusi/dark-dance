import { MathUtils } from 'three'

// Awareness is a visual state. Hits and collision volumes always use the
// authoritative simulation. Lift the shield first, rotate the body behind
// it, then let the sword clear the rim before winding up.
export function guard(kind) {
  const knight = kind === 'knight'
  const ghost = kind === 'wraith'
  const mage = kind === 'mage'
  let raised = 0,
    weight = 0,
    check = 0
  return (b, dt, alert, attack, fall, stagger) => {
    const next = alert ? 1 : 0
    raised = MathUtils.damp(raised, next, next ? 8 : 4, dt)
    weight = MathUtils.damp(weight, raised, 9, dt)
    check = MathUtils.damp(check, stagger, 19, dt)
    const free = (1 - fall) * (1 - MathUtils.smoothstep(attack, 0, 0.63))
    const cover = raised * free
    const brace = weight * free
    if (cover + brace < 0.0001) return
    // Shift the torso over a flexed front knee. The head stays on target.
    b.hips.position.y -= (ghost ? 0.12 : 0.068) * brace
    b.hips.position.z += 0.057 * brace
    b.hips.rotation.y += 0.092 * brace
    b.spine.rotation.x += 0.113 * brace
    b.spine.rotation.y += 0.148 * brace
    b.head.rotation.x -= 0.092 * brace
    b.head.rotation.y -= 0.225 * brace
    const arm = b['arm-1'],
      elbow = b['elbow-1'],
      hand = b['hand-1']
    if (knight) {
      // The elbow absorbs the blow and the wrist yields a beat later.
      // Match forearm flexion with wrist extension to keep the shield upright.
      const lift = (0.32 - 0.52 * check) * cover
      const flex = 0.75 * cover
      arm.rotation.x -= lift
      arm.rotation.z += 0.13 * cover
      elbow.rotation.x -= flex
      elbow.rotation.z += 0.28 * cover
      hand.rotation.x += lift + flex - 0.19 * brace + 0.16 * check * cover
      hand.rotation.y -= 0.29 * brace
      hand.rotation.z -= 0.31 * cover
      b.arm1.rotation.z += 0.11 * cover
      b.elbow1.rotation.x -= 0.24 * cover
      b.hand1.rotation.x += 0.52 * cover
    } else if (mage) {
      arm.rotation.x -= 0.34 * cover
      elbow.rotation.x -= 0.43 * cover
      hand.rotation.y += 0.45 * cover
      b.arm1.rotation.x -= 0.17 * cover
      b.hand1.rotation.x += 0.35 * cover
    } else if (ghost) {
      for (const s of [-1, 1]) {
        b['arm' + s].rotation.z += s * 0.29 * cover
        b['elbow' + s].rotation.x -= (0.56 + s * 0.17) * cover
        b['fin' + s].rotation.y -= s * 0.31 * cover
        b['fin' + s].rotation.z += s * 0.19 * brace
      }
    }
  }
}
