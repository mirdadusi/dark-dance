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
    climate: 'The rain coast',
    color: '#91d9bc',
    origin: 'Gullwatch',
    via: 'Eirn',
    passage: 'ferry',
    quest: 'Against the River',
    view: 'A mossy mill city at the lip of a forest waterfall',
    stops: [
      city(
        'Reedcross',
        26,
        'At low water, the roofs of the old city rise through the millpond. Every chimney leaks a little smoke.',
        'Sail to Eirn, then choose Selka on the map in Eirn. Board the cutter at Gullwatch and read Linn’s soundings on the quay.',
      ),
      dungeon(
        'The Drowned Mill',
        27,
        'Two flooded wheel pits flank a central drain. Iron ladders climb from the turbine hall to the bell loft.',
        'One mage opens the inlet while a partner drains the opposite pit. Strike Vessa when the water falls below the altar.',
        bossAt(0, 2),
        { variant: 'vessa' },
        ['Open inlet', 'Drain pit', 'Strike'],
        [
          [0, 6, 'The wheel stalls. Flood the inlet.'],
          [1, 4, 'The bell tilts. Empty the pit.'],
          [2, 5, 'The altar is dry. Strike now.'],
        ],
      ),
      city(
        'Highweir',
        29,
        'Water runs uphill in the aqueduct. From the last terrace the trees seem to grow out of the clouds.',
        'Carry the wheel axle to the upper lift. Use Yrsa’s chart to sight the one tree whose roots are still drinking downstream.',
      ),
      dungeon(
        'Root Vault',
        31,
        'A spiral of hollow cedar descends into a pool. Ripple rings betray movement under the floor.',
        'Draw Hadrun across the ford. A partner drops the root gate behind him. Cross back as he dives and strike the reflection.',
        bossAt(2, 2),
        { variant: 'hadrun' },
        ['Cross ford', 'Drop gate', 'Strike'],
        [
          [0, 5, 'Paw prints approach. Cross the ford.'],
          [1, 4, 'The tail clears the gate. Drop it.'],
          [0, 4, 'A wake divides the pool. Cross back.'],
          [2, 6, 'Hit the reflected throat.'],
        ],
      ),
    ],
  },
  {
    name: 'Dhoram',
    live: true,
    climate: 'The iron escarpment',
    color: '#f5ab76',
    origin: 'Veyra',
    via: 'Orsava',
    passage: 'barge',
    quest: 'The Unstruck Bell',
    view: 'A basalt fortress and chain bridges over a furnace canyon',
    stops: [
      city(
        'Karstwatch',
        32,
        'Fresh lightning turns the basalt red from within. At dusk the chain bridges hum in different keys.',
        'Sail to Orsava and choose Dhoram on the map. Ride the cage in Veyra. Use Sada’s prism and follow the bright cable.',
      ),
      dungeon(
        'The Hanging Choir',
        33,
        'Three galleries hang on chains inside a hollow cliff. Every echo pulls a different gallery away from the wall.',
        'Take opposite bell ropes. Answer the high note with the low bell, then reverse the answer when the gallery swings back.',
        bossAt(2, 1),
        { variant: 'cantor' },
        ['Low bell', 'High bell', 'Strike'],
        [
          [0, 5, 'High note. Answer low.'],
          [1, 3, 'Low note. Answer high.'],
          [0, 3, 'High echo. Answer low.'],
          [2, 4, 'The pipes fall silent. Strike.'],
        ],
      ),
      city(
        'Garn Hold',
        35,
        'The houses face a cliff of molten slag. Beneath their floors, rainwater races towards a furnace that has never cooled.',
        'Recover a cracked tuning fork from the lower cistern. Match Torven’s pitch at the forge lift to open the smelting floor.',
      ),
      dungeon(
        'Black Crucible',
        37,
        'A crucible hangs above two casting beds. White seams spread through the brick before each eruption.',
        'Vent the hot bed from the gallery while a partner floods the mould below. Vent the steam before attacking Inara.',
        floors[4].boss,
        { abyss: 4 },
        ['Quench', 'Vent', 'Strike'],
        [
          [1, 5, 'White seams spread. Vent the bed.'],
          [0, 4, 'The mould glows. Quench it.'],
          [1, 3, 'Steam gathers. Vent again.'],
          [2, 5, 'The shell splits. Strike.'],
        ],
        'crucible',
      ),
    ],
  },
  {
    name: 'Lethra',
    live: true,
    climate: 'The lunar plateau',
    color: '#aec7ff',
    origin: 'Skallvik',
    via: 'Norrveil',
    passage: 'icebreaker',
    quest: 'An Hour Without Stars',
    view: 'A white stone observatory crossing a mountain lake during an eclipse',
    stops: [
      city(
        'Stillglass',
        38,
        'The lake reflects the night sky even at noon. Its onion domes mark the hours that have vanished from the observatory clock.',
        'Take the icebreaker to Norrveil. Choose Lethra on the map in Hushwater, then board the skiff in Skallvik. Read Soren’s lens at the lake stairs.',
      ),
      dungeon(
        'Vault of Parallax',
        39,
        'Twin stairs descend around a chasm and rise to a gallery of turning mirrors.',
        'Turn the Moon lens in the east. A partner answers at the Sun lens in the west. Strike the mask that casts a shadow.',
        bossAt(1, 1),
        { variant: 'kiln' },
        ['Sun lens', 'Moon lens', 'Strike'],
        [
          [1, 6, 'The dial reads Sun, Moon. Begin in reverse.'],
          [0, 4, 'Complete the reversed pair.'],
          [2, 4, 'Only one mask casts a shadow. Strike.'],
        ],
      ),
      city(
        'Halion',
        41,
        'A brass meridian runs along every street. Behind the vaulted market, the avenue continues up the inside of a great ring.',
        'Fit the lens at the zenith stair. Use Yrsa’s bearings to rotate the ring until its shadow touches the highest dome.',
      ),
      dungeon(
        'Crown of Night',
        43,
        'The roof opens in six petals above a black sundial. The last light moves from the outer parapet to the centre.',
        'Pass shade between two mirrors as Azra turns the ring. Close both shutters in sequence before the line of totality slips away.',
        bossAt(1, 2),
        { variant: 'azra' },
        ['West shade', 'East shade', 'Strike'],
        [
          [1, 5, 'First light in the east. Cover it.'],
          [0, 4, 'The ring turns west. Pass the shade.'],
          [1, 3, 'East shutter first.'],
          [0, 3, 'Close the west shutter.'],
          [2, 5, 'Total eclipse. Strike Azra.'],
        ],
      ),
    ],
  },
]
export const shoreStop = (i, j) =>
  Number.isInteger(i) && Number.isInteger(j) ? shores[i]?.stops[j] : undefined
