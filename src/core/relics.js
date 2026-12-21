export const relicWeapons = [
  {
    name: 'Moonbranch',
    bonus: 27,
    description: 'Arc Bolt fires two extra shards at 40% power each.',
  },
  {
    name: 'Dawnspike',
    bonus: 40,
    description: 'Tempest sends eight bolts out from you at 50% power each.',
  },
]
export const relicArmors = [
  { name: 'Tideweave', bonus: 11, description: 'Blink heals 15% of your maximum health.' },
  { name: 'Sunward', bonus: 15, description: 'Frost Nova blocks damage for 1.5 seconds.' },
]

// Relic shots use the same simulation as Arc Bolt, including cover, shattering,
// damage modifiers and co-op visibility. They cannot trigger another cast.
export function relicCast(p, i, events, shoot, dir, power, hue, style) {
  function shard(angle, fraction, tint) {
    const x = dir.x * Math.cos(angle) - dir.z * Math.sin(angle)
    const z = dir.z * Math.cos(angle) + dir.x * Math.sin(angle)
    shoot('arcane', { x, z }, 26, 15, power * fraction, hue || tint, style)
  }
  if (p.weapon === 6 && i === 0) {
    shard(-0.2, 0.4, 5)
    shard(0.2, 0.4, 5)
  }
  if (p.weapon === 7 && i === 4) {
    for (let j = 0; j < 8; j++) shard((Math.PI * j) / 4, 0.5, 2)
  }
  if (p.armor === 6 && i === 3 && p.hp < p.maxHp) {
    const value = Math.min(Math.ceil(p.maxHp * 0.15), p.maxHp - p.hp)
    p.hp += value
    events.push({ type: 'potion', id: p.id, x: p.x, z: p.z, value, relic: 'Tideweave' })
  }
  if (p.armor === 7 && i === 2) p.safe = Math.max(p.safe, 1.5)
}
