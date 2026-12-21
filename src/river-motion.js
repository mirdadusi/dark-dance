// The planted leg stays grounded. Only the raised boot receives the
// extra clearance, with the largest impulse just before mid-swing.
export function bootClearance(depth, lift) {
  if (!(depth > 0) || lift <= 0 || lift >= 1) return 0
  const w = Math.min(1, depth / 0.68)
  const bend = Math.sin(Math.PI * lift)
  return 0.16 * w * w * (3 - 2 * w) * bend * bend * (1.18 - 0.36 * lift)
}

// Hadrun has a ten-second dive in the fjord and a six-second dive in
// Root Vault. Sample the water crossing from the encounter clock, even
// if a client arrives halfway through it.
export function riverPose(fight) {
  if (!fight) return
  const { phase, remaining } = fight
  return {
    meridian: {
      phase: phase === 'strike' ? 'dive' : phase === 'warning' || phase === 'back' ? 'wake' : 'surface',
      remaining,
      duration: 6,
    },
  }
}
export function submersion(remaining, duration = 10) {
  const t = Math.max(0, Math.min(1, (duration - remaining) / 0.42))
  return t * t * (3 - 2 * t)
}

// The bride leans toward the active sluice, anticipating the force in
// her shoulder. Release the hand before the leading wave hits the floor.
export function drawCurrent(b, phase, t, alive) {
  if (!alive || !['inlet', 'drain', 'warning'].includes(phase)) return
  const side = phase === 'inlet' ? -1 : 1
  const gather = phase === 'warning' ? 1 - Math.min(1, t / 2) : 0.28
  const wind = alive * (0.31 + 0.69 * gather)
  b.spine.rotation.z += 0.17 * side * wind
  b.head.rotation.y += 0.46 * side * wind
  b.head.rotation.x -= 0.17 * wind
  b.jaw.rotation.x += 0.12 * wind
  b['arm-1'].rotation.z -= 0.92 * wind
  b['arm-1'].rotation.x -= 0.54 * wind
  b['elbow-1'].rotation.x -= 0.51 * wind
  b['hand-1'].rotation.z += 0.38 * side * wind
  b['digits-1'].rotation.x = -0.44 * wind
}
