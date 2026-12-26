---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Words of the Vale

Open this checkout as the VS Code workspace. In **Vaultbench → Projects → Velthrain**, follow DD-059 through DD-063. Each requirement links its implementation and tests. The examples in Markdown run as part of `npm run test:bdd`. The [evidence](../evidence/words.md) distinguishes browser timings from unit checks.

## Follow one word

Take the question a new player sees under the map. In [First steps](../../src/client/first-steps.js), look for `ring.newToTheVale`. Its identifier stays stable when an editor changes the English copy. Compare [English](../../src/i18n/en/ring.json) and [Czech](../../src/i18n/cs/ring.json). The click still dispatches `tutorial`. Rewording a sentence cannot invalidate a save, an invitation or a chat channel.

1. [The locale module](../../src/i18n/index.js) reads `dd.language` once. An explicit device choice wins over the browser. The default is English except on Czech devices. A missing Czech bundle falls back to English. A missing key falls back to the English string, then the ID.
2. [The shell](../../src/client/language.js) fills text-only nodes and accessible names from the data attributes in [index.html](../../index.html). It sets the document language before the first dialog. Canvas nameplates use the same catalog. Latin Extended font subsets supply Czech accents.
3. Sign-in changes language immediately by reloading. During play the player explicitly chooses **Save & return to title**. This lets module-level text and controls change together. Re-entering the game uses the same solo save or the original public account. A language choice stays in this browser or app.
4. [The realm](../../src/rooms.js) sends one set of messages to all players. Shared village, street and city scripts reference only [canonical quest data](../../src/i18n/en/quests.json). The simulation can read [English notice data](../../src/i18n/en/notices.json) to send a fallback alongside the stable ID and parameters. It cannot import the client selector. The [dependency check](../../tests/milestone-steps.js) enforces that boundary.
5. The compatibility functions `label` and `message` map allowlisted descriptions and existing system notifications to translated text. Exact matches take priority, followed by anchored templates with named values. Unknown text passes through. Keep names, passwords, private codes, commands, item IDs, user chat and player-created clan names out of this adapter. A new protocol event should carry a stable type and values, so the view can call `t` directly.

## Add a message or language

Write a failing example first. For a new translation, edit the appropriate JSON in both locale folders. Use a complete sentence with named slots so another language can change word order. For example, `t('game.wares', { name })` puts the merchant in different positions. Do not construct English possessives in JavaScript. Keep tags in the template. Use textContent for plain values and escape every dynamic player value before interpolation into HTML. Substitution is single-pass, including dollar signs and braces in names.

Use `plural('game.points', n)` for quantities. English distinguishes one and other. Czech integers use one, few for 2–4 and other including 0, 5 and 21. Use a many form when introducing fractions. Never append a suffix to a translated label. Compare both [base catalogs](../../src/i18n/cs/base.json) and [grammar tests](../../tests/languages.test.js).

For a third language, copy the structure of [the Czech registration](../../src/i18n/cs/index.js), register its literal dynamic import in the resolver, add the option in [the selector](../../src/client/language.js) and extend the parity tests. Choose a language tag accepted by Intl.PluralRules. Add its fonts and test small screens. Keep **Velthrain**, **The Ashen Vale**, **The Cinder Ring**, character and location names, named spells and relics recognizable across a party. Use conversational singular Czech. Keep legal license text intact. Some older descriptions, combinations of system messages and artwork labels still use English. Move them into domain catalogs as they are edited.

Run `npm run check:i18n`, then build and run `node tests/languages-browser.mjs`. That test signs up two disposable users named Friends and World and sends text that resembles game UI. The users must see their own language while both see the original chat. Use `WEBKIT_BIN` for the WebKit run. Set `DD_CAPTURES=1` for review images under test-results.

## Verify the names players hear

After building, run `node tests/accessibility-browser.mjs` with Chromium and again with `WEBKIT_BIN` pointing to the installed Playwright WebKit executable. This local walkthrough queries controls by role and language, exercises the English keyboard route and the Czech touch layout, and verifies that the sound button exposes its current state. Keep button names stable while their pressed state changes. [Menu focus](../design/menu-focus.md) explains how a returning player gets back to the control that opened a dialog and which checks need a real device.

## Follow one frame

An animation frame on a 60 Hz display has about 16.7 ms. Geometry creation, shader linking, image decoding, GPU uploads and scene presentation have different costs. A fast simulation can still miss a frame. In [the frame probe](../../tests/frame-profile.mjs), compare browser animation gaps from registration through the first six seconds against the separate stream of visible world draws. The latter excludes the loading screen. Check entry time as well. A short animation gap can coexist with slow total loading.

* [The scheduler](../../src/render/slices.js) resumes a generator in small tasks. Each yield is a point where the browser can service input. During a crossing the same job can be finished synchronously. A partially built mesh never enters the scene. The normal frame loop stays synchronous.
* [The realm](../../src/render/realm.js) assembles terrain, forests and structures progressively. Pointer hover, keyboard focus and touch on a route start preparation at that destination. A change of route supersedes the older preview. [The terrain cache](../../src/render/terrain-cache.js) protects terrain in view while releasing old geometry. Cold teleports can still require immediate work.
* [The loading helpers](../../src/render/loading.js) track loader batches and use weak references to deduplicate uploads. Decoding can overlap other work. Each GPU upload gets its own turn. An incomplete texture can be retried. Fences use zero-timeout polling between tasks and release their sync handles even on failure. Never block a frame waiting for a GPU.
* [The renderer](../../src/render/view.js) uses the real arrival snapshot for nearby actors, gear and camera. Material preparation uses the same lighting and render targets as the [film passes](../../src/render/motion/film.js). Loading yields between stages. Departure invalidates outstanding work. Resolution, models, shadows and the player's adaptive-quality choice keep their usual settings.

Compare `ROUNDS=3 npm run profile:travel -- mac` with the ordinary walking sequence in `node tests/doors-browser.mjs`. The first delivers abrupt packed states, bypassing ordinary route selection. [Travel previews](../design/travel-preparation.md) can still begin at the destination prompt. The second follows the playable streets, cathedral and observatory. A route that passes one can still stutter in the other. See [the frame-time guide](frame-time.md) for additional diagnostics.

## Follow one parry

Challenge another player in The Cinder Ring with **F2** or the game menu. At the start of a duel, cast **Frost Nova** just before a direct bolt reaches you. A successful interception triggers a hand movement, an ice effect and a two-second Arc Bolt cue. Cast once during that window. Explosions and extra relic projectiles remain dangerous. A jump and a parry answer different threats.

[The simulation](../../src/core/sim.js) tests the swept contact time against [the duellist's timers](../../src/core/arena.js). The half-second window excludes its end point. Interception consumes the guard immediately. The next primary Arc Bolt inside two seconds gains 50% damage once. The opposing shot must belong to this duel and the correct rival. Timers belong to the duel and are never saved. [Motion](../../src/render/motion/duel-motion.js) blends a palm catch, shoulder recoil and return stroke into the existing rig. It has no authority over damage. Verify the [timing and multiplayer tests](../../tests/frost-ward.test.js) before changing any duration.

## Working loop

Change a linked acceptance example in Vaultbench, run it to see the failure, add a focused regression, then implement the smallest behavior that passes. Run `npm run test:bdd`, `npm run check:vault` and `npm test`. Run `npm run guide:write` after source changes and inspect the [source map](source-map.md). The map tracks JSON and JavaScript imports. For timing changes, repeat an identical browser route with a fixed preset and record device, viewport, buffer, worst frame, percentile and limitations.
