import { FALLS, CAVES, caveAt, fallAt, elders } from '../world/caverns.js'
import { questXP } from './ascent.js'
export const springs = FALLS.map(({ x, z }, i) => ({
  x: x - 6,
  z: z - 9,
  name: i ? 'The warm spring' : 'The veil pool',
}))
export const shrines = CAVES.map(({ cx }, i) =>
  [
    [-14, -5],
    [14, -5],
    [0, -31],
  ].map(([x, z], j) => ({
    x: cx + x,
    z,
    name: (i
      ? ['Anvil of dusk', 'Anvil of dawn', 'The first forge']
      : ['Mirror of snow', 'Mirror of rain', 'The deep bell'])[j],
  })),
)
export const chapters = [
  [
    {
      name: 'A River Without a Voice',
      line: 'The river used to repeat the last words spoken beside it. Yesterday I buried my sister. I have yet to hear her name.',
      task: 'Fill Neris’s cup in the pool below Veilfall, then bring it back.',
      xp: 35,
      gold: 24,
    },
    {
      name: 'The Two Mirrors',
      line: 'Look. Snow in the bottom of the cup. Rain on its lip. Far below us, two mirrors keep the seasons apart. Turn both to the light.',
      task: 'Enter the Glass Hollow. Awaken the mirrors in the west and east alcoves.',
      xp: 110,
      gold: 74,
    },
    {
      name: 'The Last Note',
      line: 'The queen hoards every sound that reaches her hall. Only the bell behind her throne can set them free.',
      task: 'Defeat Istriel or reach her chamber during the truce. Ring the deep bell, then return to Neris.',
      xp: 220,
      gold: 148,
    },
  ],
  [
    {
      name: 'Smoke on the Water',
      line: 'A smith knows a fire by the colour of the sparks. That river has the colour of my old furnace. Bring me a sample, before it boils.',
      task: 'Gather water in the warm spring beneath Wyrmwater. Return to Thane.',
      xp: 42,
      gold: 30,
    },
    {
      name: 'The Sunken Smiths',
      line: 'I made two anvils for my sons. One worked until sunset, one until dawn. Strike each anvil once. Let the boys know their father is still here.',
      task: 'Cross Cinderdeep and strike the anvils in the west and east alcoves.',
      xp: 240,
      gold: 128,
    },
    {
      name: 'A Crown of Cinders',
      line: 'The king forged his crown from the names of the smiths he drowned. Scatter its embers and I can call my sons home.',
      task: 'Defeat Veyrath or reach his hall during the truce. Quench the first forge and return to Thane.',
      xp: 460,
      gold: 310,
    },
  ],
]
export const chapterIndex = (phase) => (phase < 3 ? 0 : phase === 3 ? 1 : 2)
export const pilgrimageXP = (p, i, chapter) => questXP(p, chapters[i][chapter].xp, CAVES[i].level + chapter)
export const boons = ['River’s Grace · +1.5 mana per second', 'Forgeheart · +9 spell power']
export function restorePilgrimage(raw) {
  return CAVES.map((_, i) => {
    const q = raw?.[i]
    const phase = Number.isInteger(q?.phase) && q.phase >= 0 && q.phase <= 6 ? q.phase : 0
    const mask = phase < 3 ? 0 : phase === 3 ? ([1, 2].includes(q.mask) ? q.mask : 0) : phase === 4 ? 3 : 7
    return { phase, mask }
  })
}
const near = (p, n, d = 3.35) => Math.hypot(n.x - p.x, n.z - p.z) <= d
export const elderAt = (p) => elders.findIndex((e) => near(p, e, 3.8))
export const gateAt = (p) => CAVES.findIndex((e) => near(p, e, 3))
export const validPilgrimage = (action) =>
  typeof action === 'string' && /^(grotto:[01]|pledge:[01]|draw:[01]|awaken:[01]:[0-2])$/.test(action)
