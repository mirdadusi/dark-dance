export const MAX_LEVEL = 100
export const COMBAT_RATE = 4
export const XP_CURVE = 1

// Cumulative thresholds at the start of levels 1–85, indexed by level.
// High Five comparison, source and pacing rationale in vault/design/level-100.md.
const total = [0,
  0, 68, 363, 1_168, 2_884,
  6_038, 11_287, 19_423, 31_378, 48_229,
  71_202, 101_677, 141_193, 191_454, 254_330,
  331_867, 426_288, 540_000, 675_596, 835_862,
  1_023_784, 1_242_546, 1_495_543, 1_786_379, 2_118_876,
  2_497_077, 2_925_250, 3_407_897, 3_949_754, 4_555_796,
  5_231_246, 5_981_576, 6_812_513, 7_730_044, 8_740_422,
  9_850_166, 11_066_072, 12_395_215, 13_844_951, 15_422_929,
  17_137_087, 18_995_665, 21_007_203, 23_180_550, 25_524_868,
  28_049_635, 30_764_654, 33_680_052, 36_806_289, 40_154_162,
  45_525_133, 51_262_490, 57_383_988, 63_907_911, 70_853_089,
  80_700_831, 91_162_654, 102_265_881, 114_038_596, 126_509_653,
  146_308_200, 167_244_337, 189_364_894, 212_717_908, 237_352_644,
  271_975_263, 308_443_198, 346_827_154, 387_199_547, 429_634_523,
  474_207_979, 532_694_979, 606_322_775, 696_381_369, 804_225_364,
  931_275_828, 1_151_275_834, 1_511_275_834, 2_044_287_599, 3_075_966_164,
  4_295_351_949, 5_766_985_062, 7_793_077_345, 10_235_368_963, 13_180_481_103,
]
for (let level = 86; level <= MAX_LEVEL; ++level) {
  const prior = total[level - 1]
  total.push(prior + Math.round(1.2 * (prior - total[level - 2])))
}
export const xpFor = (level) => level >= MAX_LEVEL ? 0 : total[level + 1] - total[level]
export const xpUntil = (p, target = MAX_LEVEL) => Math.max(0, total[target] - total[p.level] - p.xp)

// Existing content budgets were expressed in points on the old curve.
const oldCost = (level) =>
  54 + 24 * (level - 1) + 3 * Math.max(0, level - 3) ** 2 + Math.floor(Math.max(0, level - 25) ** 3 / 24)

export function restoreXP(level, profile) {
  if (level === MAX_LEVEL || !Number.isSafeInteger(profile?.xp) || profile.xp <= 0) return 0
  const cost = xpFor(level)
  // Saved heroes carry an id, exported profiles a version. Bare join options
  // are new characters and test fixtures already expressed in current XP.
  if (profile.xpCurve == null && (profile.id != null || profile.version != null)) {
    const old = oldCost(level)
    return Math.floor(Math.min(old - 1, profile.xp) * cost / old)
  }
  return Math.min(cost - 1, profile.xp)
}

// First-time quest rewards preserve their share of an on-level bar. A
// visitor helped through a distant chapter cannot skip a chain of ranks.
export const questXP = (p, budget, intendedLevel) =>
  Math.min(xpUntil(p), xpFor(p.level), Math.round(budget * xpFor(intendedLevel) / oldCost(intendedLevel)))

// The combat multiplier applies once. Ease from the original opening pace
// towards ~3x as many on-level encounters per bar in the final ranks.
export function battleXP(level, base) {
  const at = Math.min(MAX_LEVEL - 1, level)
  return Math.round(COMBAT_RATE * base * xpFor(at) / (oldCost(at) * (1 + (at - 1) / 50)))
}

export const talentCap = (level) => 8 + Math.ceil(Math.max(0, level - 25) / 2)
export const milestones = [
  [4, 'Adept', ['Ironbark', 'hp', 28], ['Quiet Mind', 'regen', 1.25]],
  [8, 'Spellbinder', ['Ember Vein', 'power', 6], ['Moonwell', 'mp', 32]],
  [12, 'Invoker', ['Stone Mantle', 'defense', 5], ['Torrent', 'regen', 2]],
  [16, 'Runekeeper', ['Blood Oak', 'hp', 55], ['Starfire', 'power', 9]],
  [20, 'Archmage', ['Deep Current', 'mp', 65], ['Night Ward', 'defense', 7]],
  [25, 'Ascendant', ['The Undying', 'hp', 110], ['Heart of Dawn', 'power', 18]],
  [30, 'Tidecaller', ['Low Water', 'defense', 8], ['Sea Glass', 'mp', 76]],
  [40, 'Harbinger', ['Blood Star', 'power', 22], ['Cold Spring', 'regen', 3]],
  [50, 'Oracle', ['Black Pearl', 'mp', 110], ['Iron Root', 'hp', 150]],
  [60, 'Luminary', ['Pale Sun', 'power', 30], ['Nightfall', 'defense', 10]],
  [70, 'Hierophant', ['Deep Well', 'regen', 5], ['Stone Heart', 'hp', 205]],
  [80, 'Starweaver', ['Ash Mantle', 'defense', 14], ['Skyfire', 'power', 42]],
  [90, 'Worldseer', ['Evergreen', 'hp', 280], ['Storm Eye', 'regen', 7]],
  [100, 'Eternal', ['Last Refuge', 'defense', 22], ['First Light', 'power', 65]],
].map(([level, title, ...options]) => ({
  level,
  title,
  options: options.map(([name, stat, amount]) => ({ name, stat, amount })),
}))
const choices = new Set(milestones.flatMap((_, i) => [`mastery:${i}:1`, `mastery:${i}:2`]))
export const masteryAction = (action) => choices.has(action)
export const rankTitle = (level) =>
  milestones.findLast((m) => level >= m.level)?.title ?? (level > 1 ? 'Apprentice' : 'Initiate')
export const restoreMastery = (level, values) =>
  milestones.map(({ level: min }, i) => (level >= min && [1, 2].includes(values?.[i]) ? values[i] : 0))
export function applyMastery(p) {
  const keys = { power: 'power', hp: 'maxHp', mp: 'maxMp', defense: 'defense', regen: 'mpRegen' }
  for (const [i, n] of p.mastery.entries())
    if (n) {
      const { stat, amount } = milestones[i].options[n - 1]
      p[keys[stat]] += amount
    }
  if (p.pilgrimage[0].phase === 6) p.mpRegen += 1.5
  if (p.pilgrimage[1].phase === 6) p.power += 9
}
export const masteryAvailable = (p) => milestones.some((m, i) => m.level <= p.level && !p.mastery[i])
export function combatXP(p, e) {
  const boss = e.kind === 'warden'
  const base = boss ? (e.cave != null ? 65 + 4 * e.level : 50 + e.level) : 6 + e.level
  // Outlevelled enemies give diminishing returns. Bosses always pay full XP.
  const level = Math.min(p.level, e.level)
  if (boss) return battleXP(level, base)
  const diff = p.level - e.level
  const value = diff > 2 ? Math.max(0.18, 1 - (diff - 2) * 0.12) : 1
  return battleXP(level, base * value * (1 + [0, 0.1, 0.24][e.rank ?? 0]))
}
