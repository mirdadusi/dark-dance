---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# The Cinder Ring implementation guide

Use [the Vaultbench project](../projects/velthrain.md) to start with a behaviour. Open the corresponding requirement and run **Terminal → Run Task → Velthrain · Run open requirement**. The runner reads the Given, When and Then lines straight from the note. Add a failing case in [the step definitions](../../tests/ring-steps.js), fix the smallest owning module and run the complete feature test before changing a view. Run `npm run guide:write` after adding modules and `npm run guide:check` before committing.

## Getting from the title to a street

[DD-054](../requirements/DD-054-streaming.md) and [DD-055](../requirements/DD-055-detail.md) cover the work that fits in a frame. At 60 Hz one frame has about 16.7 ms to process input, update poses, submit rendering work and allow the browser to present it. A complex building can stall even a one-player session.

1. [The browser entry](../../src/main.js) requests the renderer when a player focuses the account form, except in data-saver mode. The player can still read privacy information or delete an account without starting WebGL. The map draws in slices. A solo save supplies its own arrival position. Before online sign-in succeeds the browser can only anticipate Sanctuary.
2. [The slice runner](../../src/render/slices.js) calls a generator until it consumes its time budget, then sends a message to schedule another browser task. A generator preserves its local variables at each yield. If travel beats preparation, finish the same generator synchronously. Publishing half a buffer could draw a wall with missing triangles.
3. [Terrain](../../src/render/terrain-cache.js) prioritises the visible region, reserves space for incoming tiles, and uses spare capacity for common waystone landings. The limit stays at 42 tiles. See [terrain streaming](../design/terrain-streaming.md) for the shared worker deadline, immediate landing fallback and cancellation rules. On eviction, release both the land mesh and the water geometry attached to it. Forest sectors store typed arrays and drop older sectors outside their retention radius. [Street residents](../../src/render/world/city.js) can retire after eight seconds away. Their meshes release shared outfit references through the existing byte-limited pattern cache.
4. [Architecture](../../src/render/world/architecture.js) builds a nearby interior on approach. Large halls retain the two most recent entries. Permanent city plots and story interiors have their own fixed identities. Completed batches can compile against the same lights, tone mapping and render target as the real scene while still detached. [The view](../../src/render/view.js) also prepares the first mage and approaching merchants. The GPU driver can still do work on the first actual draw.
5. The scene resolution setting scales the selected quality tier by 0.75, 1 or 1.25, capped at device pixel ratio and three million mobile or six million desktop pixels. Labels keep a separate allocation. CSS and picking use screen coordinates. Shadow detail can follow the quality tier or be fixed to off, 1024, 1536 or 2048. A fixed high shadow tier can cost frame time even when adaptive resolution reduces the scene buffer.

### Cache ownership

[Vite](../../vite.config.js) derives a SHA-256 revision for each public material. [The static server](../../src/server/static-site.js) checks the exact URL shape, byte limit and revision of the actual bytes. [The worker](../../public/vale-worker.js) may retain up to 16 matching material requests of 1.5 MiB each and 32 generated bundles of 1 MiB each if a proxy rewrites immutable headers. The maximum combined response body allowance is 56 MiB per scope. The browser manages its own HTTP cache separately. A digest mismatch, private or no-store response, redirect, partial range, signed-in API call or invitation must never become a worker entry. Stale versions leave in insertion order. Do not clear the browser profile to fix rendering problems. It can contain solo saves and private party keys.

## One person, several mages

[DD-056](../requirements/DD-056-characters.md) starts at [the authenticated character chooser](../../src/server/characters.js). Slot zero always supplies the login. A legacy save without a slot is already valid. A modern quick sign-in requests the last selected slot. A client without a roster capability returns to slot zero. Roster requests authenticate first and return only appearance, name, level, slot and selection information. Never put a password or a verifier into the roster.

The server holds one active hero per account. A switch moves the old hero, cycle and owned drops to the inactive list, restores the requested hero, updates name lookup and saves before publishing the new state. Inventory, quest progression, appearance, gold and market receipts belong to a slot. The account ID owns friends, clan, blocks, moderation, damage penalties and listing limits. The market must pay even an inactive seller into the correct slot. Siege commitments restrict switching. Test failed writes, two simultaneous selectors, account deletion and old saves with [roster tests](../../tests/characters.test.js) and [a phone browser](../../tests/roster-browser.mjs).

**Rollback warning.** The first extra character advances the public checkpoint to schema 2. Earlier servers reject that file. Keep a consistent, access-controlled pre-upgrade backup and verify a restore in an isolated data directory. After players create alternates, prefer a forward fix or another schema-2-aware build. Restoring an old checkpoint would lose later play. Private party saves retain their own schema.

## Following a jump from input to impact

[DD-057](../requirements/DD-057-first-steps.md) connects [the guide](../../src/client/first-steps.js), [input](../../src/server/realm-input.js) and [the shared trajectory](../../src/core/leap.js). The local choice can be skipped or replayed. A public level-one mage without kills may practise inside the 6 m Sanctuary ward. PvE attacks cannot cross that protection to farm kills or rewards.

The browser sends a jump edge. The server queues it independently of later neutral movement input and consumes it once. At takeoff it records realm time. For a fraction `t` of the 0.74 s flight, lift in metres is `4 × 1.48 × t × (1 − t)`. Both ends are grounded. The apex is 1.48 m. A 1.65 s cooldown prevents chaining. The pose tucks the legs and keeps the foot shadow on the floor. The normal horizontal collision path and camera continue to use ground height.

A fast bolt can pass a mage between two samples. Intersect the whole segment with each eligible standing cylinder using the quadratic discriminant. At the first entry fraction compare lift with the projectile height plus clearance. Continue to the next eligible contact when the shot passes underneath. The renderer uses the same height curve and aligns the arrow shaft with its tangent. Fire blasts and heavy Warden slams remain area threats. The test suite covers the apex, early and late inputs, grazing two targets, frozen mages and a saved midair jump.

## Consent, combat and recovery

[DD-058](../requirements/DD-058-duels.md) separates [the server rules](../../src/core/arena.js), [the interaction panel](../../src/client/arena-ui.js) and [the arena artwork](../../src/render/cinder-ring.js). The ring has a 17 m walkable radius. Its repeated bays share geometry, and the camera can hide obstructing foreground sections. The renderer turns to the opponent once at the starting cut, preserving free rotation afterwards.

Two available mages within 15 m must share the same mode. A challenge ID binds the response to the intended pair. Invitations follow privacy and block rules and expire after 30 seconds. Acceptance gives a three-second countdown, then up to 90 seconds to fight. Only the opponent can take duel damage. The server tags bolts with the match serial and discards them at the end. Connected spectators and monsters cannot collect training rewards. A field fight also ends if players separate by over 26 m or a monster interrupts it.

Preserve each real health, mana, cooldown and position snapshot through a match and project it into saves. A match can end on victory, timeout, yield, disconnect or interruption. Only a field finishing blow sets the winning account’s temporary mark. Its damage multiplier is 0.75 for 120 seconds of realm time, except in training and castle sieges. Test on a disposable two-player realm with `node tests/ring-browser.mjs`. For the privacy, block and bystander cases run `node --test tests/arena*.test.js`.

See the [verification report](../evidence/cinder-ring.md) for reproduction commands and remaining costs.
