// Server and all clients use the same costs, unlocks, progression and cooldowns.
export const rites = [
  [
    'fire',
    'Pyromancer',
    '#ff7629',
    '☄',
    'Meteor Choir',
    'Rain three meteors on the nearest foe. Each explodes in a five-step circle.',
    'Cinderheart',
    '+8 spell power',
    'Burning Sky',
    'Two more meteors',
    'Inferno',
    'Wider impacts',
    'Sunfall',
    '+50% impact damage',
  ],
  [
    'ice',
    'Cryomancer',
    '#7be6ff',
    '❄',
    'Winter Crown',
    'Shatter the ground around you. Freeze enemies for 4s and interrupt their attacks.',
    'Ice Veil',
    '+7 armor',
    'Permafrost',
    '2s longer freeze',
    'Polar Night',
    'Wider frost ring',
    'Glacier',
    '3s of protection',
  ],
  [
    'death',
    'Necromancer',
    '#67fac6',
    '☠',
    'Pale Host',
    'Summon a pair of revenants to hunt nearby foes with six waves of ghost bolts.',
    'Soul Well',
    '+2 mana per second',
    'Undying',
    'Three more waves',
    'Spirit Feast',
    'Heal on each wave',
    'Grave Pact',
    '+50% bolt damage',
  ],
  [
    'storm',
    'Stormcaller',
    '#b392ff',
    'ϟ',
    'Forked Heaven',
    'Chain lightning between up to five foes, starting at the nearest.',
    'Conductance',
    '+32 mana',
    'High Voltage',
    '+2 chain targets',
    'Thunderclap',
    'Stun each target',
    'Lightning Rod',
    '+50% strike damage',
  ],
  [
    'blood',
    'Blood Mage',
    '#ff4566',
    '♢',
    'Crimson Pact',
    'Spend 12% of max health. Drain life from foes around you, healing up to 45% of max health.',
    'Vital Flame',
    '+60 health',
    'Red Tithe',
    'Halve health cost',
    'Sanguine Star',
    'Wider drain radius',
    'Soul Thirst',
    '+50% drain damage',
  ],
  [
    'time',
    'Chronomancer',
    '#ffca65',
    '⌛',
    'Borrowed Hour',
    'Halt nearby enemies for 3s, reset regular spell cooldowns and recover 40 mana.',
    'Sands of Time',
    '+2 mana per second',
    'Stillness',
    '2s longer time stop',
    'Second Sight',
    'Recover full mana',
    'Reprise',
    '3s of protection',
  ],
].map(([key, title, color, icon, name, description, ...perks], index) => ({
  key,
  index,
  title,
  color,
  icon,
  name,
  description,
  perks: [0, 1, 2, 3].map((i) => [perks[i * 2], perks[i * 2 + 1]]),
}))
export const riteOf = (p) => rites.find((r) => r.key === p?.school)
export const schoolLevel = 10
export const unlocks = [14, 20]
export const fee = 500
export const signatureCost = 45
export const signatureTime = 22
export function schooling(level, profile) {
  const school = level >= schoolLevel ? riteOf(profile)?.key || '' : ''
  const branches = rites.map((_, i) =>
    unlocks.map((min, j) => {
      const rank = profile?.branches?.[i]?.[j]
      return level >= min && [1, 2].includes(rank) ? rank : 0
    }),
  )
  return { school, branches }
}
export function schoolStats(p) {
  const r = riteOf(p)
  if (!r || p.branches[r.index][0] !== 1) return
  const [stat, n] = [
    ['power', 8],
    ['defense', 7],
    ['mpRegen', 2],
    ['maxMp', 32],
    ['maxHp', 60],
    ['mpRegen', 2],
  ][r.index]
  p[stat] += n
}
// Older clients send unqualified actions. New clients include the school they
// were viewing so a second free tap cannot become a paid change in flight.
export const isRite = (s) => /^(school:[0-5](?::(none|[0-5]))?|branch:[01]:[12](?::[0-5])?|ultimate)$/.test(s)
export function trainingAction(p, action) {
  return action + ':' + (riteOf(p)?.index ?? 'none')
}
// The first school is free anywhere. Only changing an existing school
// checks the waystone and gold, never learning a gift.
export function trainingLock(p) {
  if (p.level < schoolLevel) return 'level'
  if (p.combat > 0) return 'combat'
  if (p.echo) return 'spell'
}
export function train(p, action, stats, events, notice, resting) {
  if (trainingLock(p)) return notice('Learn magic outside combat from level 10.')
  const [verb, k, val, school] = action.split(':'),
    i = Number(k)
  const old = riteOf(p),
    health = p.maxHp,
    mana = p.maxMp
  const expected = verb === 'school' ? val : school
  if (expected !== undefined && expected !== String(old?.index ?? 'none')) return
  let name
  if (verb === 'school') {
    if (old === rites[i]) return
    if (old && (!resting || p.gold < fee)) return notice('Changing schools costs 500 gold at a waystone.')
    if (old) p.gold -= fee
    p.school = rites[i].key
    name = rites[i].title
  } else {
    if (!old || p.level < unlocks[i] || p.branches[old.index][i]) return
    p.branches[old.index][i] = Number(val)
    name = old.perks[2 * i + Number(val) - 1][0]
  }
  stats(p)
  p.hp = Math.max(1, p.hp + p.maxHp - health)
  p.mp = Math.max(0, p.mp + p.maxMp - mana)
  events.push({
    type: 'quest',
    x: p.x,
    z: p.z,
    id: p.id,
    name,
    message: riteOf(p).name + ' · Press X or tap the sigil.',
  })
}
