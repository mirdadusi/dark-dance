export const SELKA = 4400,
  VALLEY_RADIUS = 112

const { abs, sin, cos, min, max } = Math
export function ramp(x, low, high) {
  const t = max(0, min(1, (x - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

// Stable ground for movement and camera collision. Water is evaluated
// separately at world time, so neither the city streets nor the timber
// bypass move as the flood arrives. Distances are local to the valley.
export function bankHeight(u, z) {
  const outer = abs(u)
  const reedcross = ramp(z, 82, 102)
  const highweir = 1 - ramp(z, -103, -47)
  const brook = ramp(outer, 9, 16)
  const ridge = ramp(outer + 3 * sin(0.17 * z), 22, 49)
  const ripples = sin(0.23 * u) * sin(0.28 * z) * 0.42 + cos(0.42 * z + u * 0.36) * 0.3
  const causeway = 1 - ramp(outer, 2.4, 5)
  const path = 1.42 * causeway + 0.1 - 0.3 * brook + ridge * (1.9 + ripples)
  const bank = path + ramp(outer, 16, 24) * ripples * 0.39
  const tollhouse = (1 - ramp(abs(z - 112), 4, 9)) * ramp(-u, 6, 13)
  const landing = ramp(z, 146, 159)
  const wing = 1 - ramp(abs(z - 42), 4, 10)
  const stone = 1 - ramp(abs(u + 24), 4, 9)
  const mill = wing * stone
  const valley = bank + (1.96 - tollhouse * 1.63 - bank) * max(reedcross, mill)
  return valley * (1 - highweir) + highweir * 9.68 - landing * 0.47
}

export function selkaHeight(x, z) {
  return abs(x - SELKA) <= VALLEY_RADIUS ? bankHeight(x - SELKA, z) : 0.1
}
