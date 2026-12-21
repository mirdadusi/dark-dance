---
id: DD-001
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Realm
status: active
---

# Realm clock

Every spell, effect, movement and cooldown advances on the same authoritative clock. A short stall must recover without skipping collision checks, expiring a tap twice or making a player wait for a catch-up packet per tick.

## Acceptance criteria

```gherkin
Scenario: Recover a delayed frame without changing the combat step
  Given a fresh 20 Hz clock
  When the next service runs 160 ms after startup
  Then the simulation owes 3 fixed steps and the next tick is due at 200 ms

Scenario: Recover ten ticks over three callbacks
  Given a fresh 20 Hz clock
  When the next callbacks occur at 515, 530 and 545 ms
  Then the clock delivers four, four and two ticks and waits until 550 ms

Scenario: Bound the work after a long pause
  Given a fresh 20 Hz clock
  When the server wakes after one minute
  Then only four fixed steps run and the next tick is in the future
```

## Decisions

[Simulation and delivery](../design/ADR-001-realm.md)

## Implementation

[Fixed step clock](../../src/server/realm-clock.js) · [Room adapter](../../src/rooms.js)

## Verification

[Executable examples](../../tests/behaviour.test.js) · [Load exercise](../../tests/realm-capacity.mjs)

[Iron Vigil test record](../evidence/iron-vigil.md)
