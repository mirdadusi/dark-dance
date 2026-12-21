// City stories use independent, per-mage progress. The server and solo game
// derive every interaction from the same world coordinates and quest state.
import { BUILDINGS } from './houses.js'
import { VILLAGES, WILDS, regionAt, wingPoint, interiorAt } from './places.js'
import { scrolls } from '../core/rewards.js'

export const speakers = [
  ['Sister Elian', 'sister', 'Keeper of the vigil', -2.2, 10],
  ['Soren', 'astronomer', 'Court astronomer', -2.5, 6],
  ['Calder', 'innkeeper', 'Keeper of the Lantern', -2.2, -1],
  ['Iona', 'chronicler', 'Archivist of the missing', -2.2, -1],
  ['Linnet', 'weaver', 'Master of the looms', -2.2, -1],
  ['Bram', 'armorer', 'Brass founder', -2.2, -1],
].map(([name, kind, role, dx, z], building) => {
  const b = BUILDINGS[building]
  return { name, kind, role, x: b.cx + dx, z, building, color: b.color, town: VILLAGES[b.town].name }
})

export const storyProps = [
  [
    ['West shrine', 'Light', -16, -4],
    ['East shrine', 'Light', 16, -4],
    ['High altar', 'Light', 0, -14],
  ],
  [
    ['Star chart', 'Read', -10, 0],
    ['Prism', 'Align', 10, 0],
    ['Telescope', 'Focus', 0, -10],
  ],
].flatMap((set, building) =>
  set.map(([name, verb, dx, z], index) => ({
    name,
    verb,
    building,
    index,
    x: BUILDINGS[building].cx + dx,
    z,
  })),
)

const rubbings = ['West ward', 'East ward'].map((name, side) => ({ name, ...wingPoint(1, side) }))

