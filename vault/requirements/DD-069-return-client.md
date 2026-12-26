---
id: DD-069
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Understand the same world on different clients

Show both versions and deliver translatable feedback with a stable action ID. Clients with legacy notices must still show readable messages.

## Acceptance criteria

```gherkin
Scenario: Wrapper version
  Given an existing iPhone launcher on the shared web build
  When the player opens version diagnostics
  Then the current game and the 0.31.0 shell are identified separately

Scenario: Combat travel
  Given a returning mage carrying a passage scroll during combat
  When the mage tries to travel to the first stone
  Then the travel warning has a Czech translation and the scroll is kept
```

## Decisions

Supply the hosted version at build time and preserve the native version from the launcher. Match optional packaged launchers to their own manifests and current notices. Reject mismatches before producing an archive. A web-only release always omits the native binaries. Keep package scripts and dependency metadata out of the web client. See the [build boundary](../guide/platforms.md) and [asset reuse](DD-052-bundles.md).

[Implementation and operational limits](../guide/safe-return.md) · [Earlier review](../guide/review-030.md)

## Implementation

[mobile-runtime.js](../../src/client/mobile-runtime.js) · [Project packaging](../../tools/package.mjs) · [Native archive checks](../../mobile/checks/archives.py) · [index.js](../../src/i18n/index.js) · [sim.js](../../src/core/sim.js)

## Verification

[Steps](../../tests/return-steps.js) · [notice-events.test.js](../../tests/notice-events.test.js) · [client-build.test.js](../../tests/client-build.test.js) · [client-archives.test.js](../../tests/client-archives.test.js) · [cross-platform.mjs](../../mobile/checks/cross-platform.mjs) · [Test record](../evidence/safe-return.md)

For the 0.37.2 candidate, the first Settings assertion exposed a simulated client version taken from the web package. With the identifiers read from the native projects, WebKit and Chromium showed game 0.37.2 with iOS and Android 0.32.0 respectively. Two local accounts exchanged chat, rotated and took an elder quest. The WebKit mage signed back in through Chromium with its quest intact. The archive check rejected both local 0.31.0 (3100) test binaries and accepted the explicit web-only selection. These checks cover local browser engines and packaging. Physical upgrades, device performance and store availability remain separate checks.
