---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# From specification to a working change

Start with the [3D development course](guide/start.md) for your first change. The [architecture walkthrough](guide/architecture.md) and [source map](guide/source-map.md) show which files to open. After a code change run `npm run guide:write`, inspect the Markdown diff and check it with `npm run guide:check`. The VS Code task **Dark Dance · Rebuild source map** does the same generation. Run `npm run guide:lab` when changing the bridge exercise.

Open the folder containing `package.json` in VS Code. Select **Vaultbench → Projects → Dark Dance**. The project record puts new requirements under `vault/requirements` with prefix `DD`. The source, tests and vault live in the same workspace. Use **Connections** on a source file to find requirements affected by a change.

For [Othrys](design/othrys.md), trace [one boss handoff](guide/othrys.md) through [DD-047](requirements/DD-047-axle.md), [its steps](../tests/othrys-steps.js) and [the two-account check](../tests/othrys-network.test.js). A chart, a rehearsal and a live room can use the same wording while observing different clocks. Check both versions after changing a cue.

To work on [Mireth](design/mireth.md), start with [the street register](requirements/DD-042-orchard.md). Follow [its steps](../tests/mireth-steps.js), [the engineering walkthrough](guide/mireth.md) and [the verification notes](evidence/orchard-below.md). Use the two-client checks for changes to cue timing.

For a complete expedition, start with [A Bell in the Grass](design/avara.md). Follow [a gust from the server to the screen](guide/avara.md), compare [the eight scenarios](../tests/avara-steps.js) with their requirements, then run the [two-client and browser checks](evidence/bell-in-the-grass.md).

For a performance issue, start with [a frame](guide/frame-time.md). Reproduce on a quiet machine with the same viewport and a single local realm account. Compare the longest frame, slow frames and movement between packets together. Keep the [measurements](evidence/steady-stride.md) separate from deterministic assertions.

For a worked graphics example, follow [DD-035](requirements/DD-035-moving-sky.md) through [the light calculation](design/moving-sky.md), [its executable steps](../tests/heavens-steps.js) and [the GPU comparison](../tests/sky-light-browser.mjs). For an example of a proposed world with working practice controls, use [DD-034](requirements/DD-034-sky-trials.md) and [The Moving Heavens](design/moving-heavens.md).

## 1. Specify the behavior

Use **New requirement** in a category. Keep its generated ID and project reference. Start with one observable outcome and a concrete exception. Describe ownership, timing and what must survive reconnection where relevant. Check the [architecture](design/architecture.md) and attach an existing design decision or create a new one. Use the [authoring guide](templates/change.md) and the [control example](requirements/DD-003-controls.md).

## 2. Describe a failing example

Add a fenced `gherkin` example to the requirement. The repository runs a small, deliberately strict subset. Each scenario has a title and exactly one Given, When and Then. Separate scenarios with a blank line. The words after each keyword match a function in the [step definitions](../tests/behaviour.test.js). Each example gets a fresh context. Spell out distinct states in distinct steps. There is no separate copy of the scenario to keep in sync.

Save the requirement, keep its editor active and choose **Terminal → Run Task → Dark Dance · Run open requirement**. The task only accepts files directly inside the requirements folder. Run `npm run test:bdd` for the whole vault. To select one story by ID in a terminal use `node --test --test-name-pattern=DD-003 tests/behaviour.test.js`. An unknown step identifies missing glue. Add the step, then verify the test fails for the intended behavior before implementing it.

## 3. Develop with tests

1. **Red.** Write the smallest failing test at the relevant boundary. For example, queue eight orders, stop sending input and advance eight 50 ms ticks. Inspect the final order. This uncovered a bug where idle expiry erased accepted orders.
2. **Green.** Implement the smallest rule that passes. Run the focused suite, such as `node --test tests/traffic.test.js`. Keep real sockets and wall time out of deterministic tests.
3. **Refactor.** Extract the stable rule and rerun the scenario and related tests. The movement lease now lives in [realm input](../src/server/realm-input.js). Follow the [clock specification](requirements/DD-001-clock.md) when changing server timing.

In **Terminal → Run Task** choose the requirements check, examples, focused watch, or all tests. The watch task runs Node tests in watch mode. Rerun the examples after editing Markdown because Node watches imported modules.

## 4. Verify the change and record evidence

Run these commands from the game root. Use `npm ci` once for a fresh checkout. The development suite assumes Node 22 or later. Browser tests use Playwright Chromium or locally installed Chrome.

| Run | Evidence |
| --- | --- |
| `npm run check:vault` | Project membership, IDs, internal references, code links, executable scenario structure |
| `npm run test:bdd` | All examples from the vault |
| `npm test` | Domain tests, behavior scenarios, socket tests and vault checks |
| `npm run profile:frames -- mac` | Measure one local account after a production build. Use `phone` or `tablet` to switch layouts. |
| `npm run test:browser` | Build and browser journeys, including armor inspection and combat |
| `npm run profile:realm` | Simulation and projection cost for 1,000 synthetic mages, without network I/O |

For capacity work also follow the [load procedure](capacity.md). For animation changes attach a real in-engine capture with the equipment, camera and hit phase recorded. Use **Link to Code** for the implementation and test. In the project dashboard, **Connect verification** records the revision, result, scope and evidence. Use **Connect review** only for an actual decision on that snapshot. A passing test is independent of human review.

## Decisions

[Simulation and delivery](design/ADR-001-realm.md) · [Character animation](design/ADR-002-rigs.md) · [Expedition architecture review](design/ADR-004-expeditions.md)

## Verification

[Current checks](evidence/hour-without-stars.md) · [Lethra](design/lethra.md) · [Lunar examples](../tests/lethra-steps.js) · [Dhoram](design/dhoram.md) · [Selka implementation](design/selka.md) · [River examples](../tests/selka-steps.js)

[Far Shores evidence](evidence/far-shores.md) · [Walk through DD-019](requirements/DD-019-rehearsal.md) · [Rehearsal steps](../tests/shores-steps.js) · [Workspace tasks](../.vscode/tasks.json)
