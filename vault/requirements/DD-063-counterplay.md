---
id: DD-063
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Combat
status: active
---

# Parry one direct spell and time a counterattack

Give duel opponents a readable defensive action. The server owns the exact interception and reply windows. Observers see the movement without gaining access to private timers.

## Acceptance criteria

```gherkin
Scenario: One reply
  Given a duellist who raised Frost Nova at ten seconds
  When a direct shot arrives just inside the guard
  Then only the first immediate reply gains half its power again

Scenario: Boundary
  Given a duellist who raised Frost Nova at ten seconds
  When the shot arrives exactly half a second later
  Then the guard has expired and the reply is ordinary
```

## Decisions

[Implementation guide](../guide/languages.md)

## Implementation

[core/arena.js](../../src/core/arena.js) · [core/sim.js](../../src/core/sim.js) · [render/motion/duel-motion.js](../../src/render/motion/duel-motion.js) · [render/spells/duel-effects.js](../../src/render/spells/duel-effects.js) · [net/hero-snapshot.js](../../src/net/hero-snapshot.js)

## Verification

[Steps](../../tests/words-steps.js) · [frost-ward.test.js](../../tests/frost-ward.test.js) · [duel-motion.test.js](../../tests/duel-motion.test.js) · [ring-browser.mjs](../../tests/ring-browser.mjs) · [Measurements](../evidence/words.md)
