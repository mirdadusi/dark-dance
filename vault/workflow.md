---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# From specification to a working change

For a release candidate, follow [DD-081](requirements/DD-081-release.md) and [the release checks](design/release-checks.md). Freeze the web build once, verify it again after testing and record a decision per channel with unresolved issues, device feedback and measured limits. Keep private observations, credentials and saves outside the vault.

Whenever a change crosses a process, resource, storage, authority or trust boundary, update the [architecture map](guide/stability.md) and the affected client or server chapter alongside the requirement. Identify the owner, lifetime, failure behavior, test, evidence and rollback. Run `node tools/code-atlas.mjs --audit` and review the source inventory. [DD-027](requirements/DD-027-repository.md) checks its counts and keeps load fixtures and operator commands outside the runtime paths.

Start with the [3D development course](guide/start.md) for your first change. The [architecture walkthrough](guide/architecture.md) and [source map](guide/source-map.md) show which files to open. After a code change run `npm run guide:write`, inspect the Markdown diff and check it with `npm run guide:check`. The VS Code task **Velthrain · Rebuild source map** does the same generation. Run `npm run guide:lab` when changing the bridge exercise.

Open the folder containing `package.json` in VS Code. Select **Vaultbench → Projects → Velthrain**. The project record puts new requirements under `vault/requirements` with prefix `DD`. The source, tests and vault live in the same workspace. Use **Connections** on a source file to find requirements affected by a change.

For [Othrys](design/othrys.md), trace [one boss handoff](guide/othrys.md) through [DD-047](requirements/DD-047-axle.md), [its steps](../tests/othrys-steps.js) and [the two-account check](../tests/othrys-network.test.js). A chart, a rehearsal and a live room can use the same wording while observing different clocks. Check both versions after changing a cue.

To work on [Mireth](design/mireth.md), start with [the street register](requirements/DD-042-orchard.md). Follow [its steps](../tests/mireth-steps.js), [the engineering walkthrough](guide/mireth.md) and [the verification notes](evidence/orchard-below.md). Use the two-client checks for changes to cue timing.

For a complete expedition, start with [A Bell in the Grass](design/avara.md). Follow [a gust from the server to the screen](guide/avara.md), compare [the eight scenarios](../tests/avara-steps.js) with their requirements, then run the [two-client and browser checks](evidence/bell-in-the-grass.md).

For a performance issue, start with [a frame](guide/frame-time.md). Reproduce on a quiet machine with the same viewport and a single local realm account. Compare the longest frame, slow frames and movement between packets together. Keep the [measurements](evidence/steady-stride.md) separate from deterministic assertions.

For a worked graphics example, follow [DD-035](requirements/DD-035-moving-sky.md) through [the light calculation](design/moving-sky.md), [its executable steps](../tests/heavens-steps.js) and [the GPU comparison](../tests/sky-light-browser.mjs). For an example of a proposed world with working practice controls, use [DD-034](requirements/DD-034-sky-trials.md) and [The Moving Heavens](design/moving-heavens.md).

## Zero additional cost

Run development and tests on existing equipment. Never add a paid service, a metered overage or a trial with automatic billing. Use an existing host only when its allowance covers compute, storage and transfer for the planned operation. Otherwise run the [local workload](capacity.md#local-endurance) and record what remains unverified.

Both GitHub Actions jobs require an explicitly public repository and use the standard Ubuntu runner. A private, internal or unconfirmed repository skips the job before GitHub assigns a runner. Keep endurance manual and avoid persistent Actions caches and artifact uploads. Review new actions and runner labels for [billing impact](https://docs.github.com/en/billing/concepts/product-billing/github-actions). A [skipped job can appear successful](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-jobs-with-conditions). Inspect the job steps before recording a result. For a private checkout run the same Node commands locally. Keep a separate [spending limit](https://docs.github.com/en/billing/how-tos/set-up-budgets) where the repository owner has enabled one. Workflow guards cover only the revisions containing them.

## Keep the design current with the game

Every change a player can see, hear or feel belongs in the relevant Vaultbench section in the same change as the code. Start with **Connections**, search for the rule it replaces, and extend its existing requirement and design note. Create a requirement for a new independent behavior. Update each affected section when the change crosses boundaries.

| What changed | What the next developer needs |
| --- | --- |
| Combat, economy, progression or saves | Before and after values, rationale, authority, caps, old save conversion and a repeatable example |
| Character, scene, water, camera, effects or sound | Where the change applies, visual or audio intention, exceptions, measured cost and how to reproduce |
| Controls, interface or responsiveness | Input method, device and quality, player feedback, thresholds and what remains untested |
| Realm, multiplayer or content | Ownership, persistence, reconnect behavior, tuning, interactions and failure paths |

Keep active tables, guides and player instructions consistent. Preserve historical evidence as a dated observation. Link new records from the [project](projects/velthrain.md). A tester log alone cannot define current behavior. During review, trace each visible code change back to its section, executable example and evidence. Record any missing device verification. Keep report IDs, messages, credentials and identifiable traces private.

## 1. Specify the behavior

Use **New requirement** in a category. Keep its generated ID and project reference. Start with one observable outcome and a concrete exception. Describe ownership, timing and what must survive reconnection where relevant. Check the [architecture](design/architecture.md) and attach an existing design decision or create a new one. Use the [authoring guide](templates/change.md) and the [control example](requirements/DD-003-controls.md).

## 2. Describe a failing example

Add a fenced `gherkin` example to the requirement. The repository runs a small, deliberately strict subset. Each scenario has a title and exactly one Given, When and Then. Separate scenarios with a blank line. The words after each keyword match a function in the [step definitions](../tests/behaviour.test.js). Each example gets a fresh context. Spell out distinct states in distinct steps. There is no separate copy of the scenario to keep in sync.

Save the requirement, keep its editor active and choose **Terminal → Run Task → Velthrain · Run open requirement**. The task only accepts files directly inside the requirements folder. Run `npm run test:bdd` for the whole vault. To select one story by ID in a terminal use `node --test --test-name-pattern=DD-003 tests/behaviour.test.js`. An unknown step identifies missing glue. Add the step, then verify the test fails for the intended behavior before implementing it.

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
