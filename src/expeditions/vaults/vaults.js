import { ROOMS, interiorAt } from '../../world/places.js'
import { BUILDINGS } from '../../world/houses.js'
import { questXP } from '../../core/ascent.js'

// A quest belongs to the mage. The battle at the bottom of the stairs is
// shared. The two cells give different, mutually exclusive endings.
export const vaults = [
  {
    room: 0,
    name: 'The Traitor’s Standard',
    level: 8,
    boss: 'Sir Halven the Forsworn',
    story:
      'The king hanged his standard-bearer for opening the gate. A name scratched into a shield tells a different story.',
    order: [0, 2, 1, 3],
    steps: [
      'Read the scarred shield',
      'Find the traitor’s pay',
      'Read the royal warrant',
      'Raise Halven’s banner',
    ],
    choice: ['Free the standard-bearer', 'Take the usurper’s blade'],
    endings: ['The innocent return to their banners.', 'The blade answers to you.'],
  },
  {
    room: 1,
    name: 'A Debt of Sunlight',
    level: 13,
    boss: 'Aster, Keeper of Noon',
    story:
      'The archivist recorded an extra hour of daylight every winter. Below the keep, the stolen hours still burn.',
    order: [1, 3, 2, 0],
    steps: ['Open the sun ledger', 'Wind the golden dial', 'Weigh the tribute', 'Reforge the clock hand'],
    choice: ['Give back the lost hours', 'Bind the fire to your staff'],
    endings: ['Night falls at its proper hour.', 'Your staff smolders in the dark.'],
  },
  {
    room: 4,
    name: 'The Choir Below',
    level: 5,
    boss: 'The Voiceless Cantor',
    story:
      'A hymn rises from an empty crypt. Saint Orra’s last chorister hid the names of the buried in four fragments of music.',
    order: [0, 1, 3, 2],
    steps: [
      'Unfold the choir stole',
      'Decipher the hymn',
      'Sound the tuning fork',
      'Recover the silver bell',
    ],
    choice: ['Release the lost choir', 'Keep the forbidden verse'],
    endings: ['The choir sings one last amen.', 'You alone can hear the hidden verse.'],
  },
].map((v, i) => {
  const b = ROOMS[v.room]
  const cathedral = b === BUILDINGS[0]
  const locations = [
    [cathedral ? 'Vestry' : 'Armory', cathedral ? -27 : -25, cathedral ? -4 : 0],
    ['Library', cathedral ? 27 : 25, cathedral ? -4 : 0],
    ['Treasury', -26, -30],
    ['Reliquary', 26, -30],
    ['Hall of Oaths', 0, -30],
    ['Undercroft', 0, -70],
    ['Mercy', -27, -70],
    ['Power', 27, -70],
  ]
  return {
    ...v,
    i,
    site: b.name,
    color: b.color,
    places: locations.map(([name, dx, z], slot) => ({
      name,
      x: b.cx + dx,
      z,
      slot,
      range: 1.65,
    })),
  }
})
export const vaultAt = (p) => {
  const room = interiorAt(p.x)
  return vaults.find((v) => v.room === room)
}
export const restoreVows = (list) =>
  vaults.map((_, i) => (Number.isInteger(list?.[i]) && list[i] >= 0 && list[i] <= 10 ? list[i] : 0))