export const stories = [
  {
    name: 'A Light for the Lost',
    opening:
      'I promised a candle for every boat that failed to come home. Three boats are still out there. Will you light the last three with me?',
    waiting: 'The wax is cold. Warm it between your hands first. It will catch.',
    ready: 'For a moment I thought I saw three sails in the candlelight. Did you, too?',
    end: 'The river has carried those lights all the way to the sea. They know the way home now.',
    task: 'Light a candle at both side shrines and at the high altar. Visit them in any order.',
    targets: storyProps.filter((o) => o.building === 0).map((o) => o.name),
    clues: [
      'A little boat takes shape in the wax.',
      'You hear oars in the dark.',
      'The stone fills with reflected light.',
    ],
    topic: 'Who was Saint Orra?',
    answer:
      'Our ferryman. When the bridge fell, Orra took the old and the sick across in a wash tub. We made her a saint. She would have preferred a better boat.',
    gold: 38,
    xp: 30,
    slot: 'potion',
    tier: 0,
  },
  {
    name: 'The Uncounted Star',
    opening:
      'I drew every light in this sky. Last night a new one appeared, just below the crown. The glass shakes too much in my hands. Will you look?',
    waiting: 'Chart, prism, telescope. The order matters. I learned that at the cost of one eyebrow.',
    ready: 'A row of warm windows in the sky? Then the glass is bending the light of a town.',
    end: 'I have marked that town on the chart. Tomorrow we start looking for the road.',
    task: 'Study the chart to the west, align the eastern prism, then focus the northern telescope.',
    targets: storyProps.filter((o) => o.building === 1).map((o) => o.name),
    ordered: true,
    clues: [
      'The chart points to the eastern prism.',
      'A thread of blue reaches the telescope.',
      'You see windows lit against the dark.',
    ],
    topic: 'Why leave a blank in the chart?',
    answer:
      'That was my mother’s rule. If you fill all the paper, where will you put the thing you never expected to find?',
    gold: 44,
    xp: 36,
    slot: 'scroll',
    tier: 1,
  },
  {
    name: 'A Place at the Table',
    opening:
      'My sister Linnet won’t set foot in this inn. We fought over our mother’s last page of recipes. Take it to her. I can make the soup from memory.',
    waiting:
      'You’ll find her at the Silk House in Alderwick. She used to draw flowers down the edge of that page.',
    ready: 'She sent back a napkin? And she stitched two places on it?',
    end: 'Two bowls, then. I had better find the good spoons.',
    task: 'Give Linnet the recipe at the Silk House in Alderwick. Bring her reply back to Calder.',
    targets: ['Linnet · The Silk House'],
    deliveries: [
      {
        to: 4,
        button: 'Give Calder’s recipe',
        reply: 'He kept the page all this time? Here, take him this napkin. Tell him I’m coming for supper.',
      },
    ],
    topic: 'What’s in the soup?',
    answer:
      'Barley, mushrooms and the heel of a smoked ham. If you ask Linnet she’ll insist on nettles. If you ask me, she’s right.',
    gold: 58,
    xp: 42,
    slot: 'scroll',
    tier: 0,
  },
  {
    name: 'The Names in the Bark',
    opening:
      'The Hollowpine patrols nail their warrants to living trees. My son’s name is on one. Find the knight and hunter who signed it. Bring me their seals.',
    waiting:
      'Look west, among the pines. The knight carries a red seal. The hunter keeps a black one on his bow.',
    ready: 'Give them here. A little wax, a steady hand, and this order of pardon is ready for the road.',
    end: 'I made a pardon for every name on that tree. It took me all night.',
    task: 'Defeat a Thorn Guard and a Briar Hunter in Hollowpine. Search north or southeast of the waystone.',
    targets: ['Thorn Guard', 'Briar Hunter'],
    gold: 108,
    xp: 100,
    slot: 'scroll',
    tier: 2,
    topic: 'Who taught you to copy seals?',
    answer:
      'The same man who taught me to spot a forgery. Sometimes I miss being his apprentice. He still checks my work, even from a prison cell.',
  },
  {
    name: 'A Hem of Silver',
    opening:
      'This shroud bears the names of the drowned. Two lines are still bare. Could you ask the people who kept the records in Rookhaven?',
    waiting:
      'Elian kept the ferry ledger. Iona has the roll of apprentices. I’ve left enough thread for two long names.',
    ready: 'Orra Vale and Jory Reed. Two short names, after all.',
    end: 'There. No one will have to guess who lies beneath this stone.',
    task: 'Ask Sister Elian and Iona in Rookhaven for the missing names.',
    targets: ['Sister Elian · Cathedral', 'Iona · Scriptorium'],
    deliveries: [
      {
        to: 0,
        button: 'Ask about the ferry ledger',
        reply: 'The last entry reads Orra Vale. I still have her fare tucked into the fold.',
      },
      {
        to: 3,
        button: 'Ask about the apprentices',
        reply: 'Jory Reed. He was the only apprentice who could sharpen a quill left-handed.',
      },
    ],
    topic: 'How do you make silver thread?',
    answer:
      'I beat a coin until it lets the light through. Then I cut it in one long spiral and wind it around the silk. One coin buys a hundred names.',
    gold: 84,
    xp: 68,
    slot: 'scroll',
    tier: 1,
  },
  {
    name: 'The Founders’ Marks',
    opening:
      'My father cast both ward rings in Embervault. He split the mould in two so the lord below could never copy it. I need an impression of each half.',
    waiting: 'Use the charcoal on the scored side of the brass. The pattern shows up even on a cold ring.',
    ready: 'Those two patterns fit together perfectly. Do you see the little bird inside the lock?',
    end: 'Father left a way to open the wards from the inside. Clever old bird.',
    task: 'Stand in each of Embervault’s two ward circles to take a rubbing. Spent circles work, too.',
    targets: rubbings.map((o) => o.name),
    topic: 'Why did your father hide a bird?',
    answer:
      'The foundry kept a jackdaw. She could undo any latch they gave her. Father always said she was the best locksmith he ever met.',
    gold: 132,
    xp: 116,
    slot: 'scroll',
    tier: 2,
  },
]

