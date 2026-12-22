---
id: DD-052
type: requirement
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Reuse assets across visits

Keep private data and mutable art outside the public bundle cache.

## Acceptance criteria

```gherkin
Scenario: Choose what stays on the device
  Given a returning player behind the shared proxy
  When the server checks each small response for reuse
  Then only the named build chunk can enter the local bundle cache
```

## Decisions

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/server/static-site.js) · [Worker](../../public/vale-worker.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Browser check](../../tests/cache-browser.mjs) · [Results and limits](../evidence/steady-stride.md)
