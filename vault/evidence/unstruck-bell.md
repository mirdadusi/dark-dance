---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# The Unstruck Bell · 0.22.0

[Journey](../design/dhoram.md) · [Guide](../guide/start.md) · [Project](../projects/dark-dance.md)

## What the tests exercise

| Check | Evidence and limits |
| --- | --- |
| [Solo route](../../tests/dhoram.test.js) | A level 36 fixture moves along guided paths, handles guards and fights both full-health bosses. It restores checkpoints and uses the lift home |
| [Two real sockets](../../tests/dhoram-network.test.js) | Both players operate the machinery, restart during a high note and return the clapper. The test sets levels and positions in isolated saves between stops. Actual actions, progression and combat use the server |
| [Browser journey](../../tests/dhoram-browser.mjs) | Chromium and WebKit pass desktop and phone layouts. A fresh solo session travels through Orsava to Dhoram, reads the journal and reloads. Targeted save fixtures exercise gates, fork, lifts and attack windows |
| [World](../../tests/dhoram-art.test.js) and [actors](../../tests/foundry-cast.test.js) | Geometry, safe paths, shading, rig and animation contracts. The staged [portraits](../../previews/dhoram-cast.jpg) and [boss poses](../../previews/dhoram-combat.jpg) expose visible quality for review |
| [Executable specifications](../../tests/dhoram-steps.js) | DD-025 through DD-028 bring the suite to 28 requirements and 62 passing scenarios |
| [Source review](../guide/architecture.md) | 442 indexed source, test and configuration entries. The graph reaches all 273 game files with no cycles. The simulation closure is independent of rendering, Node adapters and the DOM |
| [Teaching lab](../../tests/learning-lab.mjs) | Real movement, orbit, single tick, storm damage, safety and phone width in a disposable development session |

The 30 browser journeys in [package.json](../../package.json) ran in groups during this milestone. Dhoram was repeated against the final production bundle. The WebKit journey used the development server. Device layouts and web views are emulated. No new signed app or physical-device performance result follows from these checks.

## Release checks

All 519 Node tests passed with no skips. The Vaultbench project in VS Code listed 61 documents, including 28 requirements, and opened the beginner guide. The production build and notices check passed. The notices inventory includes seven shipped packages, 43 tool packages and 15 texture maps.

## Compatibility and packaging

Three disposable worlds created by the previous 0.21 source at commit `0a44652` were serialized, read by 0.22 and saved again. They covered the Vale starting point, the Veyra berth and an active Drowned Mill fight. Equipment, mage appearance, gold, level, HP, XP, coordinates and Selka stage matched at load. The Veyra mage boarded the new cage. The mill mage operated the next lever without restarting the fight. No player saves were used.

The cross-platform test used WebKit and Chromium with device profiles. Two clients exchanged chat, rotated and accepted an elder quest. The WebKit mage signed in on Chromium at the same waterfall. The bundled 0.11.0 Android debug APK and iOS Simulator ZIP are existing wrappers that fetch the hosted game. The web release leaves store artifacts unchanged.

## Reproduce

```sh
npm run guide:check
node tools/code-atlas.mjs --audit
npm run check:vault
npm run test:bdd
npm test
npm run guide:lab
npm run build
node tests/dhoram-browser.mjs
```

For the full game run `npm run test:browser` with sufficient free storage and cached browser binaries. Keep CPU-heavy test groups separate. Use the existing [capacity record](drowned-horizon.md) for admission decisions. The live limit remains 200 simultaneous players. No new load certification is claimed here.