// 0 = unopened, -1 = claimed, otherwise one plus the objective bitset.
// Preserve the old oaths by keeping these six slots separate from p.quests.
export function restoreStories(saved) {
  return stories.map((q, i) => {
    const value = Array.isArray(saved) ? saved[i] : 0
    if (!Number.isInteger(value) || value < -1 || value > 1 << q.targets.length) return 0
    // Ordered objectives may only have a contiguous prefix of completed steps.
    if (q.ordered && value > 0 && value & (value - 1)) return 0
    return value
  })
}

export function storyMask(p, i) {
  const v = p?.stories?.[i] ?? 0
  return v === -1 ? (1 << stories[i].targets.length) - 1 : Math.max(0, v - 1)
}

export function storyProgress(p, i) {
  const value = p.stories?.[i] ?? 0
  const mask = storyMask(p, i)
  const marks = stories[i].targets.map((_, j) => Boolean(mask & (1 << j)))
  const total = marks.length,
    count = marks.filter(Boolean).length
  return { taken: value > 0, paid: value === -1, ready: value > 0 && count === total, marks, count, total }
}

const near = (p, n, range) => Math.hypot(n.x - p.x, n.z - p.z) <= range
export const speakerAt = (p) => speakers.findIndex((n) => near(p, n, 3.4))
export function speakerLabel(p, i) {
  const { ready, paid, taken } = storyProgress(p, i)
  const status = ready
    ? 'Reward'
    : deliveriesFor(p, i).some((d) => !d.given)
      ? 'Delivery'
      : paid
        ? speakers[i].role
        : taken
          ? 'Talk'
          : 'Quest'
  return speakers[i].name + ' · ' + status
}

export function deliveriesFor(p, speaker) {
  return stories.flatMap((story, i) =>
    (story.deliveries || []).flatMap((delivery, j) => {
      if (delivery.to !== speaker || !(p.stories?.[i] > 0)) return []
      return [{ ...delivery, story: i, given: Boolean(storyMask(p, i) & (1 << j)) }]
    }),
  )
}

// On-screen directions and the map use the same positions as interaction.
export function storyTargets(p, i) {
  const { taken, paid, ready, marks } = storyProgress(p, i)
  if (paid) return []
  if (!taken || ready) return [speakers[i]]
  const { deliveries, ordered } = stories[i]
  if (deliveries) return deliveries.flatMap((d, j) => (marks[j] ? [] : [speakers[d.to]]))
  if (i === 3) return [WILDS[1]]
  if (i === 5) return rubbings.filter((_, j) => !marks[j])
  const objects = storyProps.filter((o) => o.building === i && !marks[o.index])
  return ordered ? objects.slice(0, 1) : objects
}

export function storyInteraction(p) {
  const i = speakerAt(p)
  if (i >= 0) return ['dialogue', 'Talk to ' + speakers[i].name]
  const prop = storyProps.find(
    (o) => p.stories?.[o.building] > 0 && !(storyMask(p, o.building) & (1 << o.index)) && near(p, o, 3.5),
  )
  if (prop) return [`study:${prop.building}:${prop.index}`, prop.verb + ' the ' + prop.name.toLowerCase()]
  return null
}

function hint(p, i) {
  const { ready, marks, count, total } = storyProgress(p, i)
  if (ready) return 'Return to ' + speakers[i].name
  // When either handover can come first, point to the resident in this room.
  const room = interiorAt(p.x)
  const here = stories[i].deliveries?.findIndex((d, j) => !marks[j] && interiorAt(speakers[d.to].x) === room)
  const j = here >= 0 ? here : marks.indexOf(false)
  const target = stories[i].targets[j]
  const label = i === 3 ? target + ' · Hollowpine' : i === 5 ? target + ' · Embervault' : target
  return `${label} · ${count} / ${total}`
}

