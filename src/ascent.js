// The first lessons still let a mage unlock Tempest at the starting camp.
// The cost of the later ranks grows quadratically with experience.
export const MAX_LEVEL = 25
export const xpFor = (level) => 54 + 24 * (level - 1) + 3 * Math.max(0, level - 3) ** 2
export const milestones = [
  [4, 'Adept', ['Ironbark', 'hp', 28], ['Quiet Mind', 'regen', 1.25]],
  [8, 'Spellbinder', ['Ember Vein', 'power', 6], ['Moonwell', 'mp', 32]],
  [12, 'Invoker', ['Stone Mantle', 'defense', 5], ['Torrent', 'regen', 2]],
  [16, 'Runekeeper', ['Blood Oak', 'hp', 55], ['Starfire', 'power', 9]],
  [20, 'Archmage', ['Deep Current', 'mp', 65], ['Night Ward', 'defense', 7]],
  [25, 'Ascendant', ['The Undying', 'hp', 110], ['Heart of Dawn', 'power', 18]],
].map(([level, title, ...options]) => ({
  level,
  title,
  options: options.map(([name, stat, amount]) => ({ name, stat, amount })),
}))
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
  const base = e.kind === 'warden' ? (e.cave != null ? 260 + 16 * e.level : 210) : 23 + 4 * e.level
  // Outlevelled enemies give diminishing returns. Bosses always pay full XP.
  if (e.kind === 'warden') return base
  const diff = p.level - e.level
  const value = diff > 2 ? Math.max(0.18, 1 - (diff - 2) * 0.12) : 1
  return Math.round(base * value * (1 + [0, 0.1, 0.24][e.rank ?? 0]))
}
