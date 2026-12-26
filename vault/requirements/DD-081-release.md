---
id: DD-081
type: requirement
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Identify the game that players will receive

An operator needs to trace a candidate from source to the built browser files and a complete local observation. The same version label can describe different builds. Stop if a runtime file changes, a release entry is missing or endurance evidence belongs to another revision. Retain the operating limits and describe any device or store gaps before authorizing a release.

## Acceptance criteria

```gherkin
Scenario: Catch an edited host even when the version stays the same
  Given a release rehearsal with a recorded source fingerprint
  When only the server entry point changes
  Then the earlier rehearsal cannot qualify this source

Scenario: Catch a changed bundle in the release directory
  Given a release rehearsal with a recorded source fingerprint
  When a built module changes without changing its filename
  Then the candidate must be built and checked again
```

## Decisions

[Release checks](../design/release-checks.md) · [Continuous observation](DD-080-observation.md) · [Recovery](DD-078-recovery-drill.md)

## Implementation

[Candidate checks](../../tools/release-check.mjs) · [Supervisor](../../tests/observe-realm.mjs) · [Packaging](../../tools/package.mjs)

## Verification

[Steps](../../tests/release-steps.js) · [Receipt tests](../../tests/release-check.test.js) · [Browser update](../../tests/release-browser.mjs) · [Release decision](../evidence/qualification-0372.md)
