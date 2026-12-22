import { t as tr } from '../../i18n/index.js'
// Atlas summaries and practice only. Reuse the names of existing encounters.
// No waystone numbers, map coordinates, spawn records or travel commands.
import { continents } from './crossings.js'
import { floors } from '../../expeditions/abyss/abyss-plan.js'

const bossAt = (continent, slot) => continents[continent].areas[slot].boss
const city = (name, level, place, task) => ({ name, level, place, task })
function dungeon(name, level, place, task, boss, rig, actions, plan, score) {
  const cues = plan.map(([slot, seconds, text]) => ({ slot, seconds, text }))
  return { name, level, place, task, boss, rig, actions, cues, score }
}

export const shores = [
  {
    name: 'Selka',
    live: true,
    climate: tr('map.selka.climate'),
    color: '#91d9bc',
    origin: 'Gullwatch',
    via: 'Eirn',
    passage: tr('map.selka.passage'),
    quest: 'Against the River',
    view: tr('map.selka.view'),
    stops: [
      city(
        'Reedcross',
        26,
        tr('map.selka.stop1.place'),
        tr('map.selka.stop1.task'),
      ),
      dungeon(
        'The Drowned Mill',
        27,
        tr('map.selka.stop2.place'),
        tr('map.selka.stop2.task'),
        bossAt(0, 2),
        { variant: 'vessa' },
        [tr('map.selka.stop2.action1'), tr('map.selka.stop2.action2'), tr('map.strike')],
        [
          [0, 6, tr('map.selka.stop2.cue1')],
          [1, 4, tr('map.selka.stop2.cue2')],
          [2, 5, tr('map.selka.stop2.cue3')],
        ],
      ),
      city(
        'Highweir',
        29,
        tr('map.selka.stop3.place'),
        tr('map.selka.stop3.task'),
      ),
      dungeon(
        'Root Vault',
        31,
        tr('map.selka.stop4.place'),
        tr('map.selka.stop4.task'),
        bossAt(2, 2),
        { variant: 'hadrun' },
        [tr('map.selka.stop4.action1'), tr('map.selka.stop4.action2'), tr('map.strike')],
        [
          [0, 5, tr('map.selka.stop4.cue1')],
          [1, 4, tr('map.selka.stop4.cue2')],
          [0, 4, tr('map.selka.stop4.cue3')],
          [2, 6, tr('map.selka.stop4.cue4')],
        ],
      ),
    ],
  },
  {
    name: 'Dhoram',
    live: true,
    climate: tr('map.dhoram.climate'),
    color: '#f5ab76',
    origin: 'Veyra',
    via: 'Orsava',
    passage: tr('map.dhoram.passage'),
    quest: 'The Unstruck Bell',
    view: tr('map.dhoram.view'),
    stops: [
      city(
        'Karstwatch',
        32,
        tr('map.dhoram.stop1.place'),
        tr('map.dhoram.stop1.task'),
      ),
      dungeon(
        'The Hanging Choir',
        33,
        tr('map.dhoram.stop2.place'),
        tr('map.dhoram.stop2.task'),
        bossAt(2, 1),
        { variant: 'cantor' },
        [tr('map.dhoram.stop2.action1'), tr('map.dhoram.stop2.action2'), tr('map.strike')],
        [
          [0, 5, tr('map.dhoram.stop2.cue1')],
          [1, 3, tr('map.dhoram.stop2.cue2')],
          [0, 3, tr('map.dhoram.stop2.cue3')],
          [2, 4, tr('map.dhoram.stop2.cue4')],
        ],
      ),
      city(
        'Garn Hold',
        35,
        tr('map.dhoram.stop3.place'),
        tr('map.dhoram.stop3.task'),
      ),
      dungeon(
        'Black Crucible',
        37,
        tr('map.dhoram.stop4.place'),
        tr('map.dhoram.stop4.task'),
        floors[4].boss,
        { abyss: 4 },
        [tr('map.dhoram.stop4.action1'), tr('map.dhoram.stop4.action2'), tr('map.strike')],
        [
          [1, 5, tr('map.dhoram.stop4.cue1')],
          [0, 4, tr('map.dhoram.stop4.cue2')],
          [1, 3, tr('map.dhoram.stop4.cue3')],
          [2, 5, tr('map.dhoram.stop4.cue4')],
        ],
        'crucible',
      ),
    ],
  },
  {
    name: 'Lethra',
    live: true,
    climate: tr('map.lethra.climate'),
    color: '#aec7ff',
    origin: 'Skallvik',
    via: 'Norrveil',
    passage: tr('map.lethra.passage'),
    quest: 'An Hour Without Stars',
    view: tr('map.lethra.view'),
    stops: [
      city(
        'Stillglass',
        38,
        tr('map.lethra.stop1.place'),
        tr('map.lethra.stop1.task'),
      ),
      dungeon(
        'Vault of Parallax',
        39,
        tr('map.lethra.stop2.place'),
        tr('map.lethra.stop2.task'),
        bossAt(1, 1),
        { variant: 'kiln' },
        [tr('map.lethra.stop2.action1'), tr('map.lethra.stop2.action2'), tr('map.strike')],
        [
          [1, 6, tr('map.lethra.stop2.cue1')],
          [0, 4, tr('map.lethra.stop2.cue2')],
          [2, 4, tr('map.lethra.stop2.cue3')],
        ],
      ),
      city(
        'Halion',
        41,
        tr('map.lethra.stop3.place'),
        tr('map.lethra.stop3.task'),
      ),
      dungeon(
        'Crown of Night',
        43,
        tr('map.lethra.stop4.place'),
        tr('map.lethra.stop4.task'),
        bossAt(1, 2),
        { variant: 'azra' },
        [tr('map.lethra.stop4.action1'), tr('map.lethra.stop4.action2'), tr('map.strike')],
        [
          [1, 5, tr('map.lethra.stop4.cue1')],
          [0, 4, tr('map.lethra.stop4.cue2')],
          [1, 3, tr('map.lethra.stop4.cue3')],
          [0, 3, tr('map.lethra.stop4.cue4')],
          [2, 5, tr('map.lethra.stop4.cue5')],
        ],
      ),
    ],
  },
]
export const shoreStop = (i, j) =>
  Number.isInteger(i) && Number.isInteger(j) ? shores[i]?.stops[j] : undefined
