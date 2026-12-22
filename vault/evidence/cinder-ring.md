---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Cinder Ring verification

[Release guide](../guide/cinder-ring.md) · [Executable requirements](../projects/dark-dance.md)

## Two different measurements

Local production builds on an Apple M2 Pro, Chrome 159 using ANGLE Metal, 1440 × 900 CSS pixels, DPR 2, High preset, automatic shadows and adaptive resolution. These measurements include driver and scheduler noise. They are individual observations on one machine.

| Measurement | 0.28.0 | 0.29.0 |
| --- | ---: | ---: |
| Real loopback realm, signup click to HUD | 1,477 ms | 1,461 ms |
| Longest frame during the arrival window | 500 ms | 383.3 ms |
| Scripted travel fixture, click to HUD | 1,162 ms | 954 ms |
| First Rookhaven jump, peak interval | 100 ms | 83 ms |
| Cathedral door | 33 ms | 17 ms |
| First cathedral interior | 67 ms | 50 ms |
| First Alderwick jump | 67 ms | 67 ms |
| Ashen Crypt entrance and interior | 33 / 17 ms | 17 / 17 ms |
| Embervault | 17 ms | 17 ms |

**Live protocol on loopback.** Run `node tests/frame-profile.mjs mac`. This signs up a disposable player on a temporary WebSocket host. The 0.29.0 sample averaged 60 fps standing, 59.8 fps walking, turning and casting, and 60 fps on the final straight. The movement peak was 50 ms. The longest arrival frame still exceeds the frame budget. The browser reported the same 1800 × 1125 drawing buffer in the two comparison runs. The modest sign-in difference is within normal variation.

**Fixed exploration path.** Run `ROUNDS=5 node tests/travel-profile.mjs mac`. Playwright feeds fixed positions through a replacement socket to the actual production renderer every 1.15 seconds. The route makes hard cuts to towns and doors, then interiors, then returns home. This isolates rendering from changing populations, player timing and transport. Each peak is a frame interval, in rounded milliseconds. The baseline ran twice. Across the 50 stops of the 0.29.0 replay, two intervals exceeded 50.5 ms, both in the first round. The 40 revisits peaked at 33 ms. Peak costs vary with GPU cache warmth and background work. The longer replay does not establish a bound for hours of uninterrupted travel.

## Repeatable checks

- After `npm run build`, use `node tests/cache-browser.mjs` to reproduce the proxy rewriting cache headers. Verify reuse of an unchanged texture, a changed digest, a rejected mismatch, source bundle reuse and revalidation of a mutable portrait.
- Use `node --expose-gc tests/streaming-profile.mjs --cold` and repeat without `--cold`. This measures CPU work with a stub canvas. Count preparation separately. Confirm equivalent triangle counts and bounded forest placement storage. The [streaming tests](../../tests/streaming.test.js) check geometry, the arena chart and interrupted jobs.
- `node tests/controls-browser.mjs` exercises rotation, crowded in-world controls and spell input. The WebKit variant takes `WEBKIT_BIN`. The available test environment emulates desktop, tablet and phone viewports. It cannot certify thermal or GPU behaviour on physical iOS and Android devices.
- `node tests/roster-browser.mjs` and `node tests/ring-browser.mjs` exercise new accounts, slot switching, the optional lessons, mobile jumps, acceptance, damage, yield and exit on isolated loopback worlds. The simulation tests additionally cover restoration, outside penalties, permissions, disconnects, inventory ownership and spectator safety.
- Run `npm test`, `npm run check:vault`, `npm run test:bdd` and `npm run guide:check` from the same checkout. The live realm limit remains 200. No capacity increase is inferred from frame timings.
