export const MAX_LEVEL = 100
export const COMBAT_RATE = 4
// The first 24 steps keep their exact cost so older mages retain all banked XP.
// Beyond the old cap, a cubic term gradually lengthens the final climb.
export const xpFor = (level) =>
  54 + 24 * (level - 1) + 3 * Math.max(0, level - 3) ** 2 + Math.floor(Math.max(0, level - 25) ** 3 / 24)
const total = [0, 0]
for (let i = 1; i < MAX_LEVEL; ++i) total.push(total[i] + xpFor(i))
export const xpUntil = (p, target = MAX_LEVEL) => Math.max(0, total[target] - total[p.level] - p.xp)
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
  if (boss) return COMBAT_RATE * base
  const diff = p.level - e.level
  const value = diff > 2 ? Math.max(0.18, 1 - (diff - 2) * 0.12) : 1
  return Math.round(COMBAT_RATE * base * value * (1 + [0, 0.1, 0.24][e.rank ?? 0]))
}
