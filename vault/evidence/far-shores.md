---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# The Far Shores · 0.20.0

The [Vaultbench project](../projects/dark-dance.md) contains 20 requirements with 45 executable examples. Seven examples cover this milestone. The [expedition design](../design/far-shores.md) marks future geography and network rules separately from current features.

| Question | Evidence and reproduction |
| --- | --- |
| Can a design accidentally take a player to an unfinished region? | [DD-018](../requirements/DD-018-far-shores.md) checks twelve distinct stops, references to six existing bosses, unchanged expedition records and the absence of travel actions. Compare the [Atlas](../../previews/shores-atlas.jpg) with the [open routes](../../src/client/atlas/crossings.js). |
| Can a player practise without a partner? | [DD-019](../requirements/DD-019-rehearsal.md) covers the solo and assisted patterns, deadlines, early strikes and retry. A [clock test](../../tests/shore-light.test.js) covers one second split across ten frames. The [practice panel](../../previews/shores-rehearsal.jpg) always identifies the simulated partner. |
| Does the UI work with touch and mouse? | Run `node tests/shores-browser.mjs` after a build. The [browser tour](../../tests/shores-browser.mjs) selects every stop, finishes six solo and six assisted patterns, retries a mistake, compares the entire local mage record before and after the Atlas, then inspects all five spells with the slow control active. It covers desktop, portrait and landscape layouts. To repeat on WebKit, set `WEBKIT_BIN` to the installed Playwright WebKit executable. |
| Is the existing cast preserved? | [DD-020](../requirements/DD-020-combat-detail.md) checks all six looks and worn gear. Inspect the [visual guide](../design/shores-art.md) and run `node --test tests/likeness.test.js tests/choreography.test.js tests/bestiary.test.js tests/shore-light.test.js` for eye clearance, equipment, arm motion, casts, interrupts, fur, jaws and material separation. |

The initial browser tour found a desktop navigation overflow. The Atlas now uses a dedicated page selector. A visual check of Tempest showed the raised staff leaving the frame. The camera now compensates for that spell and for dwarf height. A failing material test also exposed an unchanged weapon halo during a cast. The rig now switches between cached tints and restores its own finish. Comparing the same rig at two speeds caught an alternating wrist movement. Live mages still vary the sweep direction between casts. The Codex now keeps a consistent sweep direction for comparison.

Use `npm run check:vault`, `npm run test:bdd`, `npm test` and `npm run test:browser` from the checkout. The [mobile check](../../mobile/checks/cross-platform.mjs) uses device emulation. This release adds no public capacity benchmark. The existing ceiling remains 200 simultaneous players. No live cooperative encounter or reward is enabled for the Far Shores.
