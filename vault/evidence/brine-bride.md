---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# The Brine Bride · 0.17 verification

## Playable scope

The [Vale crossing, two villages and cathedral](../design/continents.md) share the same world data in solo, private parties and public play. The game keeps the public admission cap at **200**. The [previous survey](drowned-horizon.md) measured the host under a different release. No claim of greater capacity follows from these gameplay tests.

## Reproduction

| Run from the game directory | Coverage |
| --- | --- |
| `npm run check:vault` and `npm run test:bdd` | 12 linked requirements and 21 examples, including a split winch puzzle, bell assist, restored mage and full XP schedule |
| `node --test tests/eirn.test.js` | All destinations reachable from the ferry, wet and dry speed, solo level 20 victory, flood timing through reload, invalid saves and personal rewards |
| `node --test tests/eirn-network.test.js` | A disposable local public realm, standard and compact WebSockets, two players, full story, restart during combat and a full-health Vessa defeat |
| `node --test tests/ascent.test.js tests/gesture.test.js tests/bride.test.js` | Progression and level-scaled fights, mage and enemy motion, veil, trident and equipment variants |
| `node tests/eirn-browser.mjs` after building | Desktop and emulated touch, walking from boat to wedding skiff and Gullwatch, quest hand-in, save, return, a separate altar checkpoint and the encounter HUD |
| `node tests/ascent-browser.mjs` after building | Rank controls, level 100, ascended encounter and phone rotation |

The two-client test sets levels and equipment, and moves accounts between landmarks using test checkpoints. All quest actions and attacks use game messages. The solo fight starts at the same altar with a level 20 mage. Browser checks use fresh local profiles. Neither the walkthrough nor the socket test represents real internet latency or physical-device performance. [The level curve](../design/level-100.md) records exact costs. Time to complete a full 1–100 campaign has not been measured.

[Prepared coastal view](../../previews/eirn-ship.jpg) · [Staged two-mage fight](../../previews/eirn-vessa.jpg) · [Journal](../../previews/eirn-journal.jpg) · [Art provenance](../../ARTWORK.md)