export function applyVows(p) {
  for (const stage of p.vows) {
    if (stage === 9) p.maxHp += 15
    if (stage === 10) p.power += 3
  }
}
export const vaultBoss = (w, v) => w.enemies.find((e) => e.vault === v.i && e.kind === 'warden' && e.hp > 0)
export function vaultTask(w, p, v) {
  const stage = p.vows?.[v.i] ?? 0
  if (stage >= 9)
    return { slots: [], text: v.endings[stage - 9], reward: stage === 9 ? '+15 health' : '+3 spell power' }
  if (stage < 4) return { slots: [v.order[stage]], text: v.steps[stage] }
  if (stage === 4 || (stage === 5 && !vaultBoss(w, v))) return { slots: [4], text: 'Awaken the guardian' }
  if (stage === 5) return { slots: [5], text: 'Defeat ' + v.boss }
  if (stage === 6) return { slots: [6, 7], text: 'Choose mercy or power' }
  return { slots: [4], text: 'Seal your oath' }
}
export function vaultInteraction(w, p) {
  const v = vaultAt(p)
  if (!v) return
  const task = vaultTask(w, p, v)
  for (const slot of task.slots) {
    if (slot === 5) continue
    const a = v.places[slot]
    if (Math.hypot(p.x - a.x, p.z - a.z) > 2.7) continue
    const label =
      slot < 6
        ? task.text
        : v.choice[slot - 6] + (slot === 6 ? ' · +15 health' : ' · +3 spell power') + ' · Permanent'
    return ['vow:' + slot, label]
  }
}
export const vaultXP = (p, v) => questXP(p, v.level * 42, v.level)

export function vaultAction(w, p, slot, events, spawn, gainXP, stats) {
  const v = vaultAt(p)
  if (!v || vaultInteraction(w, p)?.[0] !== 'vow:' + slot || p.hp <= 0) return
  const stage = p.vows[v.i]
  let earned = 0
  if (stage === 6) p.vows[v.i] = slot + 1
  else if (stage >= 7) {
    p.vows[v.i] = stage + 2
    p.gold = Math.min(1e9, p.gold + v.level * 28)
    stats(p)
    if (stage === 7) p.hp += 15
    earned = vaultXP(p, v)
    if (earned) gainXP(p, earned, events)
  } else if (slot === 4) {
    if (!vaultBoss(w, v)) {
      const { x, z } = v.places[5]
      // Clean up any summons from the last battle before the next ritual.
      w.enemies = w.enemies.filter((e) => e.vault !== v.i)
      const boss = spawn(w, 'warden', x, z, v.level)
      boss.name = v.boss
      boss.vault = v.i
      boss.yaw = 0
      boss.hp = boss.maxHp = Math.round(boss.maxHp * (1.12 + v.i * 0.09))
      for (const side of [-1, 1]) {
        const sentinel = spawn(w, side === 1 ? 'archer' : 'knight', x + side * 7, z + 5, v.level - 2)
        sentinel.name = ['Oathbreaker', 'Solar Guard', 'Bell Ringer'][v.i]
        sentinel.vault = v.i
      }
    }
    p.vows[v.i] = 5
  } else p.vows[v.i]++
  const task = vaultTask(w, p, v)
  const message = task.reward
    ? task.reward + ' · +' + v.level * 28 + ' gold' + (earned ? ' · +' + earned + ' XP' : '')
    : v.places[task.slots[0]].name + ' · ' + task.text
  events.push({ type: 'quest', id: p.id, x: p.x, z: p.z, name: v.name, message })
}
export function vaultDefeat(w, e, events, award) {
  const v = vaults[e.vault]
  for (const p of Object.values(w.players)) {
    if (p.hp <= 0 || interiorAt(p.x) !== v.room || Math.hypot(p.x - e.x, p.z - e.z) > 26) continue
    award(w, p, e, events)
    if (e.kind === 'warden' && p.vows[v.i] === 5) {
      p.vows[v.i] = 6
      events.push({
        type: 'quest',
        id: p.id,
        x: p.x,
        z: p.z,
        name: v.name,
        message: 'Choose one cell · Mercy to the west or Power to the east.',
      })
    }
  }
}
// Alternating attacks keep a safe lane between the spokes. Each court has
// its own rhythm and orientation relative to the mage.
export function vaultVolley(w, e, power, shoot) {
  const n = [8, 7, 12][e.vault]
  for (let i = 0; i < n; i++) {
    const angle = e.yaw + (e.vault === 1 ? (i - 3) * 0.255 : (i * Math.PI * 2) / n + e.attacks * 0.19)
    shoot(
      w,
      e,
      'shadow',
      { x: Math.sin(angle), z: Math.cos(angle) },
      e.vault === 1 ? 11 : 7,
      21,
      power * 0.57,
      [2, 3, 1][e.vault],
    )
  }
}
