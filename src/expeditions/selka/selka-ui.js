import { reeds, selkaZone, selkaRegion, waterPhase, flooded, SURGE_SECONDS } from './selka-plan.js'
import { nearReed, selkaAction, selkaCommand, selkaFight, selkaRewards, inSelkaArena } from './selka.js'
import { travelBook, routeList } from '../expedition-book.js'

const stations = [1, 2, 3, 8, 9, 10, 16]
const titles = ['Against the River', 'The Drowned Mill', 'The Upstream Cedar', 'Root Vault']
const chapter = (q) => (q < 2 ? 0 : q < 3 ? 1 : q < 5 ? 2 : 3)
const cues = {
  inlet: [6, 'Open the west inlet'],
  drain: [7, 'Drain the east pit'],
  ford: [13, 'Cross the west ford'],
  gate: [14, 'Drop the east gate'],
  back: [13, 'Cross back west'],
}
const water = (t) => ({ low: 'Low water', rising: 'Rising water', flood: 'High water' }[waterPhase(t)])
export function riverTask(w, p) {
  const z = selkaZone(p.x),
    q = p.selkaQuest
  const go = (i, hint, name = titles[chapter(q)]) => ({ i, name, hint })
  if (!z) {
    if (q === 6)
      return p.z > 0
        ? go(0, 'Sail home from Reedcross', 'River restored')
        : go(16, 'Ride the lift to Reedcross', 'River restored')
    const hints = [
      'Read Linn’s soundings',
      'Winch the key out of the silt',
      'Unlock the mill to the west',
      'Fit the axle in Highweir',
      'Align the chart at the cedar',
      'Open the vault in the east',
    ]
    return go(stations[q], hints[q])
  }
  const f = selkaFight(w, z),
    altar = z === 1 ? 5 : 12
  if (!f.fighting) {
    if (q >= (z === 1 ? 3 : 6)) return go(altar - 1, reeds[altar - 1].name, 'Victory')
    if (f.until > w.time) return go(altar, 'Resting · ' + Math.ceil(f.until - w.time) + 's')
    return go(altar, z === 1 ? 'Summon Vessa at the wheel' : 'Summon Hadrun at the shrine')
  }
  if (!inSelkaArena(p, z)) return go(altar, 'Enter the arena')
  const { phase, remaining, first, duo } = f
  const clock = ' · ' + Math.ceil(remaining) + 's'
  if (phase === 'strike')
    return go(altar, (z === 1 ? 'Strike Vessa' : 'Strike the reflection') + clock, 'Ward broken')
  if (phase === 'warning')
    return go(
      altar,
      (z === 1 ? 'Leave the centre' : 'Run to the centre') + clock,
      z === 1 ? 'Flood wave' : 'Divided wake',
    )
  if (phase === 'rest')
    return go(altar, (f.unassisted ? 'West lever ready' : 'Get into position') + clock, 'Recovery')
  const [station, text] = cues[phase] || [altar, 'Watch the ward']
  const assist = phase === 'drain' || phase === 'gate'
  if (assist && duo && first === p.id)
    return go(station, 'Partner takes the east side' + clock, 'Hold position')
  if (assist && !duo && nearReed(p, station - 1)) return go(station - 1, 'Use the solo lever' + clock, 'Solo')
  return go(station, text + clock, duo ? 'Cooperative ward' : 'Solo ward')
}
export function riverObjective(w, p) {
  const { name, hint } = riverTask(w, p)
  if (selkaZone(p.x)) return [name, hint]
  return [water(w.time) + (flooded(p, w.time) ? ' · Wading' : ''), hint]
}
const stationAt = (p) => reeds.findIndex((_, i) => nearReed(p, i))
export function riverPrompt(w, p) {
  const i = stationAt(p)
  if (i < 0) return
  const name = selkaAction(w, p, i)
  if (name) {
    if ([1, 8, 9].includes(i)) return ['soundings', name]
    return [selkaCommand(w, i), name]
  }
  if ([1, 2, 3, 8, 9, 10, 15, 16].includes(i)) return ['soundings', 'Read the river journal']
}
const records = [
  [
    'Linn’s soundings',
    'Every rain brings the old roofs a little closer. Look west of the quay for a chain that goes straight into the water.',
    'Turn the tollhouse winch on either tide. The timber spine of the valley stays dry when the banks flood.',
  ],
  [
    'Linn’s soundings',
    'There was no river in our chapel when I left. Yet every turn of the wheel brings her bell a little nearer.',
    'Fight past the sentries and summon Vessa. West opens the inlet and east drains the pit. Strike when the altar dries. Step aside when the centre flashes.',
  ],
  [
    'Yrsa’s bearings',
    'I marked a cedar whose roots still drink downstream. Turn the ring until its shadow touches the water.',
    'Fit the mill axle at the aqueduct lift, then align the chart to open Root Vault. The lift connects the two cities.',
  ],
  [
    'Yrsa’s bearings',
    'Count the paws on the bank, then the ripples in the pool. One set of tracks walks back without a body.',
    'Cross west, drop the east gate and cross back west. Strike the reflection. The middle of the pool is safe when the banks flash.',
  ],
]
export const riverSpeaker = (p) => (p.selkaQuest < 3 ? 'linn' : 'yrsa')
export function riverBook(w, p) {
  const i = stationAt(p),
    n = chapter(p.selkaQuest)
  const [speaker, dialogue, info] = records[n]
  const label = i >= 0 && selkaAction(w, p, i)
  const goal = riverTask(w, p)
  const tactics =
    n === 1 || n === 3
      ? ' With allies, split the first two actions. Alone or after a missed handoff, use the west lever twice.'
      : ''
  return travelBook(p, {
    style: 'reed',
    speaker,
    continent: 'Selka',
    chapter: n,
    chapters: 4,
    title: titles[n],
    dialogue,
    hint: info + tactics,
    reward: selkaRewards[n],
    claimed: p.selkaQuest === 6 ? 'River restored · All four rewards claimed' : null,
    action: label && !(p.combat > 0 && gates.includes(i)) ? [selkaCommand(w, i), label] : null,
    goal,
  })
}
const gates = [0, 3, 4, 10, 11, 15, 16]
export function riverRoutes(w, p) {
  const zone = selkaZone(p.x),
    goal = riverTask(w, p)
  const sheet = routeList(w, p, {
    zone,
    points: reeds,
    goal,
    near: nearReed,
    prompt: riverPrompt,
    guide: 'reed',
    gates,
    action: 'soundings',
    label: selkaRegion(p) + ' · Journal',
    style: 'reed',
    attribute: 'reed',
    status(i) {
      const done = { 1: 1, 2: 2, 3: 3, 8: 4, 9: 5, 10: 6 }[i] <= p.selkaQuest
      return [done, [15, 16].includes(i) && p.selkaQuest < 4 ? ' · Broken' : '']
    },
  })
  return sheet
}
export function riverSignature(w, p) {
  const z = selkaZone(p.x),
    f = z > 0 ? selkaFight(w, z) : null
  return [
    z,
    p.selkaQuest,
    stationAt(p),
    Boolean(p.combat),
    f?.nonce,
    f?.until > w.time,
    waterPhase(w.time),
  ].join()
}
export function riverUpdate(w, p, put) {
  const t = w.time % SURGE_SECONDS
  const wait = Math.ceil((t < 75 ? 75 : t < 90 ? 90 : 120) - t)
  const clock = water(w.time) + ' · ' + wait + 's to ' + (t < 75 ? 'rise' : t < 90 ? 'flood' : 'low water')
  put('#reedHint', selkaZone(p.x) === 0 ? clock : riverTask(w, p).hint)
}
