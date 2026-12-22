import { floors } from '../../expeditions/abyss/abyss-plan.js'

// Atlas summaries and practice only. Pins are percentages of the chart width and height.
// Boss names come from the same floor as the existing portrait rig.
function fight(abyss, counter, controls, score) {
  return {
    boss: floors[abyss].boss,
    rig: { abyss },
    counter,
    actions: [...controls, 'Strike'],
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
    climate: 'The storm steppes',
    color: '#edc36a',
    origin: 'Halion',
    via: 'Lethra',
    passage: 'kite ferry',
    quest: 'A Bell in the Grass',
    view: 'A kite ferry crosses golden grasslands under an ink-black storm. A bell tower hangs from a hundred sails.',
    cycle: 120,
    travel:
      'White pennants give ten seconds of warning. Ride the gust over the ravine or follow the covered road below.',
    stops: [
      {
        name: 'Kestrel Rise',
        pin: [22, 79],
        level: 44,
        quest: 'Against the Wind',
        place: 'Kite lines run from the red roofs to the valley floor. Only one pulls against the wind.',
        task: 'Trace the contrary line on Yrsa’s chart. Tie it to the west winch to lower the prison stair.',
      },
      {
        name: 'The Sky Gaol',
        pin: [61, 64],
        level: 45,
        quest: 'The Last Prisoner',
        phases: ['lower', 'brake', 'strike'],
        place:
          'Chains climb into the clouds. A bronze bell clapper hangs in the last cage, wrapped in a prison coat.',
        task: 'Lower the cage and have a partner stop its fall. Free the clapper from Varro and carry it to Tarnholt.',
        ...fight(
          3,
          'When the chain snaps taut, leave its striped path. Stand in the recess beside either winch.',
          ['Lower cage', 'Set brake'],
          [
            [0, 6, 'The lock opens. Lower the cage.'],
            [1, 4, 'The brass link passes. Set the brake.'],
            [2, 5, 'Varro is caught in the chain. Strike.'],
          ],
        ),
      },
      {
        name: 'Tarnholt',
        pin: [37, 39],
        level: 47,
        quest: 'The Silent Loom',
        place:
          'A wall of sailcloth keeps the town afloat above a dry lake. The weavers have stitched a river into its hem.',
        task: 'Fit the clapper to Linnet’s loom. Pluck the three knotted lines in order to unfurl a bridge to the basilica.',
      },
      {
        name: 'Basilica of Sails',
        pin: [73, 19],
        level: 49,
        quest: 'Soundings in Air',
        phases: ['starboard', 'port', 'starboardAgain', 'portAgain', 'strike'],
        place:
          'The nave pitches like a ship. With each toll, a drowned forest rises through the cloth floor.',
        task: 'Trim the two sails in pairs to still Vesper’s bell. Trace the forest on Yrsa’s chart to find the way into Mireth.',
        ...fight(
          0,
          'Twin ripples mark the next toll. Step onto the raised keel between them before they meet.',
          ['Haul port', 'Haul starboard'],
          [
            [1, 5, 'The nave rolls. Haul starboard.'],
            [0, 4, 'Level the deck. Haul port.'],
            [1, 4, 'The bell swings back. Haul starboard.'],
            [0, 3, 'Catch its weight. Haul port.'],
            [2, 5, 'The bell falls silent. Strike Vesper.'],
          ],
        ),
      },
    ],
  },
  {
    name: 'Mireth',
    live: true,
    climate: 'The drowned forest',
    color: '#85d8b8',
    origin: 'Tarnholt',
    via: 'Avara',
    passage: 'reed barge',
    quest: 'The Orchard Below',
    view: 'A barge glides through a flooded cypress forest. Lanterns in the canopy shine through green clouds of spores.',
    cycle: 150,
    travel:
      'Spore fog fills the lower walks for 45 seconds. Follow the carved leaves up to the canopy or walk along the lit canal.',
    stops: [
      {
        name: 'Iverfen',
        pin: [24, 19],
        level: 50,
        quest: 'A Map of Roots',
        place:
          'Houses stand on stilts among black cypresses. At night, drowned streets light up beneath their floors.',
        task: 'Lay the forest chart over Iona’s street register. Light the two lamps where the old roads meet below the water.',
      },
      {
        name: 'The Inverted Grove',
        pin: [58, 39],
        level: 51,
        quest: 'One True Reflection',
        phases: ['lamp', 'veil', 'lampAgain', 'strike'],
        encounter: 'mireth',
        place:
          'In a pool beneath the city the trees grow downwards. One branch bears a silver pear in both worlds.',
        task: 'Raise the lantern as a partner veils the pool. Catch Liora in the second beam and bring the silver pear to Yewbridge.',
        ...fight(
          1,
          'A false canopy closes over the floor. Step inside the one circle whose reflection has roots.',
          ['Raise lamp', 'Draw veil'],
          [
            [0, 5, 'Find the silver branch. Raise the lamp.'],
            [1, 4, 'Her reflection turns. Draw the veil.'],
            [0, 3, 'Light the bare branch. Raise the lamp.'],
            [2, 4, 'Liora stands in the beam. Strike.'],
          ],
        ),
      },
      {
        name: 'Yewbridge',
        pin: [33, 63],
        level: 53,
        quest: 'The Hollow Fruit',
        place:
          'The market straddles a single living bough. A stair cut into the bark descends to an abandoned orchard.',
        task: 'Open the pear at Bram’s bench. Match the iron seed to its scar in the oldest tree to reveal the royal graft.',
      },
      {
        name: 'The Royal Nursery',
        pin: [76, 78],
        level: 55,
        quest: 'Iron in the Sap',
        phases: ['cut', 'bind', 'cutAgain', 'bindAgain', 'strike'],
        encounter: 'mireth',
        place:
          'Two rows of young trees draw black sap from the roots of a submerged throne. Their fruit ticks like a clock.',
        task: 'Cut and bind each root in turn. Defeat Orren to free the iron seed and follow the buried rails to Othrys.',
        ...fight(
          2,
          'Thorns race along the furrows. Cross the low stone lip onto a dry planting bed before they reach the throne.',
          ['Cut root', 'Bind graft'],
          [
            [0, 6, 'The first root swells. Cut it.'],
            [1, 4, 'Seal the sap. Bind the first graft.'],
            [0, 3, 'Cut the root under the crown.'],
            [1, 3, 'Bind the second graft.'],
            [2, 6, 'The throne comes loose. Strike Orren.'],
          ],
        ),
      },
    ],
  },
  {
    name: 'Othrys',
    live: true,
    climate: 'The broken highlands',
    color: '#fa977f',
    origin: 'Yewbridge',
    via: 'Mireth',
    passage: 'cliff railway',
    quest: 'A Nail for the Sky',
    view: 'A railway curls around white chalk cliffs. Red fragments of a broken moon hang above a crater filled with stars.',
    cycle: 180,
    travel:
      'Stars fall for 36 seconds. Read the shadows in the chalk to cross between impacts, or take the gallery under the ridge.',
    stops: [
      {
        name: 'Chalkhaven',
        pin: [18, 75],
        level: 56,
        quest: 'The Weight of a Star',
        place:
          'White steps descend from the station to a public scale. One pan holds a lump of chalk. The other hangs upside down.',
        task: 'Set the iron seed on Bram’s scale. Balance it with the marked stones to bring the forge lift down to the platform.',
      },
      {
        name: 'The Falling Forge',
        encounter: 'othrys',
        phases: ['stamp', 'turn', 'stampAgain', 'strike'],
        pin: [37, 31],
        level: 57,
        quest: 'Two Faces of Iron',
        place:
          'An anvil falls through a shaft of red light and emerges overhead. Each circuit brings it closer to the floor.',
        task: 'Stamp one face of the seed. Have a partner turn the die for the second blow. Take the finished pin from Inara.',
        ...fight(
          4,
          'Dust rises before the anvil falls. Move under a stone rib where the dust still settles.',
          ['Turn die', 'Stamp iron'],
          [
            [1, 5, 'The anvil descends. Stamp the first face.'],
            [0, 3, 'The carriage lifts. Turn the die.'],
            [1, 3, 'Stamp the second face.'],
            [2, 5, 'Inara drops her guard. Strike.'],
          ],
        ),
      },
      {
        name: 'Redwatch',
        pin: [79, 45],
        level: 59,
        quest: 'The Missing Tooth',
        place:
          'A wheel as wide as the city lies across its rooftops. Through a broken tooth the night sky turns the wrong way.',
        task: 'Lay Soren’s tracing over the wheel. Fit the pin into the gap where both skies agree to open the crater stair.',
      },
      {
        name: 'The Broken Axis',
        encounter: 'othrys',
        phases: ['wind', 'lock', 'windMiddle', 'lockMiddle', 'windInner', 'lockInner', 'strike'],
        pin: [55, 69],
        level: 61,
        quest: 'The Last Turn',
        place:
          'Concentric rings turn inside the crater. Kharon has chained the smallest ring to the shadow of the moon.',
        task: 'Wind and lock three rings with a partner. Break Kharon’s chain and bring the corrected sky chart back to Halion.',
        ...fight(
          5,
          'A red spoke sweeps the crater. Stand in the gap between its two arrowheads as it passes.',
          ['Lock ring', 'Wind chain'],
          [
            [1, 6, 'Wind the outer chain.'],
            [0, 5, 'Lock the outer ring.'],
            [1, 4, 'Wind the middle chain.'],
            [0, 4, 'Lock the middle ring.'],
            [1, 3, 'Wind the inner chain.'],
            [0, 3, 'Lock the inner ring.'],
            [2, 6, 'The axis holds. Strike Kharon.'],
          ],
        ),
      },
    ],
  },
])
