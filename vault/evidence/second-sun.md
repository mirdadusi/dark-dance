---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# The Second Sun · 0.18 verification

## Scope

[Orsava](../requirements/DD-013-orsava.md) and [lineage](../requirements/DD-014-lineage.md) use the existing server, world format and simulation. The public cap remains **200**. These checks cover gameplay and delivery. For a capacity decision use the [host procedure](../capacity.md).

## Repeat the checks

| Run from the game directory | What to look for |
| --- | --- |
| `npm run check:vault` and `npm run test:bdd` | 14 requirements and 28 executable examples, including seven new Orsava and lineage scenarios. |
| `node --test tests/orsava.test.js` | Safe level 1 travel, complete solo journey, reflection timing, failed and successful inversions, stale tether, spectators, concurrent bosses, save validation and local frames. |
| `node --test tests/orsava-network.test.js` | Two accounts on one disposable public realm, compact and standard WebSockets, shared mirrors, both bosses, server restart during an inversion and one personal mantle hand-in. |
| `node --test tests/packed.test.js tests/realm-stream.test.js tests/trade.test.js tests/eirn-network.test.js` | Legacy delivery, compact frames, trade locks, crowd and neighbour filters, and the previous expedition. |
| `node --test tests/sculpt.test.js tests/strike-motion.test.js` | Head proportions, shared surface data, armor limits and motion continuity. |

## Observed outcomes

The solo simulation starts a level 21 mage in the Sanctuary. It uses waystone and barge commands, follows paths through both cities and dungeons and casts spells against six hounds and two bosses with full starting health. The test restores a partly solved mirror puzzle and a live tether, claims the permanent bonus once, sails home and reloads at the Red Scar. It never writes the mage’s position or a monster’s health during the journey.

The socket test uses two real local clients. Test checkpoints move the mages between landmarks, set levels 55 and 25 and equip armor and weapons. Both attack the Many-Faced One. One holds the west anchor across a room server restart and earns credit for Azra without attacking her. Only the mage who hands in the ember earns the mantle. A nearby mage sees the ornament and dark elf appearance without receiving quest progress, gold or the tether state. The room tests cover both small and crowded populations.

## Visual review

Use the browser journey in `tests/orsava-browser.mjs` after the web build. Compare the in-engine still at `previews/orsava-elves.jpg` with the **Character → Appearance** portrait in the running client. Try a turn, an interrupted cast and a change of armor. Inspect the ear cuffs, cheek markings and shoulder plates for clipping while moving. Check that the hot lane and the chosen anchor remain readable on a narrow screen. Geometry tests cannot assess perceived realism or physical handset performance.