export function activeStory(p) {
  const active = []
  for (let i = 0; i < stories.length; i++) if (p.stories?.[i] > 0) active.push(i)
  if (!active.length) return null
  const speaker = speakerAt(p)
  const delivery = speaker >= 0 ? deliveriesFor(p, speaker).find((d) => !d.given) : null
  const room = interiorAt(p.x)
  const local = active.find((i) =>
    storyTargets(p, i).some((n) => (room >= 0 ? interiorAt(n.x) === room : near(p, n, 40))),
  )
  const i =
    delivery?.story ??
    local ??
    (active.includes(speaker) ? speaker : (active.find((i) => storyProgress(p, i).ready) ?? active[0]))
  return [stories[i].name, hint(p, i)]
}

function report(p, i, events, message, type = 'quest') {
  events.push({ type, id: p.id, x: p.x, z: p.z, name: stories[i].name, message })
}

function mark(p, i, j, events) {
  if (!(p.stories[i] > 0) || j < 0 || j >= stories[i].targets.length) return
  const { marks, count } = storyProgress(p, i)
  if (marks[j]) return
  const q = stories[i]
  if (q.ordered && count !== j) return report(p, i, events, 'Next stop · ' + q.targets[count], 'notice')
  p.stories[i] += 1 << j
  const clue = q.clues?.[j]
  report(p, i, events, (clue ? clue + '  ' : '') + hint(p, i))
}

export const validStoryAction = (action) =>
  typeof action === 'string' && /^(story:[0-5]|study:[01]:[0-2]|deliver:[24])$/.test(action)

export function storyAction(p, action, events, grant, gainXP) {
  if (!validStoryAction(action) || p.hp <= 0) return
  const [verb, id, step] = action.split(':')
  const i = Number(id),
    q = stories[i]
  const say = (message) => report(p, i, events, message, 'notice')
  const who = speakerAt(p)
  if (verb === 'study') {
    const prop = storyProps.find((o) => o.building === i && o.index === Number(step))
    if (!near(p, prop, 3.5)) return say('Move closer to the ' + prop.name.toLowerCase() + '.')
    return mark(p, i, prop.index, events)
  }
  if (verb === 'deliver') {
    const j = q.deliveries.findIndex((d) => d.to === who)
    if (j < 0) return say('Speak to the person listed in your journal.')
    return mark(p, i, j, events)
  }
  const n = speakers[i]
  if (who !== i) return say('Speak with ' + n.name + ' in ' + n.town + '.')
  const { paid, taken, ready } = storyProgress(p, i)
  if (paid) return say('You’ve already received this reward.')
  if (!taken) {
    p.stories[i] = 1
    return report(p, i, events, hint(p, i))
  }
  if (!ready) return say(hint(p, i))
  p.stories[i] = -1
  const space = grant(p, q.slot, q.tier, events)
  const name = q.slot === 'potion' ? 'Healing Potion' : scrolls[q.tier].name
  const gold = q.gold + (space ? 0 : 20)
  p.gold = Math.min(1e9, p.gold + gold)
  const { level, xp } = p
  gainXP(p, q.xp, events)
  const experience = p.level === level && p.xp === xp ? '' : ` · +${q.xp} XP`
  report(p, i, events, `${space ? name : 'Full stack · extra gold'} · +${gold} gold${experience}`)
}

export function storyKill(p, e, events) {
  if (p.hp <= 0 || !(p.stories[3] > 0)) return
  const source = e.home || e
  if (regionAt(source.x, source.z) !== WILDS[1].name) return
  mark(p, 3, ['knight', 'archer'].indexOf(e.kind), events)
}

export function storyVisit(p, events) {
  if (p.hp <= 0 || !(p.stories[5] > 0)) return
  const j = rubbings.findIndex((o) => near(p, o, 4))
  if (j >= 0) mark(p, 5, j, events)
}
