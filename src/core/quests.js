// The same quests run in a solo game and in the host's authoritative simulation.
// Villagers stand beside the western stall. Travel arrives at the central merchant.
import { VILLAGES, CASTLES, throne } from '../world/places.js'
import { SITES } from '../world/land.js'
import { hunts } from './almanac.js'
import { relicWeapons, relicArmors } from './relics.js'

export const villagers = VILLAGES.map(({ name: town, x, z }, i) => ({
  town,
  x: x - 4.8,
  z: z + 1.25,
  ...(i
    ? { name: 'Tovan', role: 'Sunforge smith', color: '#ffd86a' }
    : { name: 'Ysra', role: 'Moon archivist', color: '#74e6ff' }),
}))

const shrines = SITES.slice(0, 3)
const foes = ['wraith', 'archer', 'knight']
const thrones = CASTLES.map((_, i) => throne(i))
export const quests = [
  {
    name: 'The Lost Verse',
    speaker: 0,
    start: '“The old abbey bells sang in three voices. Help me hear them again.”',
    end: '“All three voices, clear as the night I took my vows.”',
    task: 'Visit the heart of each seal site, even if its seal is broken.',
    targets: shrines.map((s) => s.name),
    verb: 'Visit',
    slot: 'weapon',
    item: relicWeapons[0],
    gold: 70,
  },
  {
    name: 'Ink of the Fallen',
    speaker: 0,
    start: '“I can read the names the dead forgot. Bring me a trace of each spirit.”',
    end: '“My brother’s name is here. I thought I’d lost it.”',
    task: 'Defeat one of each foe. Your journal gathers their ink.',
    targets: ['Hollow', 'Pale Hunter', 'Ash Knight'],
    verb: 'Slay',
    slot: 'armor',
    item: relicArmors[0],
    gold: 50,
  },
  {
    name: 'A Second Sunrise',
    speaker: 1,
    start: '“One ember won’t light this forge. I need sparks from two great beasts.”',
    end: '“Look there, mage. The first sunrise in this forge in a hundred years.”',
    task: 'Defeat two different world bosses. Find them in World Hunts.',
    targets: hunts.map((h) => h.name),
    required: 2,
    verb: 'Hunt',
    slot: 'weapon',
    item: relicWeapons[1],
    gold: 120,
  },
  {
    name: 'Marks of the Crown',
    speaker: 1,
    start: '“My master stamped his mark on both thrones. Trace it for me.”',
    end: '“He hid the pattern for his last suit of armor in plain sight.”',
    task: 'Stand at each throne. You can leave the crowns in place.',
    targets: CASTLES.map((c) => c.name),
    verb: 'Reach',
    slot: 'armor',
    item: relicArmors[1],
    gold: 90,
  },
]

// Each journal entry stores 0 (unaccepted), -1 (paid) or 1 + a target bitset.
// Crediting a second copy of the same creature or site is a no-op.
export function restoreQuests(saved) {
  return quests.map((q, i) => {
    const n = Array.isArray(saved) && saved[i]
    return Number.isInteger(n) && n >= -1 && n <= 2 ** q.targets.length ? n : 0
  })
}

const nearby = (a, b, d) => Math.hypot(a.x - b.x, a.z - b.z) <= d
export const villagerAt = (p) => villagers.findIndex((n) => nearby(p, n, 3.1))
export function progress(p, i) {
  const q = quests[i]
  const n = p.quests[i]
  const total = q.required ?? q.targets.length
  const marks = q.targets.map((_, j) => n > 0 && !!((n - 1) & (1 << j)))
  const count = n < 0 ? total : marks.filter(Boolean).length
  return { taken: n > 0, paid: n < 0, ready: n > 0 && count >= total, marks, count, total }
}

export function questLabel(p, speaker) {
  const local = quests.flatMap((q, i) => (q.speaker === speaker ? [progress(p, i)] : []))
  const status = local.some((s) => s.ready)
    ? 'Reward'
    : local.every((s) => s.paid)
      ? 'Oaths kept'
      : 'Quests'
  return villagers[speaker].name + ' · ' + status
}

function objective(p, i) {
  const q = quests[i]
  const { count, total, ready, marks } = progress(p, i)
  const { name, town } = villagers[q.speaker]
  if (ready) return 'Return to ' + name + ' in ' + town
  const target = q.required ? 'world bosses' : q.targets[marks.indexOf(false)]
  return `${q.verb} ${target} · ${count} / ${total}`
}

export function activeQuest(p) {
  let index = -1
  for (let i = 0; i < p.quests.length; i++) {
    if (p.quests[i] <= 0) continue
    const { ready } = progress(p, i)
    if (ready) return [quests[i].name, objective(p, i)]
    if (index < 0) index = i
  }
  return index < 0 ? null : [quests[index].name, objective(p, index)]
}

function report(p, i, events, message, type = 'quest') {
  events.push({ type, id: p.id, x: p.x, z: p.z, name: quests[i].name, message })
}

export function questAction(p, i, events, grant) {
  const q = quests[i]
  if (!q) return
  const npc = villagers[q.speaker]
  const say = (text) => report(p, i, events, text, 'notice')
  if (villagerAt(p) !== q.speaker) return say(`Speak with ${npc.name} in ${npc.town}.`)
  const { paid, taken, ready } = progress(p, i)
  if (paid) return say('This oath is already fulfilled.')
  if (!taken) {
    p.quests[i] = 1
    return report(p, i, events, objective(p, i))
  }
  if (!ready) return say(objective(p, i))

  // A prior trade may have supplied the same piece. Pay salvage in that case.
  const tier = 6 + q.speaker
  const owned = p[q.slot + 's'].includes(tier)
  const reward = q.gold + (owned ? 100 : 0)
  p.quests[i] = -1
  if (!owned) grant(p, q.slot, tier, events)
  p.gold = Math.min(1e9, p.gold + reward)
  report(p, i, events, `${owned ? 'Relic salvaged' : q.item.name} · +${reward} gold`)
}

function mark(p, i, j, events) {
  if (j < 0 || p.quests[i] <= 0) return
  const { ready, marks } = progress(p, i)
  if (ready || marks[j]) return
  p.quests[i] += 1 << j
  report(p, i, events, objective(p, i))
}

export function questKill(p, enemy, events) {
  if (p.hp <= 0) return
  if (enemy.hunt != null) mark(p, 2, enemy.hunt, events)
  else mark(p, 1, foes.indexOf(enemy.kind), events)
}

export function questVisit(p, events) {
  if (p.quests[0] > 0)
    mark(
      p,
      0,
      shrines.findIndex((v) => nearby(v, p, 5)),
      events,
    )
  if (p.quests[3] > 0)
    mark(
      p,
      3,
      thrones.findIndex((v) => nearby(v, p, 3.5)),
      events,
    )
}
