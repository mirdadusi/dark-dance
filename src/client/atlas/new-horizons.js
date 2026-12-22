import { t as tr } from '../../i18n/index.js'
import { floors } from '../../expeditions/abyss/abyss-plan.js'

// Atlas summaries and practice only. Pins are percentages of the chart width and height.
// Boss names come from the same floor as the existing portrait rig.
function fight(abyss, counter, controls, score) {
  return {
    boss: floors[abyss].boss,
    rig: { abyss },
    counter,
    actions: [...controls, tr('map.strike')],
    cues: score.map(([slot, seconds, text]) => ({ slot, seconds, text })),
  }
}

function freeze(plan) {
  if (typeof plan !== 'object') return plan
  for (const child of Object.values(plan)) freeze(child)
  return Object.freeze(plan)
}

export const horizons = freeze([
  {
    name: 'Avara',
    live: true,
    climate: tr('map.avara.climate'),
    color: '#edc36a',
    origin: 'Halion',
    via: 'Lethra',
    passage: tr('map.avara.passage'),
    quest: 'A Bell in the Grass',
    view: tr('map.avara.view'),
    cycle: 120,
    travel:
      tr('map.avara.travel'),
    stops: [
      {
        name: 'Kestrel Rise',
        pin: [22, 79],
        level: 44,
        quest: 'Against the Wind',
        place: tr('map.avara.stop1.place'),
        task: tr('map.avara.stop1.task'),
      },
      {
        name: 'The Sky Gaol',
        pin: [61, 64],
        level: 45,
        quest: 'The Last Prisoner',
        phases: ['lower', 'brake', 'strike'],
        place:
          tr('map.avara.stop2.place'),
        task: tr('map.avara.stop2.task'),
        ...fight(
          3,
          tr('map.avara.stop2.counter'),
          [tr('map.avara.stop2.action1'), tr('map.avara.stop2.action2')],
          [
            [0, 6, tr('map.avara.stop2.cue1')],
            [1, 4, tr('map.avara.stop2.cue2')],
            [2, 5, tr('map.avara.stop2.cue3')],
          ],
        ),
      },
      {
        name: 'Tarnholt',
        pin: [37, 39],
        level: 47,
        quest: 'The Silent Loom',
        place:
          tr('map.avara.stop3.place'),
        task: tr('map.avara.stop3.task'),
      },
      {
        name: 'Basilica of Sails',
        pin: [73, 19],
        level: 49,
        quest: 'Soundings in Air',
        phases: ['starboard', 'port', 'starboardAgain', 'portAgain', 'strike'],
        place:
          tr('map.avara.stop4.place'),
        task: tr('map.avara.stop4.task'),
        ...fight(
          0,
          tr('map.avara.stop4.counter'),
          [tr('map.avara.stop4.action1'), tr('map.avara.stop4.action2')],
          [
            [1, 5, tr('map.avara.stop4.cue1')],
            [0, 4, tr('map.avara.stop4.cue2')],
            [1, 4, tr('map.avara.stop4.cue3')],
            [0, 3, tr('map.avara.stop4.cue4')],
            [2, 5, tr('map.avara.stop4.cue5')],
          ],
        ),
      },
    ],
  },
  {
    name: 'Mireth',
    live: true,
    climate: tr('map.mireth.climate'),
    color: '#85d8b8',
    origin: 'Tarnholt',
    via: 'Avara',
    passage: tr('map.mireth.passage'),
    quest: 'The Orchard Below',
    view: tr('map.mireth.view'),
    cycle: 150,
    travel:
      tr('map.mireth.travel'),
    stops: [
      {
        name: 'Iverfen',
        pin: [24, 19],
        level: 50,
        quest: 'A Map of Roots',
        place:
          tr('map.mireth.stop1.place'),
        task: tr('map.mireth.stop1.task'),
      },
      {
        name: 'The Inverted Grove',
        pin: [58, 39],
        level: 51,
        quest: 'One True Reflection',
        phases: ['lamp', 'veil', 'lampAgain', 'strike'],
        encounter: 'mireth',
        place:
          tr('map.mireth.stop2.place'),
        task: tr('map.mireth.stop2.task'),
        ...fight(
          1,
          tr('map.mireth.stop2.counter'),
          [tr('map.mireth.stop2.action1'), tr('map.mireth.stop2.action2')],
          [
            [0, 5, tr('map.mireth.stop2.cue1')],
            [1, 4, tr('map.mireth.stop2.cue2')],
            [0, 3, tr('map.mireth.stop2.cue3')],
            [2, 4, tr('map.mireth.stop2.cue4')],
          ],
        ),
      },
      {
        name: 'Yewbridge',
        pin: [33, 63],
        level: 53,
        quest: 'The Hollow Fruit',
        place:
          tr('map.mireth.stop3.place'),
        task: tr('map.mireth.stop3.task'),
      },
      {
        name: 'The Royal Nursery',
        pin: [76, 78],
        level: 55,
        quest: 'Iron in the Sap',
        phases: ['cut', 'bind', 'cutAgain', 'bindAgain', 'strike'],
        encounter: 'mireth',
        place:
          tr('map.mireth.stop4.place'),
        task: tr('map.mireth.stop4.task'),
        ...fight(
          2,
          tr('map.mireth.stop4.counter'),
          [tr('map.mireth.stop4.action1'), tr('map.mireth.stop4.action2')],
          [
            [0, 6, tr('map.mireth.stop4.cue1')],
            [1, 4, tr('map.mireth.stop4.cue2')],
            [0, 3, tr('map.mireth.stop4.cue3')],
            [1, 3, tr('map.mireth.stop4.cue4')],
            [2, 6, tr('map.mireth.stop4.cue5')],
          ],
        ),
      },
    ],
  },
  {
    name: 'Othrys',
    live: true,
    climate: tr('map.othrys.climate'),
    color: '#fa977f',
    origin: 'Yewbridge',
    via: 'Mireth',
    passage: tr('map.othrys.passage'),
    quest: 'A Nail for the Sky',
    view: tr('map.othrys.view'),
    cycle: 180,
    travel:
      tr('map.othrys.travel'),
    stops: [
      {
        name: 'Chalkhaven',
        pin: [18, 75],
        level: 56,
        quest: 'The Weight of a Star',
        place:
          tr('map.othrys.stop1.place'),
        task: tr('map.othrys.stop1.task'),
      },
      {
        name: 'The Falling Forge',
        encounter: 'othrys',
        phases: ['stamp', 'turn', 'stampAgain', 'strike'],
        pin: [37, 31],
        level: 57,
        quest: 'Two Faces of Iron',
        place:
          tr('map.othrys.stop2.place'),
        task: tr('map.othrys.stop2.task'),
        ...fight(
          4,
          tr('map.othrys.stop2.counter'),
          [tr('map.othrys.stop2.action1'), tr('map.othrys.stop2.action2')],
          [
            [1, 5, tr('map.othrys.stop2.cue1')],
            [0, 3, tr('map.othrys.stop2.cue2')],
            [1, 3, tr('map.othrys.stop2.cue3')],
            [2, 5, tr('map.othrys.stop2.cue4')],
          ],
        ),
      },
      {
        name: 'Redwatch',
        pin: [79, 45],
        level: 59,
        quest: 'The Missing Tooth',
        place:
          tr('map.othrys.stop3.place'),
        task: tr('map.othrys.stop3.task'),
      },
      {
        name: 'The Broken Axis',
        encounter: 'othrys',
        phases: ['wind', 'lock', 'windMiddle', 'lockMiddle', 'windInner', 'lockInner', 'strike'],
        pin: [55, 69],
        level: 61,
        quest: 'The Last Turn',
        place:
          tr('map.othrys.stop4.place'),
        task: tr('map.othrys.stop4.task'),
        ...fight(
          5,
          tr('map.othrys.stop4.counter'),
          [tr('map.othrys.stop4.action1'), tr('map.othrys.stop4.action2')],
          [
            [1, 6, tr('map.othrys.stop4.cue1')],
            [0, 5, tr('map.othrys.stop4.cue2')],
            [1, 4, tr('map.othrys.stop4.cue3')],
            [0, 4, tr('map.othrys.stop4.cue4')],
            [1, 3, tr('map.othrys.stop4.cue5')],
            [0, 3, tr('map.othrys.stop4.cue6')],
            [2, 6, tr('map.othrys.stop4.cue7')],
          ],
        ),
      },
    ],
  },
])
