// Live expeditions only. The planning folio has no command or geographic IDs.
export const continents = [
  {
    name: 'Eirn',
    origin: 'Fen of Bells',
    climate: 'The drowned coast',
    color: '#91e5cb',
    quest: 'The Names Below',
    areas: [
      {
        name: 'Widow’s Sound',
        level: 16,
        story: 'The cormorants bring home wedding rings. Ferryman Linn recognises his own.',
        task: 'Board at the Fen of Bells. Meet Linn, then carry the wedding skiff’s bell rope to Gullwatch.',
      },
      {
        name: 'Orchard of Masts',
        level: 18,
        story: 'Trees grow through the hulls of a lost fleet. Their bark whispers the names of the crew.',
        task: 'Turn the three capstans to raise the flagship. Read the log to find the missing bell.',
      },
      {
        name: 'Salt Cathedral',
        level: 20,
        boss: 'Vessa, the Brine Bride',
        story:
          'Vessa has waited a century beneath the tide, ringing the names of sailors who never came ashore.',
        task: 'Ring the missing bell to expose Vessa. Dodge the flooding aisles and return Linn’s ring.',
      },
    ],
  },
  {
    name: 'Orsava',
    origin: 'The Red Scar',
    climate: 'The glass desert',
    color: '#ffc28a',
    quest: 'A Furnace for the Sun',
    areas: [
      {
        name: 'Cinder Steps',
        level: 19,
        story: 'Three shadows follow the glassmaker Iven. Only one belongs to a living man.',
        task: 'Board the barge at the Red Scar. Follow Iven’s caravan shade to rescue Nima from the mirror hounds.',
      },
      {
        name: 'Kiln of Mirrors',
        level: 21,
        boss: 'The Many-Faced One',
        story: 'An upside-down city hangs beneath a bridge of glass. Its streets catch fire at noon.',
        task: 'Visit Sada in Veyra. Align both mirrors and dodge the spells reflected by the Many-Faced One.',
      },
      {
        name: 'The Inverted Court',
        level: 23,
        boss: 'Azra of the Second Sun',
        story: 'The empress keeps a second dawn in a copper cage. When it rises, the floor becomes the sky.',
        task: 'Hold the lit anchor through each inversion. Turn Azra’s beam against the cage and break the false dawn.',
      },
    ],
  },
  {
    name: 'Norrveil',
    origin: 'Stormglass Ridge',
    climate: 'The polar fjords',
    color: '#abdaff',
    quest: 'Where the Stars Fell',
    areas: [
      {
        name: 'Hushwater',
        level: 21,
        story: 'Soren marked a fallen star here. Under the ice, its light still moves against the current.',
        task: 'Meet Yrsa in Hushwater, reclaim the fallen star and take it to Organist Torven in Skallvik.',
      },
      {
        name: 'The Tilted Abbey',
        level: 23,
        boss: 'The Hollow Cantor',
        story: 'A glacier has carried the abbey a mile inland. The monks are still singing in their sleep.',
        task: 'Trace Soren’s star chart on the glacial organ. Silence the hunting choir before it fractures the vault.',
      },
      {
        name: 'The Black Meridian',
        level: 25,
        boss: 'Hadrun, Eater of Stars',
        story: 'Every night Hadrun swallows another constellation. Tonight the last one hangs over the Vale.',
        task: 'Relay the lantern between safe floes. When Hadrun dives, cast into his reflection to restore the sky.',
      },
    ],
  },
]