export function nextStep(p, i, w) {
  const q = p.pilgrimage[i],
    c = CAVES[i]
  switch (q.phase) {
    case 0:
    case 2:
    case 5:
      return { target: elders[i], hint: (q.phase ? 'Return to ' : 'Meet ') + elders[i].name }
    case 1:
      return { target: springs[i], hint: 'Gather water below the falls' }
    case 3: {
      const next = shrines[i][q.mask === 1 ? 1 : 0]
      return { target: next, hint: next.name + ' · ' + (q.mask ? 1 : 0) + ' / 2' }
    }
    case 4:
      return {
        target: shrines[i][2],
        hint: w.caveReturn[i] > w.time ? shrines[i][2].name : 'Defeat ' + c.boss.split(',')[0],
      }
    default:
      return { hint: 'Blessing earned' }
  }
}
export function localQuest(p, w) {
  const c = caveAt(p.x),
    i = c >= 0 ? c : fallAt(p)
  if (i < 0) return null
  const { phase } = p.pilgrimage[i]
  let hint = nextStep(p, i, w).hint
  if (c >= 0 && [0, 1, 2, 5].includes(phase)) hint = 'South exit · ' + hint
  if (c < 0 && (phase === 3 || phase === 4)) hint = 'Enter ' + CAVES[i].name
  if (phase === 6)
    hint =
      c < 0
        ? boons[i]
        : w.caveReturn[i] > w.time
          ? 'Guardian returns in ' + Math.ceil(w.caveReturn[i] - w.time) + 's'
          : 'Defeat the guardian'
  return [
    phase === 6 ? (c >= 0 ? CAVES[i].name : FALLS[i].name) : chapters[i][chapterIndex(phase)].name,
    hint,
  ]
}
export function riverInteraction(p) {
  const i = elderAt(p)
  if (i >= 0) return ['elder', 'Talk to ' + elders[i].name]
  const gate = gateAt(p)
  if (gate >= 0) return ['grotto:' + gate, 'Enter ' + CAVES[gate].name]
  const f = springs.findIndex((s, j) => p.pilgrimage[j].phase === 1 && near(p, s, 2.8))
  if (f >= 0) return ['draw:' + f, 'Gather water']
  const c = caveAt(p.x)
  if (c >= 0) {
    const q = p.pilgrimage[c]
    const j = shrines[c].findIndex((s, n) => near(p, s) && !(q.mask & (1 << n)))
    if (j >= 0) {
      if ((q.phase === 3 && j < 2) || (q.phase === 4 && j === 2))
        return [
          'awaken:' + c + ':' + j,
          (j === 2 ? (c ? 'Quench ' : 'Ring ') : c ? 'Strike ' : 'Turn ') + shrines[c][j].name,
        ]
      if (q.phase < 3) return ['pilgrims', 'Seek ' + elders[c].name]
    }
  }
  return null
}
export function pilgrimage(w, p, action, events, gainXP, stats) {
  const [verb, id, step] = action.split(':'),
    i = Number(id),
    j = Number(step)
  const q = p.pilgrimage[i],
    index = chapterIndex(q.phase),
    chapter = chapters[i][index]
  const tell = (message, type = 'quest') =>
    events.push({ type, x: p.x, z: p.z, id: p.id, name: chapter.name, message })
  const reward = () => {
    p.gold = Math.min(1e9, p.gold + chapter.gold)
    const earned = pilgrimageXP(p, i, index)
    if (earned) gainXP(p, earned, events)
    const bonus = earned ? ' · +' + earned + ' XP' : ''
    tell(
      '+' +
        chapter.gold +
        ' gold' +
        bonus +
        ' · ' +
        (q.phase === 6 ? boons[i] : q.phase === 4 ? chapters[i][2].name : 'Next · ' + chapters[i][1].name),
    )
  }
  if (verb === 'pledge') {
    if (elderAt(p) !== i) return tell('Stand beside ' + elders[i].name + '.', 'notice')
    if (q.phase === 0) {
      q.phase = 1
      return tell(chapter.task)
    }
    if (q.phase === 2) {
      q.phase = 3
      return reward()
    }
    if (q.phase === 5) {
      q.phase = 6
      stats(p)
      return reward()
    }
    return
  }
  if (verb === 'draw' && q.phase === 1 && near(p, springs[i], 2.8)) {
    q.phase = 2
    return tell('Water gathered · Return to ' + elders[i].name)
  }
  if (verb !== 'awaken' || !near(p, shrines[i][j]) || q.mask & (1 << j)) return
  if (j < 2 && q.phase === 3) {
    q.mask |= 1 << j
    if (q.mask === 3) {
      q.phase = 4
      return reward()
    }
    return tell('One answered · ' + nextStep(p, i, w).hint)
  }
  if (j === 2 && q.phase === 4) {
    if (w.caveReturn[i] <= w.time) return tell('The guardian still holds this hall.', 'notice')
    q.mask = 7
    q.phase = 5
    tell('The curse is broken. Return to ' + elders[i].name + '.')
  }
}
