---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Velthrain · Your first 3D game

**New to the codebase?** Find your symptom in the [architecture guide](stability.md#find-the-owner-of-a-change). Trace an outfit through [the graphics cache](client-lifetime.md) or a potion through [the room and its save](realm-architecture.md). Each path includes a practical test.

You can start with ordinary JavaScript. Imagine a small tabletop with a paper map, a clock and a list of pieces. In Velthrain, the map is numeric, the clock advances in steps, and each piece has an entry in memory. The game decides where the pieces may go before drawing them. You can learn that half of the game with no graphics hardware at all.

**A small first project.** [Turn the meridian needle](lethra.md) in a temporary world. Follow the button through the simulation and save file to the compass on the screen and the brass marker in Halion.

**Follow a returning player.** Try [Safe Return](safe-return.md) to trace a saved outfit to its first visible frame, load a Blender prop and see how a two-player encounter survives a restart. Read the [test record](../evidence/safe-return.md) for what to measure on your own computer.

## Your first ten minutes

1. Open the **velthrain** directory in VS Code. It contains [package.json](../../package.json). Use Node.js 24 or 26. On a fresh checkout run `npm ci`. If dependencies are already installed, start at the next step. For a ready-to-play ZIP, install development dependencies before trying the labs.
2. Run `npm run dev` and leave this terminal open. Open [the bridge lab](http://127.0.0.1:4177/tools/learning-lab.html). Use the address printed in the terminal if you changed the port. The lab is a local development page. The production server only serves the built game.
3. Click **Step 50 ms**. The clock moves from 70.00 to 70.05. Click **Run clock**. Read the health change when lightning strikes at 72. Reset and click **Find shelter**. Position X increases past 5205 while health stays full. Try rotating 90° and holding the up arrow. A different direction in the world now feels forward on the screen.
4. Open [learning-lab.js](../../tools/learning-lab.js). Find `tick`, set a breakpoint on `step` in the browser's Sources panel, and click **Step 50 ms**. Inspect `p.x`, `input` and `w.time`. Step over the line. The same object now contains the new values. The renderer reads those values in `show`. The golden capsule is a measurement aid. The real mage has a skeleton and armor.
5. Open [the game](http://127.0.0.1:4177/). Enter solo, open the world map, then the Atlas. Rehearse a boss in **The Far Shores → Dhoram**. Compare that practice clock with the [playable route](../design/dhoram.md). A rehearsal cannot spend a scroll, kill an enemy or advance your quest. Stop the local process with Ctrl+C when finished.

**No display available?** The following example changes only an in-memory world. Run it in a second terminal at the project root. With PowerShell you can save the JavaScript between the two JS markers as a temporary `.mjs` at the root and run it with Node.

```sh
node --input-type=module <<'JS'
import { createWorld, join, step } from './src/core/sim.js'
import { DHORAM } from './src/expeditions/dhoram/dhoram-plan.js'
for (const offset of [0, 6]) {
  const w = createWorld()
  const p = join(w, 'me', 'Rune')
  // Skip the new mage's first second of protection in this short fixture.
  Object.assign(p, { x: DHORAM + offset, z: 170, safe: 0 })
  w.time = 71.98
  const hp = p.hp
  const events = step(w, {}, 0.05)
  console.log(offset, w.time.toFixed(2), hp - p.hp, events.map(e => e.type))
}
JS
```

Predict which row loses health before running it. Expect 22 HP lost at the centre and 0 at the edge for this unequipped mage. Now change the offsets to 4.99 and 5. The comparison in [exposed](../../src/expeditions/dhoram/dhoram-plan.js) uses a strict inequality. At exactly five metres the mage is sheltered. This is a useful first boundary test.

## Reading path

| You want to learn | Open | Experiment |
| --- | --- | --- |
| Who decides what happened? | [Architecture and code review](architecture.md) | Trace one lever from tap to draw |
| How can a 2D control move through 3D space? | [Motion, collision, routing and aim](physics.md) | Predict the result of a diagonal input |
| Why does a scene look three dimensional? | [The rendering pipeline](renderer.md) | Relate a surface to a normal and a light |
| How is an existing face, armor set or attack built? | [From a vertex to a spell](characters.md) | Inspect the cast and change one joint |
| How can I edit existing art by hand? | [Four reversible edits](handcraft.md) | Change an ear, armor, a floor or Fireball |
| Will an external model or animation fit? | [Import workshop](art-workshop.md) | Compare a GLB against a mage, then attach it to Sada’s prism |
| What should we fix before the next release? | [Architecture and game design](review-030.md) | Follow a failed save through a clan action |
| What can we sell or redistribute? | [Commercial release and naming](commercial-readiness.md) | Check rights for an external model |
| How do I work on a city without trapping players? | [Building environments](environment.md) | Compare a lot and its collision footprint |
| How do spells, drops and levels fit together? | [Gameplay recipes](gameplay.md) | Follow one cast, then change one rule in a scratch branch |
| How do two people solve a timed boss? | [Encounter rules](encounters.md) | Interrupt a cue and test recovery |
| What survives a disconnect? | [Online rooms and saves](network.md) | Follow a pair of test clients |
| What changes on a phone? | [Clients, controls and packaging](platforms.md) | Compare browser and native startup |
| Where is a specific implementation? | [Complete source map](source-map.md) | Find an export, its callers and direct tests |
| How does a requirement become a release? | [Vaultbench workflow](../workflow.md) | Run one written example against real code |

## A vocabulary for debugging

| Word | Meaning here |
| --- | --- |
| Entity | A thing with state, such as a mage, bolt or monster. A mesh can be part of an entity. |
| Vector | Numbers with direction and length. Subtract the origin from a destination to get a displacement. |
| Transform | Position, rotation and scale relative to a parent. The hand inherits the arm's rotation. |
| Mesh | Points joined into triangles, with a material that tells the graphics processor how to shade them. |
| Rig and pose | A hierarchy of joints and their current transforms. A time function can pose a rig procedurally. |
| Tick, frame, packet | An interval of game logic, a displayed picture, a message over the network. Expect different rates. |
| State and event | A continuing fact such as remaining health and a moment such as being hit. A late join needs the fact. |
| Authority | The process allowed to decide the result. In solo it is this browser. In a room it is the host. |

## If you get stuck

- **Connection refused** usually means no process is listening at that host and port. Check the first terminal for an error. For a port conflict start `PORT=4188 npm run dev` and visit port 4188. On a phone, loopback means the phone itself. Use the published URL for ordinary play.
- **An import fails after a move**. Run `npm run guide:write` and read the first missing path. Check filename case. Verify the app from a production build too.
- **A map button works in solo only**. Trace input validation, room membership and the return packet in the [network chapter](network.md). Never debug by copying a public world into a client.
- **The game runs but the drawing is blank**. Check WebGL 2 and the first shader error. Try the lab and the Node example separately to isolate rules from drawing.
- **You need a clean fixture**. The automatic tests use their own saves. Use a disposable browser context for manual work. Never clear a player's storage to fix a test.

## Before your first change

Select **Vaultbench → Projects → Velthrain**. Open [DD-025](../requirements/DD-025-dhoram.md) and run **Terminal → Run Task → Velthrain · Run open requirement**. Follow the links into the rules and tests. The first useful change can be an additional failing boundary example. Read [the testing sequence](../workflow.md) for the next steps.

Use `node tools/code-atlas.mjs src/world/land.js` to print its imports and callers. After a source edit run `npm run guide:write` and review the generated changes. The guide checker reads actual code. Do not hand-edit its table.
