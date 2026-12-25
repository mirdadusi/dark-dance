---
id: DD-052
type: requirement
project: '[[vault/projects/velthrain]]'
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

Changing a developer command must leave the downloaded JavaScript unchanged. Publish only the game version from the package manifest. See the [build boundary](../guide/platforms.md) and [production startup check](../../tests/mobile-startup-browser.mjs).

The separate terrain cache may reuse a 1K JPEG or 512 × 512 WebP only with the exact build digest and origin confirmation. Limit this cache to 16 entries across both tiers. Mismatched revisions, invitations and other query strings bypass it. See [texture delivery](../design/texture-delivery.md) and [browser storage](../guide/platforms.md).

[How a frame reaches the screen](../guide/frame-time.md)

## Implementation

[Runtime](../../src/server/static-site.js) · [Worker](../../public/vale-worker.js)

## Verification

[Steps](../../tests/frame-steps.js) · [Browser check](../../tests/cache-browser.mjs) · [Results and limits](../evidence/steady-stride.md)
