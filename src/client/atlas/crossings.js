import { t as tr } from '../../i18n/index.js'
// Live expeditions only. The planning folio has no command or geographic IDs.
export const continents = [
  {
    name: 'Eirn',
    origin: 'Fen of Bells',
    climate: tr('map.eirn.climate'),
    color: '#91e5cb',
    quest: 'The Names Below',
    areas: [
      {
        name: 'Widow’s Sound',
        level: 16,
        story: tr('map.eirn.stop1.story'),
        task: tr('map.eirn.stop1.task'),
      },
      {
        name: 'Orchard of Masts',
        level: 18,
        story: tr('map.eirn.stop2.story'),
        task: tr('map.eirn.stop2.task'),
      },
      {
        name: 'Salt Cathedral',
        level: 20,
        boss: 'Vessa, the Brine Bride',
        story:
          tr('map.eirn.stop3.story'),
        task: tr('map.eirn.stop3.task'),
      },
    ],
  },
  {
    name: 'Orsava',
    origin: 'The Red Scar',
    climate: tr('map.orsava.climate'),
    color: '#ffc28a',
    quest: 'A Furnace for the Sun',
    areas: [
      {
        name: 'Cinder Steps',
        level: 19,
        story: tr('map.orsava.stop1.story'),
        task: tr('map.orsava.stop1.task'),
      },
      {
        name: 'Kiln of Mirrors',
        level: 21,
        boss: 'The Many-Faced One',
        story: tr('map.orsava.stop2.story'),
        task: tr('map.orsava.stop2.task'),
      },
      {
        name: 'The Inverted Court',
        level: 23,
        boss: 'Azra of the Second Sun',
        story: tr('map.orsava.stop3.story'),
        task: tr('map.orsava.stop3.task'),
      },
    ],
  },
  {
    name: 'Norrveil',
    origin: 'Stormglass Ridge',
    climate: tr('map.norrveil.climate'),
    color: '#abdaff',
    quest: 'Where the Stars Fell',
    areas: [
      {
        name: 'Hushwater',
        level: 21,
        story: tr('map.norrveil.stop1.story'),
        task: tr('map.norrveil.stop1.task'),
      },
      {
        name: 'The Tilted Abbey',
        level: 23,
        boss: 'The Hollow Cantor',
        story: tr('map.norrveil.stop2.story'),
        task: tr('map.norrveil.stop2.task'),
      },
      {
        name: 'The Black Meridian',
        level: 25,
        boss: 'Hadrun, Eater of Stars',
        story: tr('map.norrveil.stop3.story'),
        task: tr('map.norrveil.stop3.task'),
      },
    ],
  },
]
