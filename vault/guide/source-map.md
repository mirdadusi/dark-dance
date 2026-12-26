---
type: note
project: "[[vault/projects/velthrain]]"
area: Engineering
status: active
---

# Source map

[Start here](start.md) · [Architecture](architecture.md) · [Generator](../../tools/code-atlas.mjs)

Generated with `npm run guide:write`. Run `npm run guide:check` after moving a file or changing an export.

859 source, configuration and test files. The 465 files in src contain 101258 lines. Local imports include re-exports, literal dynamic imports, worker entry URLs and relative stylesheet references. Counts exclude third-party packages. A dash in the checks column means no test imports the file directly. Browser tests also exercise modules through the game.

## Where to start

| Question | Open first |
|---|---|
| What happens after a tap? | [main.js](../../src/main.js) |
| Which rules run each tick? | [sim.js](../../src/core/sim.js) |
| Can I stand here? | [land.js](../../src/world/land.js) |
| Which objects become visible? | [view.js](../../src/render/view.js) |
| Where does a packet go? | [rooms.js](../../src/rooms.js) |
| How is a continent registered? | [regions.js](../../src/expeditions/regions.js) |

## Directory index

[Root](#group-1) · [mobile/android](#group-2) · [mobile/checks](#group-3) · [mobile](#group-4) · [mobile/ios](#group-5) · [mobile/ios/Velthrain.xcodeproj](#group-6) · [public](#group-7) · [src/audio](#group-8) · [src/client](#group-9) · [src/client/atlas](#group-10) · [src/client/codex](#group-11) · [src/client/styles](#group-12) · [src/core](#group-13) · [src/expeditions/abyss](#group-14) · [src/expeditions/avara](#group-15) · [src/expeditions/dhoram](#group-16) · [src/expeditions/eirn](#group-17) · [src/expeditions](#group-18) · [src/expeditions/lethra](#group-19) · [src/expeditions/mireth](#group-20) · [src/expeditions/norrveil](#group-21) · [src/expeditions/orsava](#group-22) · [src/expeditions/othrys](#group-23) · [src/expeditions/rifts](#group-24) · [src/expeditions/selka](#group-25) · [src/expeditions/vaults](#group-26) · [src/i18n/cs](#group-27) · [src/i18n/en](#group-28) · [src/i18n](#group-29) · [src](#group-30) · [src/net](#group-31) · [src/render](#group-32) · [src/render/actors](#group-33) · [src/render/motion](#group-34) · [src/render/spells](#group-35) · [src/render/world](#group-36) · [src/server](#group-37) · [src/world](#group-38) · [tests](#group-39) · [tests/fixtures](#group-40) · [tools](#group-41)

<a id="group-1"></a>

## Root

Start the browser with index.html, serve it through server.js, then inspect build and launch configuration.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [Caddyfile.example](../../Caddyfile.example) | 3 | 0 / 0 | — | — |
| [Dockerfile](../../Dockerfile) | 13 | 0 / 0 | — | — |
| [Host Co-op.command](../../Host%20Co-op.command) | 5 | 0 / 0 | — | — |
| [Host Friends Online.command](../../Host%20Friends%20Online.command) | 17 | 0 / 0 | — | — |
| [Play Velthrain.command](../../Play%20Velthrain.command) | 5 | 0 / 0 | — | — |
| [compose.yaml](../../compose.yaml) | 21 | 0 / 0 | — | — |
| [index.html](../../index.html) | 136 | 0 / 0 | — | — |
| [package.json](../../package.json) | 60 | 0 / 4 | — | [client-build.test.js](../../tests/client-build.test.js) +1 |
| [server.js](../../server.js) | 185 | 7 / 0 | — | — |
| [vite.config.js](../../vite.config.js) | 68 | 0 / 0 | `default` | — |

<a id="group-2"></a>

## mobile/android

Android WebView, device options, metadata, packaging and verification.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [AndroidManifest.xml](../../mobile/android/AndroidManifest.xml) | 20 | 0 / 0 | — | — |
| [DeviceSettings.java](../../mobile/android/DeviceSettings.java) | 143 | 0 / 0 | — | — |
| [GameActivity.java](../../mobile/android/GameActivity.java) | 461 | 0 / 0 | — | — |
| [build.sh](../../mobile/android/build.sh) | 93 | 0 / 0 | — | — |
| [theme.xml](../../mobile/android/theme.xml) | 12 | 0 / 0 | — | — |
| [verify.py](../../mobile/android/verify.py) | 70 | 0 / 0 | — | — |

<a id="group-3"></a>

## mobile/checks

Check that all clients target one world.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [archives.py](../../mobile/checks/archives.py) | 81 | 0 / 0 | — | — |
| [cross-platform.mjs](../../mobile/checks/cross-platform.mjs) | 139 | 1 / 0 | — | — |

<a id="group-4"></a>

## mobile

Shared native artwork generation.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [crest.swift](../../mobile/crest.swift) | 143 | 0 / 0 | — | — |

<a id="group-5"></a>

## mobile/ios

WKWebView, device options, metadata and build entry point.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [DeviceSettings.swift](../../mobile/ios/DeviceSettings.swift) | 87 | 0 / 0 | — | — |
| [Info.plist](../../mobile/ios/Info.plist) | 34 | 0 / 0 | — | — |
| [PrivacyInfo.xcprivacy](../../mobile/ios/PrivacyInfo.xcprivacy) | 15 | 0 / 0 | — | — |
| [Velthrain.swift](../../mobile/ios/Velthrain.swift) | 380 | 0 / 0 | — | — |
| [build.sh](../../mobile/ios/build.sh) | 76 | 0 / 0 | — | — |

<a id="group-6"></a>

## mobile/ios/Velthrain.xcodeproj

Platform project configuration and build metadata.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [project.pbxproj](../../mobile/ios/Velthrain.xcodeproj/project.pbxproj) | 126 | 0 / 0 | — | — |

<a id="group-7"></a>

## public

Service worker fallback for failed navigations. It does not cache account traffic.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [launch.js](../../public/launch.js) | 31 | 0 / 0 | — | — |
| [privacy.html](../../public/privacy.html) | 144 | 0 / 0 | — | — |
| [vale-worker.js](../../public/vale-worker.js) | 73 | 0 / 0 | — | — |

<a id="group-8"></a>

## src/audio

Turn game events into audible feedback.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [rift-sound.js](../../src/audio/rift-sound.js) | 170 | 1 / 1 | `createRiftSound` | [rift-sound.test.js](../../tests/rift-sound.test.js) |
| [sound.js](../../src/audio/sound.js) | 432 | 1 / 1 | `audio` | [audio-start.test.js](../../tests/audio-start.test.js) |

<a id="group-9"></a>

## src/client

Inputs, dialogs, maps, marketplace displays and navigation. These modules ask the simulation to act.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [arena-ui.js](../../src/client/arena-ui.js) | 107 | 4 / 1 | `duelObjective`, `duelKey`, `duelPanel` | — |
| [chart.js](../../src/client/chart.js) | 1434 | 22 / 1 | `prepareChart`, `drawMap` | [streaming.test.js](../../tests/streaming.test.js) |
| [chronicle.css](../../src/client/chronicle.css) | 514 | 0 / 1 | — | — |
| [chronicle.js](../../src/client/chronicle.js) | 170 | 9 / 1 | `dial`, `huntJournal`, `updateJournal`, `scrollCase`, `passage`, `workshop` | [expedition-stream.test.js](../../tests/expedition-stream.test.js) |
| [community.css](../../src/client/community.css) | 676 | 0 / 1 | — | — |
| [community.js](../../src/client/community.js) | 422 | 8 / 1 | `gateway`, `mountGateway`, `community` | — |
| [controls.js](../../src/client/controls.js) | 470 | 5 / 2 | `bindings`, `wheelZoom`, `controls` | [controls-input.test.js](../../tests/controls-input.test.js) +1 |
| [credits.js](../../src/client/credits.js) | 28 | 4 / 1 | `showCredits` | — |
| [diagnostic-report.js](../../src/client/diagnostic-report.js) | 52 | 2 / 1 | `diagnosticTiming`, `snapshot` | [diagnostic-report.test.js](../../tests/diagnostic-report.test.js) |
| [diagnostic-ui.js](../../src/client/diagnostic-ui.js) | 224 | 4 / 1 | `diagnosticPanel`, `mountDiagnostics` | — |
| [districts.css](../../src/client/districts.css) | 233 | 0 / 1 | — | — |
| [districts.js](../../src/client/districts.js) | 127 | 9 / 1 | `journalTabs`, `mapTabs`, `nearTown`, `cityPanel`, `floorPanel`, `destination`, `streetPanel` | — |
| [echoes.css](../../src/client/echoes.css) | 270 | 0 / 1 | — | — |
| [echoes.js](../../src/client/echoes.js) | 190 | 7 / 1 | `riverGoal`, `elderJournal`, `elderTalk`, `riverside`, `xpLabel`, `rankSummary`, `ascentPanel` | — |
| [exchange.css](../../src/client/exchange.css) | 230 | 0 / 1 | — | — |
| [exchange.js](../../src/client/exchange.js) | 360 | 6 / 1 | `createExchange` | — |
| [expansion.css](../../src/client/expansion.css) | 363 | 0 / 1 | — | — |
| [expansion.js](../../src/client/expansion.js) | 313 | 20 / 10 | `esc`, `itemTile`, `trader`, `interaction`, `objective`, `equipment`, `market`, `book`, `refreshBook`, `dominion`, `atlas` | [abyss.test.js](../../tests/abyss.test.js) +1 |
| [first-steps.js](../../src/client/first-steps.js) | 71 | 1 / 1 | `firstSteps` | [ring-steps.js](../../tests/ring-steps.js) |
| [frame-report.js](../../src/client/frame-report.js) | 207 | 0 / 1 | `frameReport` | [diagnostic-buffer.test.js](../../tests/diagnostic-buffer.test.js) +4 |
| [gamepad.css](../../src/client/gamepad.css) | 55 | 0 / 1 | — | — |
| [gamepad.js](../../src/client/gamepad.js) | 193 | 1 / 1 | `spells`, `shortcuts`, `stick`, `padReader`, `gamepad` | [gamepad.test.js](../../tests/gamepad.test.js) |
| [graphics-settings.js](../../src/client/graphics-settings.js) | 50 | 2 / 1 | `graphicsPreferences`, `detailControls`, `detailSummary`, `mountDetailControls` | [graphics-preferences.test.js](../../tests/graphics-preferences.test.js) |
| [grimoire.css](../../src/client/grimoire.css) | 334 | 0 / 1 | — | — |
| [grimoire.js](../../src/client/grimoire.js) | 116 | 5 / 1 | `schoolLink`, `schoolChanged`, `studyContent`, `academy`, `ultimateButton` | [schools.test.js](../../tests/schools.test.js) |
| [language.js](../../src/client/language.js) | 23 | 1 / 2 | `languageSelect`, `localizeShell` | — |
| [local-profile.js](../../src/client/local-profile.js) | 143 | 1 / 1 | `localProfile` | [frame-steps.js](../../tests/frame-steps.js) +1 |
| [mage-choice.css](../../src/client/mage-choice.css) | 258 | 6 / 1 | — | — |
| [mage-choice.js](../../src/client/mage-choice.js) | 148 | 3 / 3 | `mageChoice`, `mountChoice`, `mirrorLink`, `mirrorPanel`, `mountMirror` | — |
| [market-ui.js](../../src/client/market-ui.js) | 433 | 5 / 1 | `createMarket` | — |
| [market.css](../../src/client/market.css) | 382 | 0 / 1 | — | — |
| [menu-focus.js](../../src/client/menu-focus.js) | 50 | 0 / 1 | `menuFocus` | — |
| [mobile-runtime.js](../../src/client/mobile-runtime.js) | 178 | 2 / 3 | `clientBuild`, `qualities`, `mobileDevice`, `nativeBridge`, `adaptiveGraphics`, `renderScale` | [adaptive-recovery.test.js](../../tests/adaptive-recovery.test.js) +10 |
| [play-viewport.js](../../src/client/play-viewport.js) | 75 | 0 / 1 | `fitViewport`, `surfacePoint`, `playViewport` | [play-viewport.test.js](../../tests/play-viewport.test.js) +1 |
| [prediction.js](../../src/client/prediction.js) | 123 | 2 / 1 | `motionPrediction`, `castPreview` | [response-steps.js](../../tests/response-steps.js) +1 |
| [presence.js](../../src/client/presence.js) | 20 | 2 / 1 | `playerPresence`, `visibleCompany` | [presence.test.js](../../tests/presence.test.js) |
| [quest-ui.css](../../src/client/quest-ui.css) | 191 | 0 / 1 | — | — |
| [quest-ui.js](../../src/client/quest-ui.js) | 52 | 3 / 1 | `questJournal` | — |
| [recovery-ui.js](../../src/client/recovery-ui.js) | 94 | 3 / 1 | `recoveryPanel`, `mountRecovery` | — |
| [roster.css](../../src/client/roster.css) | 65 | 0 / 1 | — | — |
| [roster.js](../../src/client/roster.js) | 93 | 5 / 1 | `mountRoster` | — |
| [safety-ui.js](../../src/client/safety-ui.js) | 160 | 4 / 3 | `conduct`, `privacyPanel`, `deletePanel`, `reportPanel`, `directAccount`, `mountSafety`, `deletionPending` | — |
| [story-ui.css](../../src/client/story-ui.css) | 342 | 0 / 1 | — | — |
| [story-ui.js](../../src/client/story-ui.js) | 111 | 7 / 1 | `storyJournal`, `dialogue` | — |
| [touch-layout.css](../../src/client/touch-layout.css) | 166 | 0 / 1 | — | — |
| [touch-layout.js](../../src/client/touch-layout.js) | 118 | 1 / 1 | `touchLayout` | [touch-layout.test.js](../../tests/touch-layout.test.js) |
| [travel-preview.js](../../src/client/travel-preview.js) | 59 | 6 / 1 | `travelTarget`, `previewTravel`, `bindTravelPreview` | [crossing-steps.js](../../tests/crossing-steps.js) +1 |
| [walk-planner.js](../../src/client/walk-planner.js) | 53 | 5 / 1 | `routeJob`, `planWalk` | [world-worker-browser.mjs](../../tests/world-worker-browser.mjs) +1 |
| [war-ui.js](../../src/client/war-ui.js) | 136 | 4 / 1 | `warPanel`, `updateWar` | — |
| [world-jobs.js](../../src/client/world-jobs.js) | 64 | 1 / 2 | `worldJobs`, `prepareOnDevice` | [terrain-cache.test.js](../../tests/terrain-cache.test.js) +2 |
| [world-preparation.js](../../src/client/world-preparation.js) | 11 | 5 / 1 | `prepareWorldJob` | [terrain-cache.test.js](../../tests/terrain-cache.test.js) +2 |
| [world-worker.js](../../src/client/world-worker.js) | 8 | 1 / 1 | — | — |

<a id="group-10"></a>

## src/client/atlas

Discovery, journey previews and rehearsals. Compare with real gates in expeditions.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [crossings.js](../../src/client/atlas/crossings.js) | 91 | 1 / 3 | `continents` | [new-horizons.test.js](../../tests/new-horizons.test.js) |
| [far-shores.js](../../src/client/atlas/far-shores.js) | 182 | 3 / 1 | `shores`, `shoreStop` | [dhoram-steps.js](../../tests/dhoram-steps.js) +10 |
| [horizon-charts.js](../../src/client/atlas/horizon-charts.js) | 270 | 2 / 1 | `paintSurvey`, `surveyPage` | [heavens-steps.js](../../tests/heavens-steps.js) |
| [horizon.css](../../src/client/atlas/horizon.css) | 327 | 0 / 1 | — | — |
| [horizon.js](../../src/client/atlas/horizon.js) | 111 | 5 / 1 | `continents`, `crossing`, `expedition`, `horizonPanel`, `mountHorizon` | [atlas-browser.mjs](../../tests/atlas-browser.mjs) +3 |
| [new-horizons.js](../../src/client/atlas/new-horizons.js) | 258 | 2 / 2 | `horizons` | [avara-cast.test.js](../../tests/avara-cast.test.js) +11 |
| [rehearsal.js](../../src/client/atlas/rehearsal.js) | 67 | 1 / 1 | `rehearsal` | [avara-cast.test.js](../../tests/avara-cast.test.js) +8 |
| [sea-chart.js](../../src/client/atlas/sea-chart.js) | 544 | 1 / 1 | `charts`, `paintSeas` | — |
| [shores-ui.js](../../src/client/atlas/shores-ui.js) | 296 | 7 / 1 | `shorePage`, `bossPose`, `mountShores`, `shorePanel` | [avara-cast.test.js](../../tests/avara-cast.test.js) +8 |

<a id="group-11"></a>

## src/client/codex

Inspection of existing models, appearances and moves.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [field-codex.css](../../src/client/codex/field-codex.css) | 267 | 0 / 1 | — | — |
| [field-codex.js](../../src/client/codex/field-codex.js) | 227 | 5 / 1 | `entries`, `attackStudy`, `mageStudy`, `profile`, `codex`, `mountCodex` | [choreography.test.js](../../tests/choreography.test.js) +4 |
| [study-controls.js](../../src/client/codex/study-controls.js) | 19 | 0 / 2 | `turnModel` | — |

<a id="group-12"></a>

## src/client/styles

Shared screen layout, typography, HUD and touch styling.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [arena.css](../../src/client/styles/arena.css) | 42 | 0 / 1 | — | — |
| [base.css](../../src/client/styles/base.css) | 467 | 0 / 1 | — | — |
| [diagnostic.css](../../src/client/styles/diagnostic.css) | 116 | 0 / 1 | — | — |
| [frontiers.css](../../src/client/styles/frontiers.css) | 283 | 0 / 1 | — | — |
| [hud.css](../../src/client/styles/hud.css) | 898 | 0 / 1 | — | — |
| [panels.css](../../src/client/styles/panels.css) | 389 | 0 / 1 | — | — |
| [safety.css](../../src/client/styles/safety.css) | 155 | 0 / 1 | — | — |
| [shores.css](../../src/client/styles/shores.css) | 457 | 0 / 1 | — | — |

<a id="group-13"></a>

## src/core

Authoritative gameplay and pure helpers shared by solo play and rooms.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [almanac.js](../../src/core/almanac.js) | 166 | 0 / 13 | `solarHour`, `worldDay`, `clock`, `ranks`, `rankEnemy`, `fieldFighter`, `fieldHealth`, `hunts`, `huntLanding`, `restoreHunts`, `untilHunt`, `schedule`, `advanceHunts` | [almanac.test.js](../../tests/almanac.test.js) +5 |
| [arena.js](../../src/core/arena.js) | 265 | 4 / 7 | `copyArenaState`, `endedThisStep`, `dueling`, `duelOpponent`, `validDuelAction`, `persistArena`, `recoverArena`, `frostWard`, `parryBolt`, `counterPower`, `endDuel`, `tickDuel`, `duelAction` | [arena.test.js](../../tests/arena.test.js) +4 |
| [ascent.js](../../src/core/ascent.js) | 108 | 0 / 14 | `MAX_LEVEL`, `COMBAT_RATE`, `XP_CURVE`, `xpFor`, `xpUntil`, `restoreXP`, `questXP`, `battleXP`, `talentCap`, `milestones`, `masteryAction`, `rankTitle`, `restoreMastery`, `applyMastery`, `masteryAvailable`, `combatXP` | [ascent.test.js](../../tests/ascent.test.js) +10 |
| [attunement.js](../../src/core/attunement.js) | 74 | 0 / 3 | `weaves`, `WEAVE_WINDOW`, `setAttunement`, `weave` | [attunement.test.js](../../tests/attunement.test.js) |
| [barter.js](../../src/core/barter.js) | 76 | 4 / 3 | `equipment`, `emptyOffer`, `isEmpty`, `tradeBlock`, `duplicate`, `readOffer`, `capacity` | [arena.test.js](../../tests/arena.test.js) +5 |
| [battle-grid.js](../../src/core/battle-grid.js) | 83 | 0 / 1 | `battleGrid`, `stationaryTargets`, `mageNeighborhood` | [combat-index.test.js](../../tests/combat-index.test.js) +1 |
| [breakables.js](../../src/core/breakables.js) | 119 | 4 / 3 | `breakables`, `REPAIR_SECONDS`, `restoreBreakables`, `repairBreakables`, `shatterBolt`, `shatterArea` | [market-life.test.js](../../tests/market-life.test.js) |
| [disciplines.js](../../src/core/disciplines.js) | 183 | 0 / 5 | `rites`, `riteOf`, `schoolLevel`, `unlocks`, `fee`, `signatureCost`, `signatureTime`, `schooling`, `schoolStats`, `isRite`, `trainingAction`, `trainingLock`, `train` | [age.test.js](../../tests/age.test.js) +1 |
| [leap.js](../../src/core/leap.js) | 58 | 0 / 4 | `peak`, `jumpDelay`, `liftAt`, `airborne`, `tickLeap`, `boltHeight`, `sweepContact` | [leap.test.js](../../tests/leap.test.js) +2 |
| [lineage.js](../../src/core/lineage.js) | 25 | 0 / 8 | `lineages`, `lineageOf`, `traits`, `mageLook`, `likeness`, `appearanceChange` | [dhoram-steps.js](../../tests/dhoram-steps.js) +5 |
| [mage-profile.js](../../src/core/mage-profile.js) | 161 | 0 / 1 | `skull`, `pairedRadius`, `relief` | [face-profile.test.js](../../tests/face-profile.test.js) |
| [market-rules.js](../../src/core/market-rules.js) | 56 | 4 / 2 | `MAX_PRICE`, `STALL_SIZE`, `LISTING_DAYS`, `isGear`, `itemInfo`, `validLot`, `stock`, `marketBlock`, `receiveBlock` | — |
| [pilgrimage.js](../../src/core/pilgrimage.js) | 209 | 2 / 6 | `springs`, `shrines`, `chapters`, `chapterIndex`, `pilgrimageXP`, `boons`, `restorePilgrimage`, `elderAt`, `gateAt`, `validPilgrimage`, `nextStep`, `localQuest`, `riverInteraction`, `pilgrimage` | [pilgrimage.test.js](../../tests/pilgrimage.test.js) +1 |
| [progress.js](../../src/core/progress.js) | 25 | 0 / 3 | `isPuzzleHint`, `hasCharacterChoice`, `recordCharacterChoice`, `questMessage`, `puzzleHint` | — |
| [quests.js](../../src/core/quests.js) | 180 | 5 / 7 | `villagers`, `quests`, `restoreQuests`, `villagerAt`, `progress`, `questLabel`, `activeQuest`, `questAction`, `questKill`, `questVisit` | [cities.test.js](../../tests/cities.test.js) +3 |
| [relics.js](../../src/core/relics.js) | 39 | 0 / 2 | `relicWeapons`, `relicArmors`, `relicCast` | — |
| [rewards.js](../../src/core/rewards.js) | 151 | 1 / 10 | `SCROLL_CAP`, `scrolls`, `restoreRewards`, `improvement`, `rewardAction`, `rates`, `spireWarden`, `rollLoot` | [hunts-browser.mjs](../../tests/hunts-browser.mjs) +3 |
| [rites.js](../../src/core/rites.js) | 106 | 4 / 1 | `signature`, `pulseRite` | — |
| [siege.js](../../src/core/siege.js) | 317 | 4 / 15 | `validWarAction`, `clanLocked`, `isFighter`, `opponent`, `siegeTarget`, `resumeSiege`, `warAction`, `siegeDamage`, `tickWar`, `validWarSave` | [arena.test.js](../../tests/arena.test.js) +1 |
| [sim.js](../../src/core/sim.js) | 2257 | 34 / 18 | `MAX_LEVEL`, `xpFor`, `TALENTS`, `SPELLS`, `RUNES`, `spellFor`, `WEAPONS`, `ARMORS`, `STOCK`, `validAction`, `BESTIARY`, `createWorld`, `profileOf`, `join`, `leave`, `advanceWalking`, `atWaystone`, `advanceTime`, `nextHunt`, `canRest`, `step`, `saveWorld`, `roomSaveView`, `validDrop`, `resumeHero`, `loadWorld` | [abyss.test.js](../../tests/abyss.test.js) +125 |
| [spell-duration.js](../../src/core/spell-duration.js) | 3 | 0 / 2 | `castDuration` | [choreography.test.js](../../tests/choreography.test.js) +1 |

<a id="group-14"></a>

## src/expeditions/abyss

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [abyss-art.js](../../src/expeditions/abyss/abyss-art.js) | 366 | 2 / 1 | `paving`, `buildAbyss`, `buildAbyssSteps` | [abyss.test.js](../../tests/abyss.test.js) |
| [abyss-film.js](../../src/expeditions/abyss/abyss-film.js) | 49 | 0 / 1 | `directBoss`, `titleCard` | [abyss.test.js](../../tests/abyss.test.js) |
| [abyss-plan.js](../../src/expeditions/abyss/abyss-plan.js) | 150 | 1 / 21 | `floors`, `floorAt`, `abyssHeight`, `registerAbyss` | [abyss.test.js](../../tests/abyss.test.js) +13 |
| [abyss-ui.js](../../src/expeditions/abyss/abyss-ui.js) | 97 | 3 / 3 | `stairChoices`, `floorRoutes`, `floorDestination`, `floorPlaces`, `drawAbyss` | — |
| [abyss.js](../../src/expeditions/abyss/abyss.js) | 219 | 2 / 3 | `gateAt`, `floorBoss`, `checkpoint`, `descent`, `floorTask`, `floorPrompt`, `enterFloor`, `seal`, `phaseHit`, `floorVolley`, `floorDefeat`, `depthStats`, `validAbyss` | [abyss.test.js](../../tests/abyss.test.js) |

<a id="group-15"></a>

## src/expeditions/avara

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [avara-art.js](../../src/expeditions/avara/avara-art.js) | 65 | 9 / 1 | `avaraArt` | — |
| [avara-cities.js](../../src/expeditions/avara/avara-cities.js) | 176 | 6 / 1 | `cities` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-encounters.js](../../src/expeditions/avara/avara-encounters.js) | 91 | 3 / 4 | `avaraFight`, `avaraLord`, `inAvaraArena`, `helpedAvara`, `pausedAvara`, `canHitAvara`, `hitAvara`, `restoreAvaraRun`, `awakenAvara`, `cueLabel`, `operate`, `finishAvara`, `avaraHazard`, `tickAvaraFight`, `validAvaraFight`, `avaraCommand`, `avaraVolley` | — |
| [avara-flight.js](../../src/expeditions/avara/avara-flight.js) | 37 | 1 / 2 | `boardKite`, `advanceFlight`, `validFlight` | — |
| [avara-guilds.js](../../src/expeditions/avara/avara-guilds.js) | 226 | 3 / 1 | `guildhall`, `loomTower`, `windmill` | — |
| [avara-halls.js](../../src/expeditions/avara/avara-halls.js) | 332 | 6 / 1 | `halls` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-map.js](../../src/expeditions/avara/avara-map.js) | 170 | 5 / 1 | `drawAvara`, `windPlaces` | — |
| [avara-obstacles.js](../../src/expeditions/avara/avara-obstacles.js) | 109 | 2 / 9 | `sides`, `avaraWidth`, `insideAvara`, `avaraLots`, `gates`, `shelters`, `wrecks`, `avaraObstacles` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-plan.js](../../src/expeditions/avara/avara-plan.js) | 83 | 1 / 25 | `AVARA`, `GAOL`, `BASILICA`, `avaraCenters`, `avaraWidths`, `avaraZone`, `ferry`, `lines`, `avaraRegion`, `WIND_SECONDS`, `windAt`, `RIDE_SECONDS`, `rideProgress`, `airLift`, `GAOL_LANE`, `KEEL`, `alarmBounds` | [avara-browser.mjs](../../tests/avara-browser.mjs) +11 |
| [avara-rigging.js](../../src/expeditions/avara/avara-rigging.js) | 58 | 0 / 1 | `rigging` | — |
| [avara-road.js](../../src/expeditions/avara/avara-road.js) | 175 | 3 / 1 | `hull`, `causeway` | — |
| [avara-sails.js](../../src/expeditions/avara/avara-sails.js) | 183 | 3 / 5 | `oak`, `char`, `gilt`, `ash`, `cream`, `iron`, `teal`, `red`, `ember`, `turquoise`, `sail`, `ring`, `wheel`, `lantern`, `pennants`, `kite`, `riders` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-steppe.js](../../src/expeditions/avara/avara-steppe.js) | 367 | 5 / 1 | `mesa`, `steppeGeometry`, `steppe` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-terrain.js](../../src/expeditions/avara/avara-terrain.js) | 45 | 1 / 10 | `ramp`, `grade`, `gorge`, `settlement`, `track`, `prairie`, `gaolY`, `keelY`, `avaraHeight` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-ui.js](../../src/expeditions/avara/avara-ui.js) | 246 | 6 / 2 | `windClock`, `windTask`, `windObjective`, `windPrompt`, `windSpeaker`, `windBook`, `windRoutes`, `windSignature`, `windUpdate` | — |
| [avara.css](../../src/expeditions/avara/avara.css) | 119 | 0 / 1 | — | — |
| [avara.js](../../src/expeditions/avara/avara.js) | 253 | 6 / 7 | `avaraCommand`, `avaraLord`, `avaraFight`, `inAvaraArena`, `avaraHazard`, `atHalion`, `nearLine`, `avaraRest`, `avaraRewards`, `wakeAvara`, `createAvara`, `avaraAction`, `kiteFerry`, `visitAvara`, `avaraDefeat`, `tickAvara`, `validAvara` | [avara-browser.mjs](../../tests/avara-browser.mjs) +4 |
| [reed-pier.js](../../src/expeditions/avara/reed-pier.js) | 74 | 3 / 1 | `reedPier` | — |

<a id="group-16"></a>

## src/expeditions/dhoram

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js) | 51 | 9 / 1 | `dhoramArt` | — |
| [dhoram-bridges.js](../../src/expeditions/dhoram/dhoram-bridges.js) | 157 | 4 / 1 | `bridges` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-cities.js](../../src/expeditions/dhoram/dhoram-cities.js) | 299 | 6 / 1 | `cities` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-encounters.js](../../src/expeditions/dhoram/dhoram-encounters.js) | 88 | 2 / 3 | `dhoramFight`, `dhoramLord`, `inDhoramArena`, `helpedDhoram`, `pausedDhoram`, `canHitDhoram`, `hitDhoram`, `restoreDhoramRun`, `awakenDhoram`, `cueLabel`, `operate`, `finishDhoram`, `dhoramHazard`, `tickDhoramFight`, `validDhoramFight`, `dhoramCommand`, `dhoramVolley` | — |
| [dhoram-gorge.js](../../src/expeditions/dhoram/dhoram-gorge.js) | 217 | 7 / 1 | `shelfGeometry`, `flutes`, `gorge` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-halls.js](../../src/expeditions/dhoram/dhoram-halls.js) | 196 | 5 / 1 | `alarmBounds`, `hall` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-map.js](../../src/expeditions/dhoram/dhoram-map.js) | 108 | 4 / 1 | `drawDhoram`, `ironPlaces` | — |
| [dhoram-obstacles.js](../../src/expeditions/dhoram/dhoram-obstacles.js) | 102 | 2 / 7 | `deckHalfWidth`, `deckHalfLength`, `dhoramWidth`, `insideDhoram`, `dhoramLots`, `dhoramObstacles`, `portalArches`, `cauldrons`, `cityArches`, `lamps`, `lifts`, `pipeRow` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | 50 | 1 / 22 | `DHORAM`, `CHOIR`, `CRUCIBLE`, `dhoramCenters`, `dhoramWidths`, `dhoramZone`, `cage`, `bells`, `dhoramRegion`, `STORM_SECONDS`, `stormSpans`, `flashTimes`, `stormAt`, `exposed` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) +8 |
| [dhoram-slag.js](../../src/expeditions/dhoram/dhoram-slag.js) | 71 | 1 / 2 | `slag` | — |
| [dhoram-terrain.js](../../src/expeditions/dhoram/dhoram-terrain.js) | 19 | 1 / 7 | `rise`, `grade`, `ridge`, `dhoramHeight` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-ui.js](../../src/expeditions/dhoram/dhoram-ui.js) | 210 | 4 / 2 | `ironTask`, `ironObjective`, `ironPrompt`, `ironSpeaker`, `ironBook`, `ironRoutes`, `ironSignature`, `ironUpdate` | [dhoram-network.test.js](../../tests/dhoram-network.test.js) |
| [dhoram-works.js](../../src/expeditions/dhoram/dhoram-works.js) | 108 | 0 / 5 | `iron`, `copper`, `gold`, `limestone`, `basalt`, `fire`, `sky`, `slate`, `sides`, `bell`, `cog`, `cable`, `arch`, `freightCage` | — |
| [dhoram.css](../../src/expeditions/dhoram/dhoram.css) | 80 | 0 / 1 | — | — |
| [dhoram.js](../../src/expeditions/dhoram/dhoram.js) | 209 | 5 / 8 | `dhoramCommand`, `dhoramLord`, `dhoramFight`, `inDhoramArena`, `dhoramHazard`, `atVeyra`, `nearBell`, `dhoramRest`, `dhoramRewards`, `createDhoram`, `dhoramAction`, `wakeDhoram`, `freightCage`, `pitches`, `visitDhoram`, `dhoramDefeat`, `tickDhoram`, `validDhoram` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) +5 |
| [prism.js](../../src/expeditions/dhoram/prism.js) | 72 | 2 / 2 | `stationOffset`, `prismSource`, `prismMount` | [prism.test.js](../../tests/prism.test.js) +1 |

<a id="group-17"></a>

## src/expeditions/eirn

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [eirn-art.js](../../src/expeditions/eirn/eirn-art.js) | 189 | 11 / 1 | `eirnCoast` | — |
| [eirn-cathedral.js](../../src/expeditions/eirn/eirn-cathedral.js) | 341 | 3 / 1 | `cathedral` | — |
| [eirn-map.js](../../src/expeditions/eirn/eirn-map.js) | 147 | 5 / 1 | `drawCoast`, `coastalPlaces` | — |
| [eirn-obstacles.js](../../src/expeditions/eirn/eirn-obstacles.js) | 47 | 1 / 5 | `cottages`, `beacon`, `hulks`, `coastObstacles` | — |
| [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js) | 62 | 0 / 17 | `EIRN`, `EIRN_RADIUS`, `onEirn`, `ports`, `TIDE_SECONDS`, `tideLevel`, `risingTide`, `laneAt`, `inNave`, `shoreWidth`, `shoreHeight`, `inShallows`, `coastName` | [brine-steps.js](../../tests/brine-steps.js) +7 |
| [eirn-sea.js](../../src/expeditions/eirn/eirn-sea.js) | 219 | 3 / 1 | `coastline` | [heavens-light.test.js](../../tests/heavens-light.test.js) |
| [eirn-ui.js](../../src/expeditions/eirn/eirn-ui.js) | 193 | 5 / 2 | `tideText`, `atStation`, `coastalPrompt`, `eirnTask`, `eirnObjective`, `crossingButton`, `logbook`, `coastRoutes`, `updateTide` | [quest-experience.test.js](../../tests/quest-experience.test.js) |
| [eirn-vessels.js](../../src/expeditions/eirn/eirn-vessels.js) | 171 | 3 / 4 | `rope`, `fleet`, `riverCutter` | — |
| [eirn-villages.js](../../src/expeditions/eirn/eirn-villages.js) | 377 | 4 / 1 | `portVillage`, `outcrops` | — |
| [eirn.css](../../src/expeditions/eirn/eirn.css) | 207 | 0 / 1 | — | — |
| [eirn.js](../../src/expeditions/eirn/eirn.js) | 225 | 3 / 7 | `fen`, `atFen`, `nearPort`, `bride`, `title`, `bellName`, `VEIL`, `createCoast`, `boarding`, `portAction`, `coastReward`, `coastAction`, `hitVessa`, `endVessa`, `tickCoast`, `validCoast` | [brine-steps.js](../../tests/brine-steps.js) +3 |

<a id="group-18"></a>

## src/expeditions

Region dispatch, shared journals, sentries, cues and persistent state.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [expedition-actions.js](../../src/expeditions/expedition-actions.js) | 93 | 9 / 3 | `expeditionCommand`, `crossing` | [avara.test.js](../../tests/avara.test.js) +6 |
| [expedition-art.js](../../src/expeditions/expedition-art.js) | 157 | 4 / 8 | `expeditionWaymarks`, `expeditionArt` | — |
| [expedition-book.js](../../src/expeditions/expedition-book.js) | 87 | 3 / 8 | `travelCard`, `travelBook`, `routeList` | — |
| [expedition-combat.js](../../src/expeditions/expedition-combat.js) | 197 | 17 / 2 | `followReflection`, `expeditionBoss` | — |
| [expedition-state.js](../../src/expeditions/expedition-state.js) | 154 | 19 / 1 | `advanceFlight`, `recordSpell`, `releaseLantern`, `createExpeditions`, `validExpeditions`, `restoreExpeditions`, `expeditionProgress`, `expeditionBonuses`, `emptyRuns`, `resumeExpeditions`, `expeditionRest`, `expeditionSpeed`, `tickExpeditions` | [selka-steps.js](../../tests/selka-steps.js) +1 |
| [expedition-ui.js](../../src/expeditions/expedition-ui.js) | 283 | 32 / 3 | `journeys`, `books`, `journeyAt`, `departureAt`, `voyageCards`, `voyageTarget`, `chartChanged` | [journey-locale.test.js](../../tests/journey-locale.test.js) +4 |
| [expedition-warning.js](../../src/expeditions/expedition-warning.js) | 52 | 0 / 4 | `warning` | — |
| [regions.js](../../src/expeditions/regions.js) | 62 | 10 / 9 | `expeditions`, `regionKeys`, `expeditionAt` | [milestone-steps.js](../../tests/milestone-steps.js) +4 |
| [sentries.js](../../src/expeditions/sentries.js) | 62 | 0 / 6 | `sentries` | — |
| [timed-ward.js](../../src/expeditions/timed-ward.js) | 214 | 0 / 12 | `emptyFight`, `timedWard` | — |
| [ward-journey.js](../../src/expeditions/ward-journey.js) | 35 | 2 / 7 | `hint`, `tell`, `wardJourney`, `isWardGate` | — |

<a id="group-19"></a>

## src/expeditions/lethra

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [kite-wharf.js](../../src/expeditions/lethra/kite-wharf.js) | 66 | 4 / 1 | `kiteWharf` | — |
| [lethra-art.js](../../src/expeditions/lethra/lethra-art.js) | 80 | 11 / 1 | `lethraArt` | — |
| [lethra-cities.js](../../src/expeditions/lethra/lethra-cities.js) | 297 | 4 / 1 | `cities` | [lethra-art.test.js](../../tests/lethra-art.test.js) |
| [lethra-encounters.js](../../src/expeditions/lethra/lethra-encounters.js) | 86 | 2 / 4 | `lethraFight`, `lethraLord`, `inLethraArena`, `helpedLethra`, `pausedLethra`, `canHitLethra`, `hitLethra`, `restoreLethraRun`, `awakenLethra`, `cueLabel`, `operate`, `finishLethra`, `lethraHazard`, `tickLethraFight`, `validLethraFight`, `lethraCommand`, `lethraVolley` | — |
| [lethra-halls.js](../../src/expeditions/lethra/lethra-halls.js) | 265 | 6 / 1 | `alarmBounds`, `petalAngle`, `hall` | [lethra-art.test.js](../../tests/lethra-art.test.js) |
| [lethra-instruments.js](../../src/expeditions/lethra/lethra-instruments.js) | 141 | 1 / 6 | `stone`, `ivory`, `night`, `slate`, `gold`, `bronze`, `jade`, `amber`, `ice`, `hoop`, `armillary`, `dial`, `compass`, `column`, `arch`, `skiffModel` | — |
| [lethra-lake.js](../../src/expeditions/lethra/lethra-lake.js) | 333 | 7 / 1 | `shoreGeometry`, `reach` | [lethra-art.test.js](../../tests/lethra-art.test.js) |
| [lethra-map.js](../../src/expeditions/lethra/lethra-map.js) | 178 | 6 / 1 | `drawLethra`, `lunarPlaces` | — |
| [lethra-obstacles.js](../../src/expeditions/lethra/lethra-obstacles.js) | 108 | 2 / 7 | `bridgeCenters`, `stairGap`, `lethraWidth`, `insideLethra`, `lethraLots`, `lethraObstacles`, `sides`, `arches`, `sentinels`, `pools` | [lethra-art.test.js](../../tests/lethra-art.test.js) |
| [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js) | 57 | 1 / 23 | `LETHRA`, `PARALLAX`, `CROWN`, `lethraCenters`, `lethraWidths`, `lethraZone`, `skiff`, `dials`, `lethraRegion`, `ECLIPSE_SECONDS`, `eclipseAt` | [avara-browser.mjs](../../tests/avara-browser.mjs) +12 |
| [lethra-terrain.js](../../src/expeditions/lethra/lethra-terrain.js) | 33 | 1 / 7 | `ramp`, `grade`, `ridge`, `stairY`, `lethraHeight` | [lethra-art.test.js](../../tests/lethra-art.test.js) |
| [lethra-ui.js](../../src/expeditions/lethra/lethra-ui.js) | 264 | 6 / 2 | `lunarTask`, `lunarObjective`, `lunarPrompt`, `lunarSpeaker`, `lunarBook`, `lunarRoutes`, `lunarSignature`, `lunarUpdate` | [lethra-steps.js](../../tests/lethra-steps.js) +1 |
| [lethra.css](../../src/expeditions/lethra/lethra.css) | 103 | 0 / 1 | — | — |
| [lethra.js](../../src/expeditions/lethra/lethra.js) | 218 | 5 / 7 | `lethraCommand`, `lethraLord`, `lethraFight`, `inLethraArena`, `lethraHazard`, `atSkallvik`, `nearDial`, `lethraRest`, `lethraRewards`, `wakeLethra`, `createLethra`, `lethraAction`, `iceSkiff`, `visitLethra`, `lethraDefeat`, `tickLethra`, `validLethra` | [lethra-art.test.js](../../tests/lethra-art.test.js) +3 |

<a id="group-20"></a>

## src/expeditions/mireth

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [mireth-air.js](../../src/expeditions/mireth/mireth-air.js) | 22 | 2 / 1 | `mirethAir` | [mireth-cast.test.js](../../tests/mireth-cast.test.js) +1 |
| [mireth-art.js](../../src/expeditions/mireth/mireth-art.js) | 65 | 12 / 1 | `mirethArt` | — |
| [mireth-canals.js](../../src/expeditions/mireth/mireth-canals.js) | 326 | 6 / 2 | `pool`, `decking`, `bridgePanels`, `cityPanels`, `canals` | [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) |
| [mireth-cities.js](../../src/expeditions/mireth/mireth-cities.js) | 316 | 4 / 1 | `cities` | [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) |
| [mireth-cypress.js](../../src/expeditions/mireth/mireth-cypress.js) | 287 | 3 / 2 | `cypressGeometry`, `woodlot`, `submergedForest` | [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) |
| [mireth-encounters.js](../../src/expeditions/mireth/mireth-encounters.js) | 126 | 3 / 4 | `mirethFight`, `mirethLord`, `inMirethArena`, `helpedMireth`, `pausedMireth`, `canHitMireth`, `hitMireth`, `restoreMirethRun`, `awakenMireth`, `cueLabel`, `operate`, `finishMireth`, `mirethHazard`, `tickMirethFight`, `validMirethFight`, `mirethCommand`, `markReflection`, `sampleReflection`, `followReflection`, `mirethVolley` | — |
| [mireth-graft.js](../../src/expeditions/mireth/mireth-graft.js) | 36 | 0 / 1 | `graft`, `lights` | — |
| [mireth-halls.js](../../src/expeditions/mireth/mireth-halls.js) | 460 | 7 / 1 | `reflectionTrail`, `danger`, `halls` | [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) |
| [mireth-lanterns.js](../../src/expeditions/mireth/mireth-lanterns.js) | 74 | 0 / 4 | `copper`, `timber`, `mint`, `brass`, `honey`, `reed`, `ink`, `stone`, `rose`, `lantern`, `needle`, `ribs` | — |
| [mireth-map.js](../../src/expeditions/mireth/mireth-map.js) | 168 | 5 / 1 | `drawMireth`, `orchardPlaces` | — |
| [mireth-obstacles.js](../../src/expeditions/mireth/mireth-obstacles.js) | 120 | 2 / 8 | `sides`, `crosslinks`, `cityPiers`, `mirethWidth`, `cityCuts`, `insideMireth`, `mirethLots`, `mirethObstacles`, `arches`, `greatTrees` | [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) |
| [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | 77 | 1 / 21 | `MIRETH`, `GROVE`, `NURSERY`, `mirethCenters`, `mirethWidths`, `mirethZone`, `barge`, `roots`, `mirethRegion`, `FOG_SECONDS`, `fogAt`, `rooted`, `falsePool`, `beds`, `sheltered` | [lighting-profile.mjs](../../tests/lighting-profile.mjs) +12 |
| [mireth-terrain.js](../../src/expeditions/mireth/mireth-terrain.js) | 51 | 1 / 8 | `ramp`, `grade`, `spans`, `crown`, `causeway`, `orchardBed`, `mirethHeight` | [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) |
| [mireth-ui.js](../../src/expeditions/mireth/mireth-ui.js) | 239 | 6 / 2 | `orchardClock`, `orchardTask`, `orchardPrompt`, `orchardObjective`, `orchardSpeaker`, `orchardBook`, `orchardRoutes`, `orchardSignature`, `orchardUpdate` | [mireth-steps.js](../../tests/mireth-steps.js) |
| [mireth.css](../../src/expeditions/mireth/mireth.css) | 105 | 0 / 1 | — | — |
| [mireth.js](../../src/expeditions/mireth/mireth.js) | 272 | 5 / 7 | `mirethCommand`, `mirethLord`, `mirethFight`, `inMirethArena`, `mirethHazard`, `atTarnholt`, `nearRoot`, `mirethRest`, `mirethRewards`, `wakeMireth`, `createMireth`, `mirethAction`, `reedBarge`, `visitMireth`, `mirethDefeat`, `tickMireth`, `validMireth` | [mireth-network.test.js](../../tests/mireth-network.test.js) +3 |

<a id="group-21"></a>

## src/expeditions/norrveil

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [norrveil-abbey.js](../../src/expeditions/norrveil/norrveil-abbey.js) | 177 | 1 / 1 | `tiltedAbbey` | — |
| [norrveil-art.js](../../src/expeditions/norrveil/norrveil-art.js) | 165 | 11 / 1 | `norrveilArt` | — |
| [norrveil-cities.js](../../src/expeditions/norrveil/norrveil-cities.js) | 340 | 6 / 1 | `ports` | — |
| [norrveil-encounters.js](../../src/expeditions/norrveil/norrveil-encounters.js) | 182 | 1 / 7 | `NORTH_DURATIONS`, `encounter`, `northLord`, `inChoir`, `emptyFight`, `restoreNorthRun`, `canHitNorth`, `northHit`, `helpedNorth`, `pausedNorth`, `awakenNorth`, `finishNorth`, `tickNorthFights`, `northVolley`, `validNorthFight` | — |
| [norrveil-firs.js](../../src/expeditions/norrveil/norrveil-firs.js) | 163 | 3 / 1 | `forest` | — |
| [norrveil-fjord.js](../../src/expeditions/norrveil/norrveil-fjord.js) | 201 | 7 / 1 | `fjord` | — |
| [norrveil-ice.js](../../src/expeditions/norrveil/norrveil-ice.js) | 47 | 0 / 2 | `glaze`, `shard` | — |
| [norrveil-map.js](../../src/expeditions/norrveil/norrveil-map.js) | 125 | 6 / 1 | `drawNorth`, `northPlaces` | — |
| [norrveil-masonry.js](../../src/expeditions/norrveil/norrveil-masonry.js) | 68 | 0 / 4 | `sides`, `brass`, `timber`, `ink`, `slate`, `rime`, `silver`, `amber`, `polar`, `compass`, `lightbox`, `lancet`, `doorway` | — |
| [norrveil-meridian.js](../../src/expeditions/norrveil/norrveil-meridian.js) | 224 | 9 / 1 | `blackMeridian` | — |
| [norrveil-obstacles.js](../../src/expeditions/norrveil/norrveil-obstacles.js) | 124 | 1 / 9 | `fjordWidth`, `fjordHeight`, `abbeyWidth`, `insideNorth`, `northLots`, `lamps`, `hummocks`, `firs`, `northObstacles` | — |
| [norrveil-plan.js](../../src/expeditions/norrveil/norrveil-plan.js) | 28 | 0 / 18 | `NORTH`, `ABBEY`, `MERIDIAN`, `northCenters`, `northWidths`, `northZone`, `inNorth`, `beacons`, `northRegion` | [expedition-stream.test.js](../../tests/expedition-stream.test.js) +10 |
| [norrveil-sky.js](../../src/expeditions/norrveil/norrveil-sky.js) | 107 | 2 / 2 | `nightSky` | [heavens-light.test.js](../../tests/heavens-light.test.js) |
| [norrveil-ui.js](../../src/expeditions/norrveil/norrveil-ui.js) | 189 | 6 / 2 | `iceButton`, `northPrompt`, `northTask`, `northObjective`, `starSpeaker`, `starBook`, `starRoutes`, `northPanelKey` | [quest-experience.test.js](../../tests/quest-experience.test.js) |
| [norrveil.css](../../src/expeditions/norrveil/norrveil.css) | 28 | 0 / 1 | — | — |
| [norrveil.js](../../src/expeditions/norrveil/norrveil.js) | 280 | 5 / 7 | `northLord`, `NORTH_DURATIONS`, `ridge`, `atRidge`, `nearBeacon`, `northRest`, `starSafe`, `GLYPHS`, `createNorrveil`, `icebreaker`, `northAction`, `releaseLantern`, `northReward`, `visitNorth`, `northDefeat`, `tickNorrveil`, `validNorrveil` | [expedition-stream.test.js](../../tests/expedition-stream.test.js) +5 |

<a id="group-22"></a>

## src/expeditions/orsava

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [orsava-art.js](../../src/expeditions/orsava/orsava-art.js) | 88 | 10 / 1 | `orsavaArt` | — |
| [orsava-cities.js](../../src/expeditions/orsava/orsava-cities.js) | 321 | 2 / 1 | `cities` | — |
| [orsava-glass.js](../../src/expeditions/orsava/orsava-glass.js) | 286 | 5 / 1 | `glassRoad` | — |
| [orsava-map.js](../../src/expeditions/orsava/orsava-map.js) | 144 | 5 / 1 | `drawSun`, `sunPlaces` | — |
| [orsava-masonry.js](../../src/expeditions/orsava/orsava-masonry.js) | 148 | 0 / 3 | `gold`, `copper`, `bronze`, `jade`, `ink`, `lapis`, `ash`, `ivory`, `flame`, `ice`, `circle`, `signs`, `ring`, `sun`, `dome`, `minaret`, `arch`, `lantern` | — |
| [orsava-obstacles.js](../../src/expeditions/orsava/orsava-obstacles.js) | 129 | 1 / 8 | `desertWidth`, `desertHeight`, `hallWidth`, `insideSun`, `market`, `terraces`, `stalls`, `obelisks`, `shards`, `sunObstacles`, `shadowRoute` | — |
| [orsava-plan.js](../../src/expeditions/orsava/orsava-plan.js) | 31 | 0 / 15 | `ORSAVA`, `KILN`, `COURT`, `sunCenters`, `sunWidths`, `orsavaZone`, `inOrsava`, `stops`, `sunRegion` | [milestone-steps.js](../../tests/milestone-steps.js) +6 |
| [orsava-temples.js](../../src/expeditions/orsava/orsava-temples.js) | 483 | 5 / 1 | `temples` | — |
| [orsava-ui.js](../../src/expeditions/orsava/orsava-ui.js) | 198 | 5 / 2 | `bargeButton`, `sunPrompt`, `sunTask`, `sunObjective`, `compassSpeaker`, `compassBook`, `compassRoutes`, `sunPanelKey` | [quest-experience.test.js](../../tests/quest-experience.test.js) |
| [orsava.css](../../src/expeditions/orsava/orsava.css) | 58 | 0 / 1 | — | — |
| [orsava.js](../../src/expeditions/orsava/orsava.js) | 418 | 4 / 8 | `scar`, `atScar`, `nearStop`, `sunRest`, `sunSpeed`, `inArena`, `sunLord`, `guideSafe`, `mirrorsAligned`, `ECHO`, `TURN`, `OPEN`, `createOrsava`, `barge`, `stopAction`, `sunReward`, `sunAction`, `recordSpell`, `restoreSun`, `canHitSun`, `sunHit`, `contributed`, `sunDefeat`, `tickOrsava`, `sunVolley`, `validOrsava` | [orsava-browser.mjs](../../tests/orsava-browser.mjs) +3 |

<a id="group-23"></a>

## src/expeditions/othrys

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [connecting-ports.js](../../src/expeditions/othrys/connecting-ports.js) | 83 | 1 / 2 | `railway`, `originalChart` | — |
| [othrys-art.js](../../src/expeditions/othrys/othrys-art.js) | 64 | 9 / 1 | `othrysArt` | — |
| [othrys-cities.js](../../src/expeditions/othrys/othrys-cities.js) | 340 | 4 / 1 | `cities` | [othrys-terrain.test.js](../../tests/othrys-terrain.test.js) |
| [othrys-encounters.js](../../src/expeditions/othrys/othrys-encounters.js) | 109 | 3 / 4 | `othrysFight`, `othrysLord`, `inOthrysArena`, `helpedOthrys`, `pausedOthrys`, `canHitOthrys`, `hitOthrys`, `restoreOthrysRun`, `awakenOthrys`, `cueLabel`, `finishOthrys`, `othrysHazard`, `tickOthrysFight`, `validOthrysFight`, `othrysCommand`, `operate`, `pressAim`, `underRib`, `othrysVolley` | — |
| [othrys-halls.js](../../src/expeditions/othrys/othrys-halls.js) | 275 | 6 / 1 | `chambers` | [othrys-terrain.test.js](../../tests/othrys-terrain.test.js) |
| [othrys-highlands.js](../../src/expeditions/othrys/othrys-highlands.js) | 239 | 5 / 1 | `highland`, `escarpment`, `highlands` | [othrys-terrain.test.js](../../tests/othrys-terrain.test.js) |
| [othrys-instruments.js](../../src/expeditions/othrys/othrys-instruments.js) | 62 | 2 / 1 | `scale`, `tracing` | — |
| [othrys-ironwork.js](../../src/expeditions/othrys/othrys-ironwork.js) | 72 | 0 / 3 | `brass`, `iron`, `bronze`, `limestone`, `slate`, `tiles`, `brick`, `scarlet`, `ice`, `gold`, `tau`, `gear`, `arch`, `lamp`, `inlay` | — |
| [othrys-map.js](../../src/expeditions/othrys/othrys-map.js) | 163 | 4 / 1 | `drawOthrys`, `ridgePlaces` | — |
| [othrys-obstacles.js](../../src/expeditions/othrys/othrys-obstacles.js) | 97 | 1 / 6 | `sides`, `markets`, `othrysWidth`, `insideOthrys`, `othrysLots`, `othrysObstacles`, `gates`, `galleries` | [othrys-terrain.test.js](../../tests/othrys-terrain.test.js) |
| [othrys-plan.js](../../src/expeditions/othrys/othrys-plan.js) | 117 | 2 / 21 | `OTHRYS`, `FORGE`, `AXIS`, `othrysCenters`, `othrysWidths`, `othrysZone`, `rail`, `chart`, `stations`, `othrysRegion`, `STARFALL_SECONDS`, `starfallAt`, `ribs`, `gap`, `sheltered`, `impactRadius`, `impactsAt`, `landingsAt` | [monster-coverage.test.js](../../tests/monster-coverage.test.js) +9 |
| [othrys-starfall.js](../../src/expeditions/othrys/othrys-starfall.js) | 219 | 3 / 1 | `starfall` | [othrys-terrain.test.js](../../tests/othrys-terrain.test.js) |
| [othrys-terrain.js](../../src/expeditions/othrys/othrys-terrain.js) | 39 | 1 / 6 | `ramp`, `district`, `ridge`, `track`, `chalk`, `othrysHeight` | — |
| [othrys-ui.js](../../src/expeditions/othrys/othrys-ui.js) | 230 | 5 / 2 | `ridgeClock`, `ridgeTask`, `ridgePrompt`, `ridgeObjective`, `ridgeSpeaker`, `ridgeBook`, `ridgeRoutes`, `ridgeSignature`, `ridgeUpdate` | [othrys-steps.js](../../tests/othrys-steps.js) |
| [othrys.css](../../src/expeditions/othrys/othrys.css) | 100 | 0 / 1 | — | — |
| [othrys.js](../../src/expeditions/othrys/othrys.js) | 286 | 5 / 9 | `othrysCommand`, `othrysLord`, `othrysFight`, `inOthrysArena`, `othrysHazard`, `atYewbridge`, `nearStation`, `othrysRest`, `othrysRewards`, `wakeOthrys`, `createOthrys`, `othrysAction`, `cliffRailway`, `weightOf`, `visitOthrys`, `othrysDefeat`, `tickOthrys`, `validOthrys` | [othrys-network.test.js](../../tests/othrys-network.test.js) +3 |

<a id="group-24"></a>

## src/expeditions/rifts

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [rift-art.js](../../src/expeditions/rifts/rift-art.js) | 667 | 5 / 1 | `riftArt`, `riftEffects` | — |
| [rift-sites.js](../../src/expeditions/rifts/rift-sites.js) | 7 | 0 / 4 | `riftSites` | [attunement.test.js](../../tests/attunement.test.js) |
| [rift-ui.js](../../src/expeditions/rifts/rift-ui.js) | 240 | 7 / 1 | `sigil`, `nearRift`, `activeRift`, `recommended`, `approach`, `riftPanel`, `updateRiftPanel`, `riftHud` | — |
| [rift.css](../../src/expeditions/rifts/rift.css) | 601 | 0 / 1 | — | — |
| [rifts.js](../../src/expeditions/rifts/rifts.js) | 323 | 3 / 10 | `RIFT_TOUCH`, `RIFT_RANGE`, `RIFT_COOLDOWN`, `ASCENSION_LEVEL`, `rifts`, `riftAt`, `mayAscend`, `riftLevel`, `inRift`, `riftProfile`, `startRift`, `riftPayout`, `skipRiftTime`, `tickRifts`, `validRifts`, `riftVolley` | [ascent-browser.mjs](../../tests/ascent-browser.mjs) +10 |

<a id="group-25"></a>

## src/expeditions/selka

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [selka-art.js](../../src/expeditions/selka/selka-art.js) | 47 | 8 / 1 | `selkaArt` | — |
| [selka-cities.js](../../src/expeditions/selka/selka-cities.js) | 338 | 9 / 2 | `pierArch`, `riverCities` | — |
| [selka-encounters.js](../../src/expeditions/selka/selka-encounters.js) | 82 | 2 / 3 | `emptyFight`, `selkaFight`, `selkaLord`, `inSelkaArena`, `helpedSelka`, `pausedSelka`, `canHitSelka`, `hitSelka`, `restoreSelkaRun`, `awakenSelka`, `cueLabel`, `operate`, `finishSelka`, `selkaHazard`, `tickSelkaFight`, `validSelkaFight`, `selkaCommand`, `selkaVolley` | — |
| [selka-gears.js](../../src/expeditions/selka/selka-gears.js) | 67 | 0 / 2 | `waterwheel`, `winch` | — |
| [selka-halls.js](../../src/expeditions/selka/selka-halls.js) | 295 | 7 / 1 | `alarmBounds`, `hall` | [selka-art.test.js](../../tests/selka-art.test.js) |
| [selka-map.js](../../src/expeditions/selka/selka-map.js) | 110 | 4 / 1 | `drawSelka`, `riverPlaces` | — |
| [selka-obstacles.js](../../src/expeditions/selka/selka-obstacles.js) | 96 | 2 / 6 | `selkaWidth`, `insideSelka`, `selkaLots`, `selkaObstacles`, `cedars`, `surveyPoles` | [selka-art.test.js](../../tests/selka-art.test.js) |
| [selka-plan.js](../../src/expeditions/selka/selka-plan.js) | 47 | 2 / 21 | `SELKA`, `MILL`, `ROOT`, `selkaCenters`, `selkaWidths`, `selkaZone`, `cutter`, `reeds`, `selkaRegion`, `SURGE_SECONDS`, `waterPhase`, `waterLevel`, `flooded` | [characters.test.js](../../tests/characters.test.js) +10 |
| [selka-roots.js](../../src/expeditions/selka/selka-roots.js) | 139 | 2 / 1 | `cedarRoots` | — |
| [selka-terrain.js](../../src/expeditions/selka/selka-terrain.js) | 34 | 0 / 6 | `SELKA`, `VALLEY_RADIUS`, `ramp`, `bankHeight`, `selkaHeight` | [selka-art.test.js](../../tests/selka-art.test.js) +1 |
| [selka-ui.js](../../src/expeditions/selka/selka-ui.js) | 168 | 4 / 2 | `riverTask`, `riverObjective`, `riverPrompt`, `riverSpeaker`, `riverBook`, `riverRoutes`, `riverSignature`, `riverUpdate` | — |
| [selka-valley.js](../../src/expeditions/selka/selka-valley.js) | 321 | 9 / 1 | `valley` | — |
| [selka-water.js](../../src/expeditions/selka/selka-water.js) | 270 | 3 / 2 | `floodMesh`, `waterMaterial`, `ripples`, `sprayCurtain`, `fallsAt` | [heavens-light.test.js](../../tests/heavens-light.test.js) +1 |
| [selka.css](../../src/expeditions/selka/selka.css) | 32 | 0 / 1 | — | — |
| [selka.js](../../src/expeditions/selka/selka.js) | 182 | 4 / 8 | `selkaCommand`, `selkaLord`, `selkaFight`, `inSelkaArena`, `selkaHazard`, `atGullwatch`, `nearReed`, `selkaRest`, `selkaRewards`, `createSelka`, `selkaAction`, `wakeSelka`, `riverCutter`, `visitSelka`, `selkaDefeat`, `tickSelka`, `validSelka` | [realm-scenarios.mjs](../../tests/realm-scenarios.mjs) +3 |

<a id="group-26"></a>

## src/expeditions/vaults

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [vault-signs.js](../../src/expeditions/vaults/vault-signs.js) | 57 | 3 / 1 | `vaultSigns` | — |
| [vault-ui.js](../../src/expeditions/vaults/vault-ui.js) | 53 | 4 / 3 | `vaultJournal`, `vaultRoutes`, `vaultDestination` | [long-roads.test.js](../../tests/long-roads.test.js) +1 |
| [vaults.js](../../src/expeditions/vaults/vaults.js) | 193 | 3 / 5 | `vaults`, `vaultAt`, `restoreVows`, `applyVows`, `vaultBoss`, `vaultTask`, `vaultInteraction`, `vaultXP`, `vaultAction`, `vaultDefeat`, `vaultVolley` | [long-roads.test.js](../../tests/long-roads.test.js) +3 |

<a id="group-27"></a>

## src/i18n/cs

Czech catalogs, loaded on demand. Check keys and placeholders with npm run check:i18n.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [base.json](../../src/i18n/cs/base.json) | 101 | 0 / 1 | — | — |
| [diagnostic.json](../../src/i18n/cs/diagnostic.json) | 56 | 0 / 1 | — | — |
| [entry.json](../../src/i18n/cs/entry.json) | 152 | 0 / 1 | — | — |
| [game.json](../../src/i18n/cs/game.json) | 299 | 0 / 1 | — | — |
| [index.js](../../src/i18n/cs/index.js) | 15 | 13 / 1 | `default` | [languages.test.js](../../tests/languages.test.js) +2 |
| [journeys.json](../../src/i18n/cs/journeys.json) | 689 | 0 / 1 | — | — |
| [labels.json](../../src/i18n/cs/labels.json) | 267 | 0 / 1 | — | — |
| [map.json](../../src/i18n/cs/map.json) | 238 | 0 / 1 | — | — |
| [market.json](../../src/i18n/cs/market.json) | 144 | 0 / 1 | — | — |
| [notices.json](../../src/i18n/cs/notices.json) | 228 | 0 / 1 | — | — |
| [quests.json](../../src/i18n/cs/quests.json) | 754 | 0 / 1 | — | — |
| [ring.json](../../src/i18n/cs/ring.json) | 59 | 0 / 1 | — | — |
| [touch.json](../../src/i18n/cs/touch.json) | 14 | 0 / 1 | — | — |
| [world.json](../../src/i18n/cs/world.json) | 298 | 0 / 1 | — | — |

<a id="group-28"></a>

## src/i18n/en

English fallback and canonical quest data shared by the client and host.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [base.json](../../src/i18n/en/base.json) | 101 | 0 / 1 | — | — |
| [diagnostic.json](../../src/i18n/en/diagnostic.json) | 56 | 0 / 1 | — | — |
| [entry.json](../../src/i18n/en/entry.json) | 152 | 0 / 1 | — | — |
| [game.json](../../src/i18n/en/game.json) | 299 | 0 / 1 | — | — |
| [index.js](../../src/i18n/en/index.js) | 15 | 13 / 1 | `default` | [languages.test.js](../../tests/languages.test.js) +1 |
| [journeys.json](../../src/i18n/en/journeys.json) | 689 | 0 / 1 | — | — |
| [labels.json](../../src/i18n/en/labels.json) | 267 | 0 / 1 | — | — |
| [map.json](../../src/i18n/en/map.json) | 238 | 0 / 1 | — | — |
| [market.json](../../src/i18n/en/market.json) | 144 | 0 / 1 | — | — |
| [notices.json](../../src/i18n/en/notices.json) | 228 | 0 / 2 | — | — |
| [quests.json](../../src/i18n/en/quests.json) | 754 | 0 / 4 | — | — |
| [ring.json](../../src/i18n/en/ring.json) | 59 | 0 / 1 | — | — |
| [touch.json](../../src/i18n/en/touch.json) | 14 | 0 / 1 | — | — |
| [world.json](../../src/i18n/en/world.json) | 298 | 0 / 1 | — | — |

<a id="group-29"></a>

## src/i18n

Resolve a device language and format display text at the UI boundary.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [index.js](../../src/i18n/index.js) | 99 | 2 / 51 | `preferredLanguage`, `language`, `t`, `plural`, `label`, `message`, `renderNotice` | [dhoram-network.test.js](../../tests/dhoram-network.test.js) +4 |

<a id="group-30"></a>

## src

main.js orchestrates the browser. rooms.js orchestrates a server room. Follow their imports one responsibility at a time.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [main.js](../../src/main.js) | 2333 | 95 / 0 | — | — |
| [rooms.js](../../src/rooms.js) | 876 | 23 / 1 | `attachRooms` | [arena-network.test.js](../../tests/arena-network.test.js) +31 |

<a id="group-31"></a>

## src/net

Input transport, packet representation and reconstruction of nearby state.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [continuity.js](../../src/net/continuity.js) | 13 | 0 / 2 | `beginBroadcast` | — |
| [control-channel.js](../../src/net/control-channel.js) | 21 | 0 / 1 | `controlChannel` | [behaviour.test.js](../../tests/behaviour.test.js) +5 |
| [diagnostics.js](../../src/net/diagnostics.js) | 62 | 0 / 3 | `diagnosticIssues`, `validReport` | [diagnostic-report.test.js](../../tests/diagnostic-report.test.js) +2 |
| [hero-snapshot.js](../../src/net/hero-snapshot.js) | 162 | 0 / 3 | `partyView`, `partyFrames`, `personal` | [frost-ward.test.js](../../tests/frost-ward.test.js) +3 |
| [online.js](../../src/net/online.js) | 46 | 0 / 4 | `publicGame`, `invited`, `inviteKey`, `isLocal`, `hostKey`, `invitation`, `backupMage`, `restoreMage` | — |
| [packed.js](../../src/net/packed.js) | 159 | 0 / 3 | `visualEvent`, `decodeEffects`, `projectile`, `readProjectile`, `equipped`, `readEquipped` | [avara.test.js](../../tests/avara.test.js) +11 |
| [party-stream.js](../../src/net/party-stream.js) | 68 | 2 / 1 | `partyBroadcast` | [delivery-gateway.test.js](../../tests/delivery-gateway.test.js) +3 |
| [reconnect.js](../../src/net/reconnect.js) | 66 | 0 / 1 | `reconnect` | [reconnect.test.js](../../tests/reconnect.test.js) +1 |
| [scene-delta.js](../../src/net/scene-delta.js) | 127 | 1 / 1 | `sceneDelta` | — |
| [stream.js](../../src/net/stream.js) | 108 | 1 / 2 | `streamFrame`, `readFrame`, `readState` | [age.test.js](../../tests/age.test.js) +27 |

<a id="group-32"></a>

## src/render

Follow view.js into the camera, lighting, scene construction and frame updates.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [actor-visibility.js](../../src/render/actor-visibility.js) | 73 | 0 / 1 | `actorVisibility` | [actor-visibility.test.js](../../tests/actor-visibility.test.js) +1 |
| [adaptation.js](../../src/render/adaptation.js) | 41 | 0 / 2 | `steadyThirty`, `recoveryGate` | — |
| [camera.js](../../src/render/camera.js) | 166 | 0 / 6 | `relative`, `cameraRig`, `companionFade`, `residentFade`, `terrainAim` | [camera.test.js](../../tests/camera.test.js) +4 |
| [cinder-ring.js](../../src/render/cinder-ring.js) | 191 | 3 / 1 | `cinderRing` | — |
| [conversation.js](../../src/render/conversation.js) | 305 | 9 / 1 | `conversation` | [school-portrait.test.js](../../tests/school-portrait.test.js) |
| [daylight.js](../../src/render/daylight.js) | 201 | 1 / 2 | `windowLight`, `nightDome` | — |
| [frame-budget.js](../../src/render/frame-budget.js) | 180 | 1 / 10 | `shadowClock`, `shadowSize`, `lightingChanged`, `lightBudget`, `labelScale`, `weatherQuality`, `sceneryQuality`, `reducedActors`, `compactActors`, `initialZoom`, `menuClock`, `portraitBudget`, `adaptiveBuffer` | [adaptive-recovery.test.js](../../tests/adaptive-recovery.test.js) +9 |
| [gpu-profile.js](../../src/render/gpu-profile.js) | 48 | 0 / 1 | `gpuProfile` | [local-profile.test.js](../../tests/local-profile.test.js) |
| [ground-sampling.js](../../src/render/ground-sampling.js) | 12 | 3 / 1 | `actorDestination` | [ground-sampling.test.js](../../tests/ground-sampling.test.js) |
| [ground-tiles.js](../../src/render/ground-tiles.js) | 54 | 0 / 2 | `commonTiles`, `groundTiles` | [asset-steps.js](../../tests/asset-steps.js) +1 |
| [inspection.js](../../src/render/inspection.js) | 27 | 0 / 1 | `inspectionGeometry` | [behaviour.test.js](../../tests/behaviour.test.js) +2 |
| [lens-clearance.js](../../src/render/lens-clearance.js) | 99 | 11 / 1 | `lensClearance` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) +5 |
| [lightshafts.js](../../src/render/lightshafts.js) | 121 | 1 / 1 | `lightshafts` | [heavens-light.test.js](../../tests/heavens-light.test.js) |
| [loading.js](../../src/render/loading.js) | 172 | 1 / 3 | `yieldTurn`, `watchAssets`, `textureJobs`, `stagePrograms`, `previewPrograms`, `finishUploads` | [crossing-steps.js](../../tests/crossing-steps.js) +4 |
| [palette.js](../../src/render/palette.js) | 20 | 0 / 8 | `hueColors`, `spellColors`, `gearColors`, `castLight` | [shore-light.test.js](../../tests/shore-light.test.js) |
| [patina.js](../../src/render/patina.js) | 118 | 0 / 26 | `patina`, `weathering` | [lighting-work.test.js](../../tests/lighting-work.test.js) |
| [portrait-uploads.js](../../src/render/portrait-uploads.js) | 39 | 2 / 1 | `uploadPortrait` | [school-portrait.test.js](../../tests/school-portrait.test.js) |
| [presentation.js](../../src/render/presentation.js) | 50 | 0 / 1 | `present` | [frame-steps.js](../../tests/frame-steps.js) +2 |
| [probe.js](../../src/render/probe.js) | 34 | 0 / 2 | `reflectionProbe` | [heavens-light.test.js](../../tests/heavens-light.test.js) |
| [realm.js](../../src/render/realm.js) | 787 | 18 / 14 | `glowMap`, `halo`, `glyph`, `surface`, `warmGround`, `startGround`, `createRealm`, `createRealmAsync` | [streaming-profile.mjs](../../tests/streaming-profile.mjs) +3 |
| [shadow-programs.js](../../src/render/shadow-programs.js) | 58 | 0 / 1 | `prepareShadows` | [loading.test.js](../../tests/loading.test.js) |
| [shadow-target.js](../../src/render/shadow-target.js) | 36 | 0 / 2 | `configureShadows`, `ensureShadowTarget` | [asset-steps.js](../../tests/asset-steps.js) +1 |
| [sky-clouds.js](../../src/render/sky-clouds.js) | 105 | 1 / 5 | `cloudGLSL`, `windOffsets`, `cloudAlong` | — |
| [sky-cycle.js](../../src/render/sky-cycle.js) | 27 | 3 / 3 | `skyCycle` | [heavens-light.test.js](../../tests/heavens-light.test.js) +2 |
| [sky-shader.js](../../src/render/sky-shader.js) | 133 | 1 / 1 | `skyFragment` | — |
| [slices.js](../../src/render/slices.js) | 93 | 0 / 22 | `finishNow`, `runSlices`, `stagedScene` | [actor-pressure.test.js](../../tests/actor-pressure.test.js) +26 |
| [terrain-cache.js](../../src/render/terrain-cache.js) | 215 | 0 / 1 | `terrainCache` | [camera.test.js](../../tests/camera.test.js) +6 |
| [terrain-data.js](../../src/render/terrain-data.js) | 146 | 2 / 2 | `terrainIndices`, `terrainDetail`, `terrainData` | [puddles-steps.js](../../tests/puddles-steps.js) +4 |
| [travel-jobs.js](../../src/render/travel-jobs.js) | 29 | 0 / 1 | `destinationWork` | [crossing-steps.js](../../tests/crossing-steps.js) |
| [vertex-normals.js](../../src/render/vertex-normals.js) | 35 | 0 / 2 | `stageNormals` | — |
| [view.js](../../src/render/view.js) | 1759 | 69 / 1 | `assets`, `observeImages`, `createView` | — |
| [vista.js](../../src/render/vista.js) | 108 | 7 / 1 | `panorama` | [weather-quality.test.js](../../tests/weather-quality.test.js) |
| [weather.js](../../src/render/weather.js) | 364 | 19 / 1 | `orientKey`, `atmosphere` | [heavens-light.test.js](../../tests/heavens-light.test.js) +1 |

<a id="group-33"></a>

## src/render/actors

Procedural modelling, rigging, face detail, equipment and creature materials.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [actors.js](../../src/render/actors/actors.js) | 3200 | 38 / 7 | `npcEyes`, `riggedMesh`, `fadedActorSample`, `prepareActor`, `stageResident`, `dungeonColor`, `createActor` | [actor-pressure.test.js](../../tests/actor-pressure.test.js) +47 |
| [approach.js](../../src/render/actors/approach.js) | 44 | 1 / 1 | `approachingActor` | [crowd-steps.js](../../tests/crowd-steps.js) +1 |
| [armorer.js](../../src/render/actors/armorer.js) | 250 | 0 / 1 | `fittings` | — |
| [avara-regalia.js](../../src/render/actors/avara-regalia.js) | 207 | 0 / 1 | `fittings` | — |
| [beast-anatomy.js](../../src/render/actors/beast-anatomy.js) | 59 | 0 / 3 | `tuft`, `throat`, `hornCurve` | — |
| [bride.js](../../src/render/actors/bride.js) | 610 | 2 / 1 | `brideSuit`, `brideVeil`, `bridalMotion` | — |
| [casting-hand.js](../../src/render/actors/casting-hand.js) | 93 | 0 / 1 | `castingJoints`, `rigHand`, `castingHand`, `castPhrase` | — |
| [contact-shadow.js](../../src/render/actors/contact-shadow.js) | 126 | 1 / 1 | `bakeShelter`, `shelterSteps` | [foundry-cast.test.js](../../tests/foundry-cast.test.js) +1 |
| [cuirass.js](../../src/render/actors/cuirass.js) | 205 | 0 / 1 | `cuirass`, `celestialPlate`, `hauberk` | [inspection-steps.js](../../tests/inspection-steps.js) |
| [dark-elf.js](../../src/render/actors/dark-elf.js) | 369 | 0 / 2 | `elvenFeatures`, `elvenHair` | — |
| [deep-court.js](../../src/render/actors/deep-court.js) | 381 | 0 / 1 | `courts`, `deepCourt` | — |
| [dermis.js](../../src/render/actors/dermis.js) | 45 | 0 / 1 | `dermis` | [sculpt.test.js](../../tests/sculpt.test.js) |
| [dwarven-groom.js](../../src/render/actors/dwarven-groom.js) | 270 | 0 / 2 | `dwarfHead`, `dwarfGroom` | — |
| [elder-preview.js](../../src/render/actors/elder-preview.js) | 35 | 2 / 1 | `elderPreview` | [crossing-steps.js](../../tests/crossing-steps.js) +1 |
| [expedition-cast.js](../../src/render/actors/expedition-cast.js) | 55 | 0 / 1 | `expeditionCast` | [avara-cast.test.js](../../tests/avara-cast.test.js) +8 |
| [eyes.js](../../src/render/actors/eyes.js) | 311 | 0 / 1 | `paintEyes`, `paintBrow` | — |
| [features.js](../../src/render/actors/features.js) | 454 | 5 / 5 | `sculpt`, `stageSculpt` | — |
| [field-harness.js](../../src/render/actors/field-harness.js) | 268 | 0 / 1 | `fieldArms`, `fieldCollar`, `weatherSuit` | — |
| [foundry-regalia.js](../../src/render/actors/foundry-regalia.js) | 242 | 0 / 2 | `cantorFittings`, `inaraFittings` | — |
| [guard.js](../../src/render/actors/guard.js) | 63 | 0 / 1 | `guard` | — |
| [hadrun.js](../../src/render/actors/hadrun.js) | 589 | 3 / 1 | `hadrun` | — |
| [heraldry.js](../../src/render/actors/heraldry.js) | 146 | 0 / 1 | `vestures`, `heraldry` | [wardrobe.test.js](../../tests/wardrobe.test.js) |
| [hunter.js](../../src/render/actors/hunter.js) | 229 | 1 / 1 | `bow`, `archerPose` | — |
| [mage-court.js](../../src/render/actors/mage-court.js) | 541 | 3 / 1 | `stageMageHead` | — |
| [mesh-buffer.js](../../src/render/actors/mesh-buffer.js) | 81 | 3 / 1 | `MeshBuffer` | [rig-construction.test.js](../../tests/rig-construction.test.js) +1 |
| [mireth-regalia.js](../../src/render/actors/mireth-regalia.js) | 197 | 0 / 1 | `orchardFittings` | — |
| [mirror-hound.js](../../src/render/actors/mirror-hound.js) | 357 | 2 / 1 | `mirrorHound` | — |
| [northern-regalia.js](../../src/render/actors/northern-regalia.js) | 795 | 2 / 1 | `starMantle`, `northernSuit`, `cantorMotion` | — |
| [othrys-regalia.js](../../src/render/actors/othrys-regalia.js) | 124 | 0 / 1 | `starFittings` | — |
| [patch-index.js](../../src/render/actors/patch-index.js) | 73 | 0 / 2 | `OPEN`, `RING`, `LOFT`, `OVAL`, `DRAPE`, `compactSkin` | [actor-pressure.test.js](../../tests/actor-pressure.test.js) +1 |
| [pattern-cache.js](../../src/render/actors/pattern-cache.js) | 68 | 1 / 1 | `patternCache` | [actor-pressure.test.js](../../tests/actor-pressure.test.js) +1 |
| [people.js](../../src/render/actors/people.js) | 1667 | 2 / 2 | `people`, `npcEyes`, `craftsman` | — |
| [plating.js](../../src/render/actors/plating.js) | 929 | 0 / 1 | `sabaton`, `neckWrap`, `crownBand`, `fitCrown`, `tailored`, `villageStaff`, `forgeInlay`, `warMantle`, `marchingMage` | — |
| [portrait.js](../../src/render/actors/portrait.js) | 482 | 0 / 1 | `face`, `skull`, `specter`, `helmDetail` | — |
| [quadruped.js](../../src/render/actors/quadruped.js) | 166 | 3 / 2 | `quadruped` | [rig-construction.test.js](../../tests/rig-construction.test.js) |
| [rift-regalia.js](../../src/render/actors/rift-regalia.js) | 193 | 0 / 1 | `riftMantles`, `riftRegalia` | — |
| [river-finish.js](../../src/render/actors/river-finish.js) | 73 | 2 / 2 | `riverLight`, `riverFinish`, `wetClothes`, `eyeFilm` | [mireth-cast.test.js](../../tests/mireth-cast.test.js) +1 |
| [shipwreck-gear.js](../../src/render/actors/shipwreck-gear.js) | 234 | 0 / 1 | `saltBlessing`, `shipwreckGear` | — |
| [solar-regalia.js](../../src/render/actors/solar-regalia.js) | 795 | 1 / 1 | `sunMantle`, `sunSuit`, `solarMotion` | — |
| [surface-detail.js](../../src/render/actors/surface-detail.js) | 507 | 3 / 1 | `actorSkinBase`, `finishShader` | [tablet-actors.test.js](../../tests/tablet-actors.test.js) |
| [under-court.js](../../src/render/actors/under-court.js) | 590 | 4 / 1 | `underCourt`, `rigPendants`, `abyssSuit` | — |
| [visages.js](../../src/render/actors/visages.js) | 164 | 0 / 5 | `prepareVisages`, `uploadVisages`, `attachVisages`, `skinCoordinates`, `pigments` | [solar-regalia.test.js](../../tests/solar-regalia.test.js) |
| [warbands.js](../../src/render/actors/warbands.js) | 420 | 0 / 1 | `warband`, `drownedFace` | — |

<a id="group-34"></a>

## src/render/motion

Time, gait and combat state in. Joint or surface adjustments out.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [abyss-motion.js](../../src/render/motion/abyss-motion.js) | 62 | 0 / 1 | `abyssMotion` | — |
| [avara-motion.js](../../src/render/motion/avara-motion.js) | 122 | 1 / 1 | `avaraMotion`, `pendantMotion` | — |
| [choreography.js](../../src/render/motion/choreography.js) | 280 | 0 / 5 | `aimPolearm`, `aimHand`, `castingMotion`, `braceBow` | — |
| [duel-motion.js](../../src/render/motion/duel-motion.js) | 66 | 1 / 1 | `duelMotion` | — |
| [expression.js](../../src/render/motion/expression.js) | 116 | 0 / 1 | `expression` | [heavens-cast.test.js](../../tests/heavens-cast.test.js) |
| [film.js](../../src/render/motion/film.js) | 190 | 1 / 1 | `film` | — |
| [foundry-motion.js](../../src/render/motion/foundry-motion.js) | 74 | 0 / 1 | `foundryMotion` | — |
| [joint-rotation.js](../../src/render/motion/joint-rotation.js) | 9 | 0 / 3 | `setRelativeRotation` | — |
| [lunar-motion.js](../../src/render/motion/lunar-motion.js) | 84 | 0 / 1 | `lunarMotion` | [lethra-cast.test.js](../../tests/lethra-cast.test.js) |
| [mireth-motion.js](../../src/render/motion/mireth-motion.js) | 171 | 1 / 1 | `mirethMotion` | — |
| [motion.js](../../src/render/motion/motion.js) | 622 | 3 / 2 | `drapery`, `footfall`, `reaction`, `attackTrack`, `strideClock`, `locomotion`, `expression`, `followThrough`, `weightShift`, `pinions`, `footPlant`, `schoolPose`, `combatMotion`, `combatFootwork`, `shoulderGirdle` | [actors-frame.test.js](../../tests/actors-frame.test.js) +9 |
| [othrys-motion.js](../../src/render/motion/othrys-motion.js) | 150 | 1 / 1 | `othrysMotion` | — |
| [paw-stance.js](../../src/render/motion/paw-stance.js) | 109 | 1 / 1 | `pawStance` | — |
| [pose-transition.js](../../src/render/motion/pose-transition.js) | 106 | 0 / 3 | `poseBlend`, `poseTransition`, `turnTowards` | [strike-motion.test.js](../../tests/strike-motion.test.js) |
| [river-motion.js](../../src/render/motion/river-motion.js) | 45 | 0 / 4 | `bootClearance`, `riverPose`, `submersion`, `drawCurrent` | [river-motion.test.js](../../tests/river-motion.test.js) +1 |

<a id="group-35"></a>

## src/render/spells

Projectile, spell and impact visuals. Damage belongs to the rules.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [crystal.js](../../src/render/spells/crystal.js) | 40 | 0 / 3 | `glowMaterial`, `shards`, `stamp` | — |
| [duel-effects.js](../../src/render/spells/duel-effects.js) | 44 | 1 / 1 | `duelEffects` | [duel-motion.test.js](../../tests/duel-motion.test.js) |
| [ritual-fx.js](../../src/render/spells/ritual-fx.js) | 165 | 2 / 1 | `ritualFX` | [spell-work-steps.js](../../tests/spell-work-steps.js) |
| [sorcery.js](../../src/render/spells/sorcery.js) | 257 | 1 / 2 | `lightning`, `stream`, `shockwave` | [landscape-animation.test.js](../../tests/landscape-animation.test.js) +1 |
| [spell-effects.js](../../src/render/spells/spell-effects.js) | 297 | 5 / 1 | `styleMissile`, `spellEffects` | — |
| [spray.js](../../src/render/spells/spray.js) | 42 | 0 / 1 | `createSpray` | [spell-work.test.js](../../tests/spell-work.test.js) |
| [weapon-trail.js](../../src/render/spells/weapon-trail.js) | 73 | 0 / 1 | `weaponTrail` | [actors-frame.test.js](../../tests/actors-frame.test.js) |

<a id="group-36"></a>

## src/render/world

Meshes and effects for places. Compare with the walkable footprints in world.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [architecture.js](../../src/render/world/architecture.js) | 1239 | 16 / 1 | `createArchitecture` | [masonry-lifetime.test.js](../../tests/masonry-lifetime.test.js) +5 |
| [breakable-art.js](../../src/render/world/breakable-art.js) | 247 | 2 / 1 | `breakableArt` | [market-life.test.js](../../tests/market-life.test.js) |
| [cascade.js](../../src/render/world/cascade.js) | 936 | 6 / 1 | `surfaceCurrent`, `cataracts` | [cascade.test.js](../../tests/cascade.test.js) +4 |
| [cavern-batch.js](../../src/render/world/cavern-batch.js) | 72 | 2 / 1 | `batch` | [travel-preparation.test.js](../../tests/travel-preparation.test.js) |
| [city.js](../../src/render/world/city.js) | 737 | 11 / 5 | `frontage`, `doorSeal`, `lancet`, `cityZones`, `walks`, `streetLife` | [cities.test.js](../../tests/cities.test.js) +1 |
| [contact.js](../../src/render/world/contact.js) | 26 | 0 / 4 | `contactWeight`, `boxContact`, `contactFooting` | — |
| [escarpment.js](../../src/render/world/escarpment.js) | 137 | 2 / 1 | `mountainBelt`, `escarpment` | [escarpment.test.js](../../tests/escarpment.test.js) |
| [fauna.js](../../src/render/world/fauna.js) | 556 | 4 / 1 | `deerRuns`, `rookPass`, `rookFlights`, `fauna` | [fauna.test.js](../../tests/fauna.test.js) +2 |
| [fire.js](../../src/render/world/fire.js) | 70 | 0 / 4 | `turbulence`, `flameAt`, `fireTime` | — |
| [granite.js](../../src/render/world/granite.js) | 67 | 1 / 1 | `granite` | — |
| [grotto.js](../../src/render/world/grotto.js) | 948 | 7 / 1 | `createGrotto` | [streaming.test.js](../../tests/streaming.test.js) |
| [interiors.js](../../src/render/world/interiors.js) | 776 | 7 / 1 | `furnish`, `furnishSteps` | [houses.test.js](../../tests/houses.test.js) +1 |
| [masonry.js](../../src/render/world/masonry.js) | 536 | 6 / 3 | `stageMasonry`, `masonryKit` | [actor-visibility.test.js](../../tests/actor-visibility.test.js) +12 |
| [palace.js](../../src/render/world/palace.js) | 460 | 3 / 2 | `cathedralTheme`, `palace`, `palaceSteps` | — |
| [ruin-sightlines.js](../../src/render/world/ruin-sightlines.js) | 129 | 1 / 4 | `ruinVisibility`, `stoneVisibility`, `meshFade`, `ruinSections`, `coverRuins` | [ruin-sightlines.test.js](../../tests/ruin-sightlines.test.js) +1 |
| [skyline.js](../../src/render/world/skyline.js) | 147 | 0 / 4 | `lanternTower`, `upperKeep`, `flyingButtresses` | — |
| [squall.js](../../src/render/world/squall.js) | 159 | 3 / 2 | `weatherEffects`, `precipitation`, `forkedLightning` | [weather-quality.test.js](../../tests/weather-quality.test.js) |
| [tree-sightlines.js](../../src/render/world/tree-sightlines.js) | 150 | 2 / 1 | `treeVisibility`, `rockVisibility`, `instanceCover` | [contact-steps.js](../../tests/contact-steps.js) +1 |
| [village.js](../../src/render/world/village.js) | 234 | 2 / 6 | `lantern`, `barrel`, `buildVillage` | — |
| [visibility.js](../../src/render/world/visibility.js) | 263 | 1 / 4 | `lightScenery`, `instanceBatch`, `detailRanges`, `compactDrum`, `sceneryFrustum`, `buildingFrustum`, `stageVisibility` | [frame-steps.js](../../tests/frame-steps.js) +3 |
| [wagon.js](../../src/render/world/wagon.js) | 758 | 1 / 1 | `createWagon` | [wardrobe.test.js](../../tests/wardrobe.test.js) |
| [water-sky.js](../../src/render/world/water-sky.js) | 47 | 1 / 5 | `reflectSky` | — |
| [waystones.js](../../src/render/world/waystones.js) | 92 | 5 / 1 | `waystones` | [world-cover.test.js](../../tests/world-cover.test.js) |
| [wilds.js](../../src/render/world/wilds.js) | 1083 | 11 / 4 | `plants`, `createWilds`, `wildsSteps` | [forest-transfer.mjs](../../tests/forest-transfer.mjs) +3 |

<a id="group-37"></a>

## src/server

Admission, durable storage, privacy, social features, commerce and output scheduling.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [account-deletion.js](../../src/server/account-deletion.js) | 95 | 7 / 1 | `deleteAccount` | [characters.test.js](../../tests/characters.test.js) +3 |
| [account-recovery.js](../../src/server/account-recovery.js) | 47 | 0 / 1 | `recoveryBudget`, `matchesRecovery`, `rotateRecovery` | [return-steps.js](../../tests/return-steps.js) |
| [characters.js](../../src/server/characters.js) | 136 | 4 / 5 | `CHARACTER_LIMIT`, `namePattern`, `activeSlot`, `characterAt`, `loginName`, `validCharacters`, `characterList`, `chooseCharacter` | [characters.test.js](../../tests/characters.test.js) +5 |
| [checkpoint-writer.js](../../src/server/checkpoint-writer.js) | 113 | 0 / 1 | `checkSaveSize`, `checkpointWriter` | — |
| [citizens.js](../../src/server/citizens.js) | 376 | 6 / 9 | `PUBLIC_CODE`, `REALM_SIZE`, `MAX_ACCOUNTS`, `validProfile`, `indexCitizens`, `admitCitizens`, `sendPeer`, `sendFriends`, `retryFriends`, `presence`, `hiddenFrom`, `acceptsInvite`, `privacy`, `friendship`, `chat` | [account-scale.mjs](../../tests/account-scale.mjs) +19 |
| [delivery-gateway.js](../../src/server/delivery-gateway.js) | 73 | 1 / 1 | `MAX_BUFFER`, `canDeliver`, `sendState`, `sendWelcome` | [delivery-gateway.test.js](../../tests/delivery-gateway.test.js) +1 |
| [diagnostic-intake.js](../../src/server/diagnostic-intake.js) | 115 | 2 / 1 | `diagnosticIntake` | [diagnostic-server.test.js](../../tests/diagnostic-server.test.js) |
| [diagnostic-review.js](../../src/server/diagnostic-review.js) | 152 | 2 / 0 | — | — |
| [diagnostic-store.js](../../src/server/diagnostic-store.js) | 128 | 0 / 2 | `maxBytes`, `recordBytes`, `reportLimit`, `retentionMs`, `reportFile`, `diagnosticStore` | [diagnostic-server.test.js](../../tests/diagnostic-server.test.js) |
| [drop-pages.js](../../src/server/drop-pages.js) | 81 | 1 / 1 | `PAGE_SCHEMA`, `PAGE_THRESHOLD`, `dormantDrops`, `packDrops`, `unpackRoster` | [drop-pages.test.js](../../tests/drop-pages.test.js) +3 |
| [market.js](../../src/server/market.js) | 225 | 4 / 3 | `validMarket`, `refreshMarket`, `market` | [checkpoint-writer.test.js](../../tests/checkpoint-writer.test.js) +3 |
| [moderate.js](../../src/server/moderate.js) | 42 | 4 / 0 | — | — |
| [moderation.js](../../src/server/moderation.js) | 141 | 0 / 5 | `acceptableContent`, `validSafety`, `validReports`, `pruneSafety`, `reportPlayer`, `moderate` | [moderation.test.js](../../tests/moderation.test.js) +2 |
| [party-store.js](../../src/server/party-store.js) | 544 | 13 / 3 | `REALM_BYTES`, `partyStore`, `enterParty`, `depart`, `commitClan`, `changeClan` | [account-scale.mjs](../../tests/account-scale.mjs) +46 |
| [progress-commit.js](../../src/server/progress-commit.js) | 144 | 1 / 2 | `advancePending`, `pauseNotice`, `SAVE_MS`, `writeCheckpoint`, `appendProgress`, `progressPending`, `PROGRESS_PAUSE_MS`, `waitForAdmission`, `discardCommands`, `commitProgress`, `retryProgress` | [progress-isolation.test.js](../../tests/progress-isolation.test.js) +3 |
| [realm-backup.js](../../src/server/realm-backup.js) | 231 | 3 / 0 | `backup` | [commons.test.js](../../tests/commons.test.js) +3 |
| [realm-clock.js](../../src/server/realm-clock.js) | 28 | 0 / 2 | `STEP_MS`, `realmClock`, `deliveryDue` | [behaviour.test.js](../../tests/behaviour.test.js) +3 |
| [realm-dashboard.js](../../src/server/realm-dashboard.js) | 157 | 1 / 1 | `readDashboard`, `dashboard`, `main` | [realm-ops.test.js](../../tests/realm-ops.test.js) +1 |
| [realm-input.js](../../src/server/realm-input.js) | 48 | 1 / 2 | `acceptInput`, `inputForStep`, `withAck` | [gateway-steps.js](../../tests/gateway-steps.js) +6 |
| [realm-ops.js](../../src/server/realm-ops.js) | 322 | 1 / 2 | `opsFile`, `intervalMs`, `stallShape`, `saveShape`, `realmMetrics`, `readiness`, `realmOps` | [ops-steps.js](../../tests/ops-steps.js) +3 |
| [realm-ownership.js](../../src/server/realm-ownership.js) | 32 | 0 / 1 | `MageOwners` | [realm-ownership.test.js](../../tests/realm-ownership.test.js) |
| [realm-stream.js](../../src/server/realm-stream.js) | 419 | 7 / 1 | `privateEvent`, `visibleEffect`, `publicMage`, `worldNews`, `publicEnemy`, `publicBolt`, `realmBroadcast` | [avara.test.js](../../tests/avara.test.js) +27 |
| [region-stream.js](../../src/server/region-stream.js) | 65 | 2 / 2 | `regionState`, `publicScope`, `regionFrames` | — |
| [return-tickets.js](../../src/server/return-tickets.js) | 36 | 0 / 1 | `returnTickets` | [reconnect.test.js](../../tests/reconnect.test.js) |
| [review-inbox.js](../../src/server/review-inbox.js) | 29 | 1 / 2 | `reviewInbox` | [commons.test.js](../../tests/commons.test.js) |
| [roster-pages.js](../../src/server/roster-pages.js) | 23 | 0 / 1 | `rosterPages` | [progress-steps.js](../../tests/progress-steps.js) |
| [static-site.js](../../src/server/static-site.js) | 111 | 0 / 1 | `cacheableAsset`, `staticSite` | [accessibility-browser.mjs](../../tests/accessibility-browser.mjs) +14 |
| [trade.js](../../src/server/trade.js) | 185 | 2 / 4 | `checkTrades`, `trade`, `trading`, `tradePartner` | [market.test.js](../../tests/market.test.js) +1 |
| [tunnel.js](../../src/server/tunnel.js) | 52 | 0 / 1 | `openTunnel` | — |
| [world-zones.js](../../src/server/world-zones.js) | 40 | 2 / 2 | `sceneZone`, `encounter`, `worldZones`, `siegePriority` | [realm-ownership.test.js](../../tests/realm-ownership.test.js) |

<a id="group-38"></a>

## src/world

Where things are, where you may walk, and how to get there.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [arena.js](../../src/world/arena.js) | 12 | 0 / 11 | `ring`, `arenaZone`, `inArena` | [arena-network.test.js](../../tests/arena-network.test.js) +3 |
| [cave-floor.js](../../src/world/cave-floor.js) | 57 | 1 / 3 | `caveWidth`, `insideCave`, `caveRocks`, `registerCaveRocks` | — |
| [caverns.js](../../src/world/caverns.js) | 45 | 1 / 14 | `FALLS`, `CAVES`, `elders`, `caveAt`, `fallAt`, `caveMask`, `registerCliffs` | [cascade.test.js](../../tests/cascade.test.js) +15 |
| [climate.js](../../src/world/climate.js) | 120 | 10 / 10 | `skyNames`, `bloodMoon`, `weatherAmount`, `climate` | [age.test.js](../../tests/age.test.js) +7 |
| [fallbanks.js](../../src/world/fallbanks.js) | 56 | 1 / 4 | `basins`, `riverbed`, `unobstructed`, `caveTrail` | [cascade.test.js](../../tests/cascade.test.js) +4 |
| [frontier.js](../../src/world/frontier.js) | 246 | 0 / 10 | `reaches`, `farRoads`, `frontierPosts`, `ease`, `biome`, `reachName`, `relief` | [long-roads.test.js](../../tests/long-roads.test.js) |
| [geography.js](../../src/world/geography.js) | 38 | 0 / 6 | `roomShift`, `LIMIT`, `moveOldPosition`, `migrateHero`, `upgradeMap` | [escarpment.test.js](../../tests/escarpment.test.js) +1 |
| [grove.js](../../src/world/grove.js) | 175 | 5 / 29 | `sectorSize`, `trunkRadius`, `graniteRadius`, `stream`, `grove`, `blockers` | [contact-route.js](../../tests/contact-route.js) +2 |
| [houses.js](../../src/world/houses.js) | 101 | 2 / 17 | `BUILDINGS`, `insideHouse`, `registerHouses` | [camera.test.js](../../tests/camera.test.js) +12 |
| [land.js](../../src/world/land.js) | 251 | 29 / 21 | `SITES`, `roads`, `trail`, `clear`, `river`, `height`, `terrainHeight`, `naturalHeight`, `actorRadius`, `obstacle`, `walkable`, `clearShot` | [abyss.test.js](../../tests/abyss.test.js) +36 |
| [market-life.js](../../src/world/market-life.js) | 285 | 1 / 1 | `workers`, `workerPosition` | [market-life.test.js](../../tests/market-life.test.js) |
| [palace-plan.js](../../src/world/palace-plan.js) | 115 | 0 / 9 | `palaceFloors`, `cathedralFloors`, `palacePillars`, `palaceHeight`, `insideFloor`, `boundary`, `palaceEdges`, `cathedralEdges`, `registerPalace` | [camera.test.js](../../tests/camera.test.js) +1 |
| [paths.js](../../src/world/paths.js) | 253 | 14 / 4 | `pathTo`, `followGuide`, `walkGuide` | [abyss.test.js](../../tests/abyss.test.js) +22 |
| [places.js](../../src/world/places.js) | 95 | 7 / 47 | `LIMIT`, `VILLAGES`, `CASTLES`, `DUNGEONS`, `INTERIORS`, `ROOMS`, `buildingAt`, `doorAt`, `WILDS`, `regionAt`, `WAYPOINTS`, `interiorAt`, `entrance`, `throne`, `bossPoint`, `wingPoint`, `atExit` | [abyss.test.js](../../tests/abyss.test.js) +61 |
| [plan.js](../../src/world/plan.js) | 387 | 2 / 9 | `marketHouses`, `wards`, `houses`, `cityRoads`, `cityClearance`, `districtAt`, `stalls`, `villageLamps`, `gatePiers`, `gateFires`, `depthFloors`, `depthEdges`, `blueprint`, `courtStandards`, `registerBuildings` | [cities.test.js](../../tests/cities.test.js) +2 |
| [ranges.js](../../src/world/ranges.js) | 107 | 2 / 3 | `tracks`, `uplift`, `plinths` | [highlands.test.js](../../tests/highlands.test.js) +1 |
| [stories.js](../../src/world/stories.js) | 358 | 5 / 8 | `speakers`, `storyProps`, `stories`, `restoreStories`, `storyMask`, `storyProgress`, `speakerAt`, `speakerLabel`, `deliveriesFor`, `storyTargets`, `storyInteraction`, `activeStory`, `validStoryAction`, `storyAction`, `storyKill`, `storyVisit` | [city-party.mjs](../../tests/city-party.mjs) +5 |
| [streets.js](../../src/world/streets.js) | 177 | 4 / 5 | `walks`, `streetPosition`, `streetPeople`, `passerby` | [age.test.js](../../tests/age.test.js) +4 |
| [terrain.js](../../src/world/terrain.js) | 341 | 25 / 4 | `SITES`, `roads`, `clamp`, `trail`, `clear`, `river`, `height`, `terrainHeight`, `naturalHeight` | [ground-sampling.test.js](../../tests/ground-sampling.test.js) +1 |
| [vigil.js](../../src/world/vigil.js) | 151 | 4 / 7 | `roadsides`, `troves`, `hiddenDoors`, `hiddenAt`, `atTrove`, `trouble`, `threatened`, `roadTarget`, `caravan`, `cartNear`, `vigil`, `defenseRun`, `finishVigil` | [age.test.js](../../tests/age.test.js) +4 |

<a id="group-39"></a>

## tests

Node checks, executable specification steps, socket clients, load tools and browser journeys.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [abyss.test.js](../../tests/abyss.test.js) | 220 | 9 / 0 | [abyss-plan.js](../../src/expeditions/abyss/abyss-plan.js), [abyss.js](../../src/expeditions/abyss/abyss.js), [abyss-art.js](../../src/expeditions/abyss/abyss-art.js) | — |
| [accessibility-browser.mjs](../../tests/accessibility-browser.mjs) | 156 | 1 / 0 | [static-site.js](../../src/server/static-site.js) | — |
| [account-scale.mjs](../../tests/account-scale.mjs) | 61 | 2 / 0 | [citizens.js](../../src/server/citizens.js), [party-store.js](../../src/server/party-store.js) | — |
| [actor-pressure.test.js](../../tests/actor-pressure.test.js) | 155 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [pattern-cache.js](../../src/render/actors/pattern-cache.js), [patch-index.js](../../src/render/actors/patch-index.js) | — |
| [actor-visibility.test.js](../../tests/actor-visibility.test.js) | 108 | 2 / 0 | [actor-visibility.js](../../src/render/actor-visibility.js), [masonry.js](../../src/render/world/masonry.js) | — |
| [actors-frame.test.js](../../tests/actors-frame.test.js) | 100 | 3 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js), [weapon-trail.js](../../src/render/spells/weapon-trail.js) | — |
| [adaptation-profile.mjs](../../tests/adaptation-profile.mjs) | 53 | 0 / 0 | — | — |
| [adaptive-browser.mjs](../../tests/adaptive-browser.mjs) | 82 | 1 / 0 | [static-site.js](../../src/server/static-site.js) | — |
| [adaptive-recovery.test.js](../../tests/adaptive-recovery.test.js) | 87 | 2 / 0 | [mobile-runtime.js](../../src/client/mobile-runtime.js), [frame-budget.js](../../src/render/frame-budget.js) | — |
| [age-browser.mjs](../../tests/age-browser.mjs) | 139 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [age.test.js](../../tests/age.test.js) | 198 | 7 / 0 | [sim.js](../../src/core/sim.js), [climate.js](../../src/world/climate.js), [disciplines.js](../../src/core/disciplines.js) | — |
| [almanac.test.js](../../tests/almanac.test.js) | 313 | 3 / 0 | [almanac.js](../../src/core/almanac.js), [land.js](../../src/world/land.js), [sim.js](../../src/core/sim.js) | — |
| [ancients.test.js](../../tests/ancients.test.js) | 104 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [animation-profile.mjs](../../tests/animation-profile.mjs) | 83 | 0 / 0 | — | — |
| [appearance.test.js](../../tests/appearance.test.js) | 43 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [sim.js](../../src/core/sim.js) | — |
| [arena-network.test.js](../../tests/arena-network.test.js) | 66 | 3 / 0 | [rooms.js](../../src/rooms.js), [arena.js](../../src/world/arena.js) | — |
| [arena.test.js](../../tests/arena.test.js) | 333 | 8 / 0 | [party-store.js](../../src/server/party-store.js), [sim.js](../../src/core/sim.js), [arena.js](../../src/core/arena.js) | — |
| [art-lab.mjs](../../tests/art-lab.mjs) | 125 | 0 / 0 | — | — |
| [ascent-browser.mjs](../../tests/ascent-browser.mjs) | 109 | 2 / 0 | [sim.js](../../src/core/sim.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [ascent.test.js](../../tests/ascent.test.js) | 169 | 3 / 0 | [sim.js](../../src/core/sim.js), [ascent.js](../../src/core/ascent.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [asset-budget-browser.mjs](../../tests/asset-budget-browser.mjs) | 289 | 0 / 0 | — | — |
| [asset-rights.test.js](../../tests/asset-rights.test.js) | 73 | 2 / 0 | — | — |
| [asset-steps.js](../../tests/asset-steps.js) | 84 | 2 / 0 | `assetSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [atlas-browser.mjs](../../tests/atlas-browser.mjs) | 110 | 1 / 0 | [horizon.js](../../src/client/atlas/horizon.js) | — |
| [atlas-steps.js](../../tests/atlas-steps.js) | 35 | 3 / 0 | `atlasSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [atlas.test.js](../../tests/atlas.test.js) | 45 | 3 / 0 | [ascent.js](../../src/core/ascent.js), [places.js](../../src/world/places.js), [horizon.js](../../src/client/atlas/horizon.js) | — |
| [attunement.test.js](../../tests/attunement.test.js) | 88 | 6 / 0 | [sim.js](../../src/core/sim.js), [attunement.js](../../src/core/attunement.js), [rift-sites.js](../../src/expeditions/rifts/rift-sites.js) | — |
| [audio-start.test.js](../../tests/audio-start.test.js) | 29 | 1 / 0 | [sound.js](../../src/audio/sound.js) | — |
| [avara-browser.mjs](../../tests/avara-browser.mjs) | 138 | 5 / 0 | [sim.js](../../src/core/sim.js), [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js), [avara-plan.js](../../src/expeditions/avara/avara-plan.js) | — |
| [avara-cast.test.js](../../tests/avara-cast.test.js) | 162 | 5 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js), [rehearsal.js](../../src/client/atlas/rehearsal.js), [shores-ui.js](../../src/client/atlas/shores-ui.js) | — |
| [avara-network.test.js](../../tests/avara-network.test.js) | 206 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [avara-plan.js](../../src/expeditions/avara/avara-plan.js) | — |
| [avara-steps.js](../../tests/avara-steps.js) | 158 | 7 / 0 | `avaraSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [avara-terrain.test.js](../../tests/avara-terrain.test.js) | 196 | 11 / 0 | [land.js](../../src/world/land.js), [lens-clearance.js](../../src/render/lens-clearance.js), [masonry.js](../../src/render/world/masonry.js) | — |
| [avara.test.js](../../tests/avara.test.js) | 659 | 10 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [behaviour.test.js](../../tests/behaviour.test.js) | 282 | 51 / 0 | [actors.js](../../src/render/actors/actors.js), [inspection.js](../../src/render/inspection.js), [control-channel.js](../../src/net/control-channel.js) | — |
| [bestiary.test.js](../../tests/bestiary.test.js) | 122 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [bride.test.js](../../tests/bride.test.js) | 105 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [brine-steps.js](../../tests/brine-steps.js) | 114 | 5 / 0 | `brineSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [browser.mjs](../../tests/browser.mjs) | 334 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [cache-browser.mjs](../../tests/cache-browser.mjs) | 95 | 1 / 0 | [static-site.js](../../src/server/static-site.js) | — |
| [cache-worker.test.js](../../tests/cache-worker.test.js) | 116 | 0 / 0 | — | — |
| [cache.test.js](../../tests/cache.test.js) | 107 | 1 / 0 | [static-site.js](../../src/server/static-site.js) | — |
| [camera.test.js](../../tests/camera.test.js) | 225 | 7 / 0 | [camera.js](../../src/render/camera.js), [lens-clearance.js](../../src/render/lens-clearance.js), [masonry.js](../../src/render/world/masonry.js) | — |
| [cascade.test.js](../../tests/cascade.test.js) | 83 | 4 / 0 | [caverns.js](../../src/world/caverns.js), [fallbanks.js](../../src/world/fallbanks.js), [land.js](../../src/world/land.js) | — |
| [cavern-profile.mjs](../../tests/cavern-profile.mjs) | 75 | 1 / 0 | [caverns.js](../../src/world/caverns.js) | — |
| [characters.test.js](../../tests/characters.test.js) | 257 | 7 / 0 | [sim.js](../../src/core/sim.js), [arena.js](../../src/core/arena.js), [account-deletion.js](../../src/server/account-deletion.js) | — |
| [checkpoint-pairs.mjs](../../tests/checkpoint-pairs.mjs) | 195 | 2 / 0 | [sim.js](../../src/core/sim.js), [party-store.js](../../src/server/party-store.js) | — |
| [checkpoint-writer.test.js](../../tests/checkpoint-writer.test.js) | 200 | 4 / 0 | [account-deletion.js](../../src/server/account-deletion.js), [citizens.js](../../src/server/citizens.js), [market.js](../../src/server/market.js) | — |
| [choreography.test.js](../../tests/choreography.test.js) | 164 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [spell-duration.js](../../src/core/spell-duration.js), [sim.js](../../src/core/sim.js) | — |
| [cities.test.js](../../tests/cities.test.js) | 104 | 7 / 0 | [city.js](../../src/render/world/city.js), [land.js](../../src/world/land.js), [masonry.js](../../src/render/world/masonry.js) | — |
| [city-party.mjs](../../tests/city-party.mjs) | 96 | 5 / 0 | [rooms.js](../../src/rooms.js), [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js) | — |
| [clan-save.test.js](../../tests/clan-save.test.js) | 80 | 1 / 0 | [party-store.js](../../src/server/party-store.js) | — |
| [client-archives.test.js](../../tests/client-archives.test.js) | 54 | 0 / 0 | — | — |
| [client-build.test.js](../../tests/client-build.test.js) | 58 | 2 / 0 | [mobile-runtime.js](../../src/client/mobile-runtime.js) | — |
| [codex-browser.mjs](../../tests/codex-browser.mjs) | 106 | 1 / 0 | [field-codex.js](../../src/client/codex/field-codex.js) | — |
| [codex.test.js](../../tests/codex.test.js) | 26 | 2 / 0 | [field-codex.js](../../src/client/codex/field-codex.js), [sim.js](../../src/core/sim.js) | — |
| [combat-index.test.js](../../tests/combat-index.test.js) | 171 | 4 / 0 | [battle-grid.js](../../src/core/battle-grid.js), [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js) | — |
| [combat-profile.mjs](../../tests/combat-profile.mjs) | 66 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [commons-browser.mjs](../../tests/commons-browser.mjs) | 180 | 0 / 0 | — | — |
| [commons.test.js](../../tests/commons.test.js) | 676 | 4 / 0 | [rooms.js](../../src/rooms.js), [citizens.js](../../src/server/citizens.js), [realm-backup.js](../../src/server/realm-backup.js) | — |
| [contact-browser.mjs](../../tests/contact-browser.mjs) | 158 | 0 / 0 | — | — |
| [contact-route.js](../../tests/contact-route.js) | 16 | 3 / 0 | `contactRoute` | [contact-steps.js](../../tests/contact-steps.js) |
| [contact-steps.js](../../tests/contact-steps.js) | 120 | 9 / 0 | `contactSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [controls-browser.mjs](../../tests/controls-browser.mjs) | 281 | 0 / 0 | — | — |
| [controls-input.test.js](../../tests/controls-input.test.js) | 252 | 1 / 0 | [controls.js](../../src/client/controls.js) | — |
| [cost-policy.test.js](../../tests/cost-policy.test.js) | 41 | 0 / 0 | — | — |
| [crossing-steps.js](../../tests/crossing-steps.js) | 135 | 7 / 0 | `crossingSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [crowd-steps.js](../../tests/crowd-steps.js) | 27 | 1 / 0 | `crowdSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [defense-credit.test.js](../../tests/defense-credit.test.js) | 225 | 4 / 0 | [sim.js](../../src/core/sim.js), [ascent.js](../../src/core/ascent.js), [realm-stream.js](../../src/server/realm-stream.js) | — |
| [defense-network.test.js](../../tests/defense-network.test.js) | 83 | 4 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [sim.js](../../src/core/sim.js) | — |
| [delayed-file.mjs](../../tests/delayed-file.mjs) | 53 | 0 / 0 | — | — |
| [delivery-gateway.test.js](../../tests/delivery-gateway.test.js) | 141 | 4 / 0 | [sim.js](../../src/core/sim.js), [party-stream.js](../../src/net/party-stream.js), [delivery-gateway.js](../../src/server/delivery-gateway.js) | — |
| [depths.test.js](../../tests/depths.test.js) | 230 | 3 / 0 | [sim.js](../../src/core/sim.js), [land.js](../../src/world/land.js), [places.js](../../src/world/places.js) | — |
| [dhoram-art.test.js](../../tests/dhoram-art.test.js) | 162 | 11 / 0 | [masonry.js](../../src/render/world/masonry.js), [dhoram-cities.js](../../src/expeditions/dhoram/dhoram-cities.js), [dhoram-gorge.js](../../src/expeditions/dhoram/dhoram-gorge.js) | — |
| [dhoram-browser.mjs](../../tests/dhoram-browser.mjs) | 149 | 3 / 0 | [sim.js](../../src/core/sim.js), [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | — |
| [dhoram-network.test.js](../../tests/dhoram-network.test.js) | 225 | 7 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | — |
| [dhoram-steps.js](../../tests/dhoram-steps.js) | 205 | 7 / 0 | `dhoramSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [dhoram.test.js](../../tests/dhoram.test.js) | 398 | 9 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [diagnostic-buffer.test.js](../../tests/diagnostic-buffer.test.js) | 166 | 1 / 0 | [frame-report.js](../../src/client/frame-report.js) | — |
| [diagnostic-report.test.js](../../tests/diagnostic-report.test.js) | 118 | 4 / 0 | [diagnostics.js](../../src/net/diagnostics.js), [diagnostic-report.js](../../src/client/diagnostic-report.js), [frame-report.js](../../src/client/frame-report.js) | — |
| [diagnostic-review.test.js](../../tests/diagnostic-review.test.js) | 124 | 1 / 0 | — | — |
| [diagnostic-server.test.js](../../tests/diagnostic-server.test.js) | 247 | 3 / 0 | [diagnostic-intake.js](../../src/server/diagnostic-intake.js), [diagnostic-store.js](../../src/server/diagnostic-store.js) | — |
| [diagnostics-browser.mjs](../../tests/diagnostics-browser.mjs) | 183 | 1 / 0 | [diagnostics.js](../../src/net/diagnostics.js) | — |
| [doors-browser.mjs](../../tests/doors-browser.mjs) | 259 | 4 / 0 | [sim.js](../../src/core/sim.js), [streets.js](../../src/world/streets.js), [houses.js](../../src/world/houses.js) | — |
| [doors.test.js](../../tests/doors.test.js) | 102 | 7 / 0 | [sim.js](../../src/core/sim.js), [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js) | — |
| [drop-pages.test.js](../../tests/drop-pages.test.js) | 91 | 4 / 0 | [sim.js](../../src/core/sim.js), [party-store.js](../../src/server/party-store.js), [citizens.js](../../src/server/citizens.js) | — |
| [duel-motion.test.js](../../tests/duel-motion.test.js) | 124 | 3 / 0 | [actors.js](../../src/render/actors/actors.js), [duel-effects.js](../../src/render/spells/duel-effects.js), [spell-duration.js](../../src/core/spell-duration.js) | — |
| [echoes-browser.mjs](../../tests/echoes-browser.mjs) | 196 | 2 / 0 | [sim.js](../../src/core/sim.js), [caverns.js](../../src/world/caverns.js) | — |
| [economy-recovery.test.js](../../tests/economy-recovery.test.js) | 275 | 6 / 0 | [barter.js](../../src/core/barter.js), [quests.js](../../src/core/quests.js), [citizens.js](../../src/server/citizens.js) | — |
| [eirn-browser.mjs](../../tests/eirn-browser.mjs) | 174 | 3 / 0 | [sim.js](../../src/core/sim.js), [eirn.js](../../src/expeditions/eirn/eirn.js), [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js) | — |
| [eirn-network.test.js](../../tests/eirn-network.test.js) | 152 | 6 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [places.js](../../src/world/places.js) | — |
| [eirn.test.js](../../tests/eirn.test.js) | 225 | 5 / 0 | [sim.js](../../src/core/sim.js), [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js), [places.js](../../src/world/places.js) | — |
| [elite-combat.test.js](../../tests/elite-combat.test.js) | 242 | 3 / 0 | [sim.js](../../src/core/sim.js), [ascent.js](../../src/core/ascent.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [escarpment.test.js](../../tests/escarpment.test.js) | 32 | 2 / 0 | [escarpment.js](../../src/render/world/escarpment.js), [geography.js](../../src/world/geography.js) | — |
| [expansion-browser.mjs](../../tests/expansion-browser.mjs) | 246 | 2 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js) | — |
| [expansion.test.js](../../tests/expansion.test.js) | 362 | 3 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [land.js](../../src/world/land.js) | — |
| [expedition-browser.mjs](../../tests/expedition-browser.mjs) | 126 | 1 / 0 | `testExpedition` | [avara-browser.mjs](../../tests/avara-browser.mjs) +5 |
| [expedition-stream.test.js](../../tests/expedition-stream.test.js) | 203 | 11 / 0 | [almanac.js](../../src/core/almanac.js), [chronicle.js](../../src/client/chronicle.js), [vigil.js](../../src/world/vigil.js) | — |
| [expression.test.js](../../tests/expression.test.js) | 67 | 1 / 0 | [motion.js](../../src/render/motion/motion.js) | — |
| [face-profile.test.js](../../tests/face-profile.test.js) | 14 | 1 / 0 | [mage-profile.js](../../src/core/mage-profile.js) | — |
| [falls-profile.mjs](../../tests/falls-profile.mjs) | 90 | 2 / 0 | [caverns.js](../../src/world/caverns.js), [fallbanks.js](../../src/world/fallbanks.js) | — |
| [fauna.test.js](../../tests/fauna.test.js) | 55 | 2 / 0 | [fauna.js](../../src/render/world/fauna.js), [land.js](../../src/world/land.js) | — |
| [field-combat-steps.js](../../tests/field-combat-steps.js) | 160 | 3 / 0 | `fieldCombatSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [forest-transfer.mjs](../../tests/forest-transfer.mjs) | 51 | 2 / 0 | [wilds.js](../../src/render/world/wilds.js), [slices.js](../../src/render/slices.js) | — |
| [foundry-cast.test.js](../../tests/foundry-cast.test.js) | 133 | 5 / 0 | [actors.js](../../src/render/actors/actors.js), [contact-shadow.js](../../src/render/actors/contact-shadow.js), [far-shores.js](../../src/client/atlas/far-shores.js) | — |
| [frame-profile.mjs](../../tests/frame-profile.mjs) | 245 | 0 / 0 | — | — |
| [frame-steps.js](../../tests/frame-steps.js) | 271 | 9 / 0 | `frameSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [frame.test.js](../../tests/frame.test.js) | 108 | 4 / 0 | [presentation.js](../../src/render/presentation.js), [frame-report.js](../../src/client/frame-report.js), [frame-budget.js](../../src/render/frame-budget.js) | — |
| [friends.test.js](../../tests/friends.test.js) | 74 | 0 / 0 | — | — |
| [frontiers-browser.mjs](../../tests/frontiers-browser.mjs) | 153 | 1 / 0 | [party-store.js](../../src/server/party-store.js) | — |
| [frost-ward.test.js](../../tests/frost-ward.test.js) | 163 | 6 / 0 | [sim.js](../../src/core/sim.js), [arena.js](../../src/core/arena.js), [realm-stream.js](../../src/server/realm-stream.js) | — |
| [gamepad-browser.mjs](../../tests/gamepad-browser.mjs) | 152 | 0 / 0 | — | — |
| [gamepad.test.js](../../tests/gamepad.test.js) | 81 | 1 / 0 | [gamepad.js](../../src/client/gamepad.js) | — |
| [gameplay-storage.test.js](../../tests/gameplay-storage.test.js) | 197 | 1 / 0 | [party-store.js](../../src/server/party-store.js) | — |
| [gateway-steps.js](../../tests/gateway-steps.js) | 73 | 5 / 0 | `receiver`, `gatewaySteps` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [gesture.test.js](../../tests/gesture.test.js) | 40 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [graphics-preferences.test.js](../../tests/graphics-preferences.test.js) | 120 | 4 / 0 | [frame-budget.js](../../src/render/frame-budget.js), [graphics-settings.js](../../src/client/graphics-settings.js), [frame-report.js](../../src/client/frame-report.js) | — |
| [ground-sampling.test.js](../../tests/ground-sampling.test.js) | 86 | 5 / 0 | [ground-sampling.js](../../src/render/ground-sampling.js), [cascade.js](../../src/render/world/cascade.js), [terrain.js](../../src/world/terrain.js) | — |
| [ground-tiles-browser.mjs](../../tests/ground-tiles-browser.mjs) | 69 | 0 / 0 | — | — |
| [guard.test.js](../../tests/guard.test.js) | 34 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [heavens-browser.mjs](../../tests/heavens-browser.mjs) | 59 | 2 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js) | — |
| [heavens-cast.test.js](../../tests/heavens-cast.test.js) | 128 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [expression.js](../../src/render/motion/expression.js) | — |
| [heavens-light.test.js](../../tests/heavens-light.test.js) | 142 | 10 / 0 | [sky-cycle.js](../../src/render/sky-cycle.js), [weather.js](../../src/render/weather.js), [probe.js](../../src/render/probe.js) | — |
| [heavens-steps.js](../../tests/heavens-steps.js) | 181 | 10 / 0 | `heavensSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [hero-detail-steps.js](../../tests/hero-detail-steps.js) | 55 | 5 / 0 | `heroDetailSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [highlands.test.js](../../tests/highlands.test.js) | 122 | 5 / 0 | [places.js](../../src/world/places.js), [ranges.js](../../src/world/ranges.js), [land.js](../../src/world/land.js) | — |
| [horizon-steps.js](../../tests/horizon-steps.js) | 182 | 9 / 0 | `horizonSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [housekeeping.test.js](../../tests/housekeeping.test.js) | 91 | 1 / 0 | — | — |
| [houses.test.js](../../tests/houses.test.js) | 101 | 6 / 0 | [houses.js](../../src/world/houses.js), [land.js](../../src/world/land.js), [stories.js](../../src/world/stories.js) | — |
| [hunts-browser.mjs](../../tests/hunts-browser.mjs) | 282 | 4 / 0 | [sim.js](../../src/core/sim.js), [almanac.js](../../src/core/almanac.js), [places.js](../../src/world/places.js) | — |
| [independent-server.mjs](../../tests/independent-server.mjs) | 105 | 1 / 0 | [party-store.js](../../src/server/party-store.js) | — |
| [inspection-browser.mjs](../../tests/inspection-browser.mjs) | 99 | 0 / 0 | — | — |
| [inspection-steps.js](../../tests/inspection-steps.js) | 155 | 6 / 0 | `inspectionSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [journey-locale.test.js](../../tests/journey-locale.test.js) | 42 | 5 / 0 | [sim.js](../../src/core/sim.js), [stories.js](../../src/world/stories.js), [eirn.js](../../src/expeditions/eirn/eirn.js) | — |
| [landscape-animation.test.js](../../tests/landscape-animation.test.js) | 100 | 3 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js), [sorcery.js](../../src/render/spells/sorcery.js) | — |
| [landscape-browser.mjs](../../tests/landscape-browser.mjs) | 187 | 1 / 0 | [places.js](../../src/world/places.js) | — |
| [languages-browser.mjs](../../tests/languages-browser.mjs) | 175 | 2 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js) | — |
| [languages.test.js](../../tests/languages.test.js) | 89 | 3 / 0 | [index.js](../../src/i18n/en/index.js), [index.js](../../src/i18n/cs/index.js), [index.js](../../src/i18n/index.js) | — |
| [leap.test.js](../../tests/leap.test.js) | 77 | 5 / 0 | [sim.js](../../src/core/sim.js), [leap.js](../../src/core/leap.js), [realm-input.js](../../src/server/realm-input.js) | — |
| [learning-lab.mjs](../../tests/learning-lab.mjs) | 39 | 0 / 0 | — | — |
| [lethra-art.test.js](../../tests/lethra-art.test.js) | 154 | 10 / 0 | [masonry.js](../../src/render/world/masonry.js), [lethra-cities.js](../../src/expeditions/lethra/lethra-cities.js), [lethra-lake.js](../../src/expeditions/lethra/lethra-lake.js) | — |
| [lethra-browser.mjs](../../tests/lethra-browser.mjs) | 162 | 3 / 0 | [sim.js](../../src/core/sim.js), [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js) | — |
| [lethra-cast.test.js](../../tests/lethra-cast.test.js) | 142 | 5 / 0 | [far-shores.js](../../src/client/atlas/far-shores.js), [rehearsal.js](../../src/client/atlas/rehearsal.js), [shores-ui.js](../../src/client/atlas/shores-ui.js) | — |
| [lethra-network.test.js](../../tests/lethra-network.test.js) | 192 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js) | — |
| [lethra-steps.js](../../tests/lethra-steps.js) | 216 | 12 / 0 | `lethraSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [lethra.test.js](../../tests/lethra.test.js) | 525 | 10 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [lifelike.test.js](../../tests/lifelike.test.js) | 72 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [inspection.js](../../src/render/inspection.js) | — |
| [lighting-profile.mjs](../../tests/lighting-profile.mjs) | 85 | 4 / 0 | [climate.js](../../src/world/climate.js), [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js), [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | — |
| [lighting-work.test.js](../../tests/lighting-work.test.js) | 54 | 5 / 0 | [patina.js](../../src/render/patina.js), [sky-cycle.js](../../src/render/sky-cycle.js), [frame-budget.js](../../src/render/frame-budget.js) | — |
| [likeness.test.js](../../tests/likeness.test.js) | 72 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [loading.test.js](../../tests/loading.test.js) | 307 | 4 / 0 | [shadow-programs.js](../../src/render/shadow-programs.js), [ground-tiles.js](../../src/render/ground-tiles.js), [loading.js](../../src/render/loading.js) | — |
| [local-profile-browser.mjs](../../tests/local-profile-browser.mjs) | 144 | 1 / 0 | [diagnostics.js](../../src/net/diagnostics.js) | — |
| [local-profile.test.js](../../tests/local-profile.test.js) | 126 | 2 / 0 | [local-profile.js](../../src/client/local-profile.js), [gpu-profile.js](../../src/render/gpu-profile.js) | — |
| [long-roads-browser.mjs](../../tests/long-roads-browser.mjs) | 154 | 2 / 0 | [places.js](../../src/world/places.js), [sim.js](../../src/core/sim.js) | — |
| [long-roads.test.js](../../tests/long-roads.test.js) | 191 | 8 / 0 | [sim.js](../../src/core/sim.js), [vaults.js](../../src/expeditions/vaults/vaults.js), [vault-ui.js](../../src/expeditions/vaults/vault-ui.js) | — |
| [loopback-proxy.mjs](../../tests/loopback-proxy.mjs) | 91 | 0 / 0 | `loopbackProxy` | [realm-capacity.mjs](../../tests/realm-capacity.mjs) |
| [market-browser.mjs](../../tests/market-browser.mjs) | 132 | 1 / 0 | [party-store.js](../../src/server/party-store.js) | — |
| [market-life.test.js](../../tests/market-life.test.js) | 114 | 8 / 0 | [streets.js](../../src/world/streets.js), [market-life.js](../../src/world/market-life.js), [expansion.js](../../src/client/expansion.js) | — |
| [market.test.js](../../tests/market.test.js) | 364 | 7 / 0 | [market.js](../../src/server/market.js), [citizens.js](../../src/server/citizens.js), [rooms.js](../../src/rooms.js) | — |
| [masonry-lifetime.test.js](../../tests/masonry-lifetime.test.js) | 220 | 4 / 0 | [architecture.js](../../src/render/world/architecture.js), [slices.js](../../src/render/slices.js), [places.js](../../src/world/places.js) | — |
| [masonry-slices.test.js](../../tests/masonry-slices.test.js) | 101 | 5 / 0 | [architecture.js](../../src/render/world/architecture.js), [slices.js](../../src/render/slices.js), [places.js](../../src/world/places.js) | — |
| [menu-budget.test.js](../../tests/menu-budget.test.js) | 28 | 1 / 0 | [frame-budget.js](../../src/render/frame-budget.js) | — |
| [milestone-steps.js](../../tests/milestone-steps.js) | 200 | 10 / 0 | `milestoneSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [mireth-browser.mjs](../../tests/mireth-browser.mjs) | 136 | 4 / 0 | [sim.js](../../src/core/sim.js), [avara-plan.js](../../src/expeditions/avara/avara-plan.js), [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | — |
| [mireth-cast.test.js](../../tests/mireth-cast.test.js) | 158 | 8 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js), [rehearsal.js](../../src/client/atlas/rehearsal.js), [shores-ui.js](../../src/client/atlas/shores-ui.js) | — |
| [mireth-network.test.js](../../tests/mireth-network.test.js) | 219 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | — |
| [mireth-routes.test.js](../../tests/mireth-routes.test.js) | 55 | 4 / 0 | [paths.js](../../src/world/paths.js), [expedition-ui.js](../../src/expeditions/expedition-ui.js), [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | — |
| [mireth-steps.js](../../tests/mireth-steps.js) | 170 | 10 / 0 | `mirethSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) | 161 | 12 / 0 | [land.js](../../src/world/land.js), [paths.js](../../src/world/paths.js), [lens-clearance.js](../../src/render/lens-clearance.js) | — |
| [mireth.test.js](../../tests/mireth.test.js) | 547 | 10 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [mirror-browser.mjs](../../tests/mirror-browser.mjs) | 133 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [mobile-runtime.test.js](../../tests/mobile-runtime.test.js) | 86 | 1 / 0 | [mobile-runtime.js](../../src/client/mobile-runtime.js) | — |
| [mobile-safety-browser.mjs](../../tests/mobile-safety-browser.mjs) | 180 | 0 / 0 | — | — |
| [mobile-startup-browser.mjs](../../tests/mobile-startup-browser.mjs) | 121 | 1 / 0 | [static-site.js](../../src/server/static-site.js) | — |
| [moderation.test.js](../../tests/moderation.test.js) | 140 | 5 / 0 | [account-deletion.js](../../src/server/account-deletion.js), [citizens.js](../../src/server/citizens.js), [moderation.js](../../src/server/moderation.js) | — |
| [monster-coverage.test.js](../../tests/monster-coverage.test.js) | 310 | 18 / 0 | [sim.js](../../src/core/sim.js), [almanac.js](../../src/core/almanac.js), [ascent.js](../../src/core/ascent.js) | — |
| [monster-render-browser.mjs](../../tests/monster-render-browser.mjs) | 104 | 0 / 0 | — | — |
| [monster-render-cases.js](../../tests/monster-render-cases.js) | 81 | 11 / 0 | `troops`, `rankAt`, `monster`, `monsterLooks`, `cueFor` | [monster-render.test.js](../../tests/monster-render.test.js) |
| [monster-render.test.js](../../tests/monster-render.test.js) | 109 | 2 / 0 | [ascent.js](../../src/core/ascent.js) | — |
| [motion.test.js](../../tests/motion.test.js) | 94 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [network-profile.mjs](../../tests/network-profile.mjs) | 220 | 0 / 0 | — | — |
| [new-horizons.test.js](../../tests/new-horizons.test.js) | 157 | 7 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js), [shores-ui.js](../../src/client/atlas/shores-ui.js), [far-shores.js](../../src/client/atlas/far-shores.js) | — |
| [norrveil-actors.test.js](../../tests/norrveil-actors.test.js) | 182 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [norrveil-browser.mjs](../../tests/norrveil-browser.mjs) | 226 | 3 / 0 | [sim.js](../../src/core/sim.js), [norrveil.js](../../src/expeditions/norrveil/norrveil.js), [norrveil-plan.js](../../src/expeditions/norrveil/norrveil-plan.js) | — |
| [norrveil-network.test.js](../../tests/norrveil-network.test.js) | 185 | 6 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [places.js](../../src/world/places.js) | — |
| [norrveil.test.js](../../tests/norrveil.test.js) | 348 | 6 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [paths.js](../../src/world/paths.js) | — |
| [north-steps.js](../../tests/north-steps.js) | 132 | 3 / 0 | `northSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [notice-events.test.js](../../tests/notice-events.test.js) | 47 | 2 / 0 | [sim.js](../../src/core/sim.js), [index.js](../../src/i18n/index.js) | — |
| [observation-steps.js](../../tests/observation-steps.js) | 34 | 1 / 0 | `pulse`, `observationSteps` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [observe-realm.mjs](../../tests/observe-realm.mjs) | 139 | 3 / 0 | `spareMiB`, `resourceIssue`, `waitForPower` | [realm-observation.test.js](../../tests/realm-observation.test.js) |
| [ops-steps.js](../../tests/ops-steps.js) | 206 | 4 / 0 | `opsSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [orsava-browser.mjs](../../tests/orsava-browser.mjs) | 212 | 3 / 0 | [sim.js](../../src/core/sim.js), [orsava.js](../../src/expeditions/orsava/orsava.js), [orsava-plan.js](../../src/expeditions/orsava/orsava-plan.js) | — |
| [orsava-network.test.js](../../tests/orsava-network.test.js) | 160 | 6 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [places.js](../../src/world/places.js) | — |
| [orsava.test.js](../../tests/orsava.test.js) | 345 | 7 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [paths.js](../../src/world/paths.js) | — |
| [othrys-browser.mjs](../../tests/othrys-browser.mjs) | 147 | 5 / 0 | [sim.js](../../src/core/sim.js), [othrys-plan.js](../../src/expeditions/othrys/othrys-plan.js), [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | — |
| [othrys-cast.test.js](../../tests/othrys-cast.test.js) | 133 | 5 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js), [rehearsal.js](../../src/client/atlas/rehearsal.js), [shores-ui.js](../../src/client/atlas/shores-ui.js) | — |
| [othrys-gaze.test.js](../../tests/othrys-gaze.test.js) | 28 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [othrys-network.test.js](../../tests/othrys-network.test.js) | 224 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [othrys-plan.js](../../src/expeditions/othrys/othrys-plan.js) | — |
| [othrys-steps.js](../../tests/othrys-steps.js) | 200 | 10 / 0 | `othrysSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [othrys-terrain.test.js](../../tests/othrys-terrain.test.js) | 158 | 11 / 0 | [land.js](../../src/world/land.js), [paths.js](../../src/world/paths.js), [lens-clearance.js](../../src/render/lens-clearance.js) | — |
| [othrys.test.js](../../tests/othrys.test.js) | 658 | 11 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [owner-updates.test.js](../../tests/owner-updates.test.js) | 125 | 4 / 0 | [sim.js](../../src/core/sim.js), [realm-stream.js](../../src/server/realm-stream.js), [stream.js](../../src/net/stream.js) | — |
| [packed.test.js](../../tests/packed.test.js) | 98 | 4 / 0 | [sim.js](../../src/core/sim.js), [realm-stream.js](../../src/server/realm-stream.js), [stream.js](../../src/net/stream.js) | — |
| [palaces.test.js](../../tests/palaces.test.js) | 83 | 6 / 0 | [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js), [palace-plan.js](../../src/world/palace-plan.js) | — |
| [party-profile.mjs](../../tests/party-profile.mjs) | 73 | 4 / 0 | [sim.js](../../src/core/sim.js), [hero-snapshot.js](../../src/net/hero-snapshot.js), [party-stream.js](../../src/net/party-stream.js) | — |
| [party-stream.test.js](../../tests/party-stream.test.js) | 67 | 4 / 0 | [sim.js](../../src/core/sim.js), [party-stream.js](../../src/net/party-stream.js), [hero-snapshot.js](../../src/net/hero-snapshot.js) | — |
| [people.test.js](../../tests/people.test.js) | 99 | 3 / 0 | [streets.js](../../src/world/streets.js), [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [pilgrimage.test.js](../../tests/pilgrimage.test.js) | 156 | 4 / 0 | [sim.js](../../src/core/sim.js), [caverns.js](../../src/world/caverns.js), [pilgrimage.js](../../src/core/pilgrimage.js) | — |
| [play-viewport.test.js](../../tests/play-viewport.test.js) | 57 | 2 / 0 | [play-viewport.js](../../src/client/play-viewport.js) | — |
| [presence.test.js](../../tests/presence.test.js) | 86 | 6 / 0 | [presence.js](../../src/client/presence.js), [sim.js](../../src/core/sim.js), [stream.js](../../src/net/stream.js) | — |
| [prism.test.js](../../tests/prism.test.js) | 62 | 4 / 0 | [prism.js](../../src/expeditions/dhoram/prism.js), [actors.js](../../src/render/actors/actors.js), [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | — |
| [progress-crash.test.js](../../tests/progress-crash.test.js) | 74 | 1 / 0 | [party-store.js](../../src/server/party-store.js) | — |
| [progress-isolation.test.js](../../tests/progress-isolation.test.js) | 369 | 4 / 0 | [rooms.js](../../src/rooms.js), [citizens.js](../../src/server/citizens.js), [progress-commit.js](../../src/server/progress-commit.js) | — |
| [progress-signals.test.js](../../tests/progress-signals.test.js) | 114 | 9 / 0 | [sim.js](../../src/core/sim.js), [norrveil-plan.js](../../src/expeditions/norrveil/norrveil-plan.js), [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | — |
| [progress-steps.js](../../tests/progress-steps.js) | 257 | 5 / 0 | `progressSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [public-persistence.test.js](../../tests/public-persistence.test.js) | 97 | 2 / 0 | [party-store.js](../../src/server/party-store.js), [progress-commit.js](../../src/server/progress-commit.js) | — |
| [published.test.js](../../tests/published.test.js) | 101 | 1 / 0 | [rooms.js](../../src/rooms.js) | — |
| [puddles-steps.js](../../tests/puddles-steps.js) | 88 | 5 / 0 | `puddleSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [quest-experience.test.js](../../tests/quest-experience.test.js) | 88 | 13 / 0 | [sim.js](../../src/core/sim.js), [ascent.js](../../src/core/ascent.js), [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js) | — |
| [quests-browser.mjs](../../tests/quests-browser.mjs) | 217 | 3 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [quests.js](../../src/core/quests.js) | — |
| [quests.test.js](../../tests/quests.test.js) | 285 | 6 / 0 | [sim.js](../../src/core/sim.js), [quests.js](../../src/core/quests.js), [land.js](../../src/world/land.js) | — |
| [realm-backup.test.js](../../tests/realm-backup.test.js) | 193 | 4 / 0 | [sim.js](../../src/core/sim.js), [citizens.js](../../src/server/citizens.js), [party-store.js](../../src/server/party-store.js) | — |
| [realm-capacity.mjs](../../tests/realm-capacity.mjs) | 694 | 15 / 0 | [places.js](../../src/world/places.js), [control-channel.js](../../src/net/control-channel.js), [rooms.js](../../src/rooms.js) | — |
| [realm-client.js](../../tests/realm-client.js) | 44 | 2 / 0 | `enter` | [arena-network.test.js](../../tests/arena-network.test.js) +10 |
| [realm-endurance.test.js](../../tests/realm-endurance.test.js) | 420 | 3 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js) | — |
| [realm-ladder.mjs](../../tests/realm-ladder.mjs) | 82 | 2 / 0 | `trialIssues`, `runTrials` | [realm-ladder.test.js](../../tests/realm-ladder.test.js) |
| [realm-ladder.test.js](../../tests/realm-ladder.test.js) | 48 | 3 / 0 | — | — |
| [realm-observation.test.js](../../tests/realm-observation.test.js) | 150 | 5 / 0 | — | — |
| [realm-ops.test.js](../../tests/realm-ops.test.js) | 517 | 5 / 0 | [rooms.js](../../src/rooms.js), [citizens.js](../../src/server/citizens.js), [realm-clock.js](../../src/server/realm-clock.js) | — |
| [realm-ownership.test.js](../../tests/realm-ownership.test.js) | 87 | 7 / 0 | [sim.js](../../src/core/sim.js), [party-stream.js](../../src/net/party-stream.js), [stream.js](../../src/net/stream.js) | — |
| [realm-route.mjs](../../tests/realm-route.mjs) | 105 | 5 / 0 | `captureProgress`, `scheduledCast`, `defend`, `readDefender`, `rallyStart`, `routeFor`, `observeSiege` | [horizon-steps.js](../../tests/horizon-steps.js) +3 |
| [realm-scenarios.mjs](../../tests/realm-scenarios.mjs) | 142 | 5 / 0 | `saveRetryDelay`, `scenarioPassed`, `prepareBossRooms`, `localScenario` | [realm-capacity.mjs](../../tests/realm-capacity.mjs) +2 |
| [realm-siege.test.js](../../tests/realm-siege.test.js) | 265 | 8 / 0 | [sim.js](../../src/core/sim.js), [control-channel.js](../../src/net/control-channel.js), [packed.js](../../src/net/packed.js) | — |
| [realm-stream.test.js](../../tests/realm-stream.test.js) | 396 | 7 / 0 | [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js), [sim.js](../../src/core/sim.js), [realm-stream.js](../../src/server/realm-stream.js) | — |
| [reconnect-browser.mjs](../../tests/reconnect-browser.mjs) | 85 | 2 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js) | — |
| [reconnect.test.js](../../tests/reconnect.test.js) | 99 | 2 / 0 | [return-tickets.js](../../src/server/return-tickets.js), [reconnect.js](../../src/net/reconnect.js) | — |
| [recovery-browser.mjs](../../tests/recovery-browser.mjs) | 118 | 1 / 0 | [rooms.js](../../src/rooms.js) | — |
| [recovery-drill.test.js](../../tests/recovery-drill.test.js) | 411 | 4 / 0 | [barter.js](../../src/core/barter.js), [reconnect.js](../../src/net/reconnect.js), [party-store.js](../../src/server/party-store.js) | — |
| [recovery.test.js](../../tests/recovery.test.js) | 187 | 4 / 0 | [citizens.js](../../src/server/citizens.js), [characters.js](../../src/server/characters.js), [market.js](../../src/server/market.js) | — |
| [region-steps.js](../../tests/region-steps.js) | 36 | 4 / 0 | `regionSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [region-stream.test.js](../../tests/region-stream.test.js) | 120 | 5 / 0 | [sim.js](../../src/core/sim.js), [othrys-plan.js](../../src/expeditions/othrys/othrys-plan.js), [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js) | — |
| [release-browser.mjs](../../tests/release-browser.mjs) | 130 | 1 / 0 | [realm-dashboard.js](../../src/server/realm-dashboard.js) | — |
| [release-check.test.js](../../tests/release-check.test.js) | 56 | 2 / 0 | — | — |
| [release-steps.js](../../tests/release-steps.js) | 49 | 1 / 0 | `fixture`, `releaseSteps` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [render-profile.mjs](../../tests/render-profile.mjs) | 314 | 4 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js), [citizens.js](../../src/server/citizens.js) | — |
| [replica-profile.mjs](../../tests/replica-profile.mjs) | 54 | 2 / 0 | [sim.js](../../src/core/sim.js), [realm-stream.js](../../src/server/realm-stream.js) | — |
| [response-steps.js](../../tests/response-steps.js) | 50 | 3 / 0 | `responseSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [responsiveness-browser.mjs](../../tests/responsiveness-browser.mjs) | 112 | 2 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js) | — |
| [responsiveness.test.js](../../tests/responsiveness.test.js) | 163 | 7 / 0 | [mobile-runtime.js](../../src/client/mobile-runtime.js), [control-channel.js](../../src/net/control-channel.js), [realm-input.js](../../src/server/realm-input.js) | — |
| [restore-steps.js](../../tests/restore-steps.js) | 50 | 3 / 0 | `restoreSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [return-browser.mjs](../../tests/return-browser.mjs) | 123 | 0 / 0 | — | — |
| [return-steps.js](../../tests/return-steps.js) | 159 | 13 / 0 | `returnSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [rewards-integration.test.js](../../tests/rewards-integration.test.js) | 175 | 5 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [almanac.js](../../src/core/almanac.js) | — |
| [rewards.test.js](../../tests/rewards.test.js) | 185 | 1 / 0 | [rewards.js](../../src/core/rewards.js) | — |
| [rift-sound.test.js](../../tests/rift-sound.test.js) | 106 | 2 / 0 | [rift-sound.js](../../src/audio/rift-sound.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [rifts-browser.mjs](../../tests/rifts-browser.mjs) | 173 | 0 / 0 | — | — |
| [rifts-touch.mjs](../../tests/rifts-touch.mjs) | 90 | 2 / 0 | [sim.js](../../src/core/sim.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [rifts.test.js](../../tests/rifts.test.js) | 385 | 6 / 0 | [rooms.js](../../src/rooms.js), [citizens.js](../../src/server/citizens.js), [sim.js](../../src/core/sim.js) | — |
| [rig-construction.test.js](../../tests/rig-construction.test.js) | 98 | 6 / 0 | [actors.js](../../src/render/actors/actors.js), [mesh-buffer.js](../../src/render/actors/mesh-buffer.js), [quadruped.js](../../src/render/actors/quadruped.js) | — |
| [rig-profile.mjs](../../tests/rig-profile.mjs) | 98 | 0 / 0 | — | — |
| [rig-work-steps.js](../../tests/rig-work-steps.js) | 56 | 2 / 0 | `rigWorkSteps`, `runColdRig` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [ring-browser.mjs](../../tests/ring-browser.mjs) | 138 | 2 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js) | — |
| [ring-steps.js](../../tests/ring-steps.js) | 170 | 8 / 0 | `ringSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [river-motion.test.js](../../tests/river-motion.test.js) | 90 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [river-finish.js](../../src/render/actors/river-finish.js), [river-motion.js](../../src/render/motion/river-motion.js) | — |
| [rooms.test.js](../../tests/rooms.test.js) | 569 | 3 / 0 | [places.js](../../src/world/places.js), [party-store.js](../../src/server/party-store.js), [rooms.js](../../src/rooms.js) | — |
| [roster-browser.mjs](../../tests/roster-browser.mjs) | 93 | 2 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js) | — |
| [roster-progress.test.js](../../tests/roster-progress.test.js) | 249 | 8 / 0 | [sim.js](../../src/core/sim.js), [party-store.js](../../src/server/party-store.js), [citizens.js](../../src/server/citizens.js) | — |
| [roster-scale.mjs](../../tests/roster-scale.mjs) | 144 | 6 / 0 | [sim.js](../../src/core/sim.js), [rewards.js](../../src/core/rewards.js), [citizens.js](../../src/server/citizens.js) | — |
| [ruin-sightlines.test.js](../../tests/ruin-sightlines.test.js) | 66 | 1 / 0 | [ruin-sightlines.js](../../src/render/world/ruin-sightlines.js) | — |
| [sanctuary.test.js](../../tests/sanctuary.test.js) | 95 | 2 / 0 | [sim.js](../../src/core/sim.js), [arena.js](../../src/world/arena.js) | — |
| [scenery-replay.mjs](../../tests/scenery-replay.mjs) | 82 | 2 / 0 | [architecture.js](../../src/render/world/architecture.js), [land.js](../../src/world/land.js) | — |
| [scenery-visibility.test.js](../../tests/scenery-visibility.test.js) | 182 | 2 / 0 | [slices.js](../../src/render/slices.js), [visibility.js](../../src/render/world/visibility.js) | — |
| [scenery.test.js](../../tests/scenery.test.js) | 158 | 3 / 0 | [wilds.js](../../src/render/world/wilds.js), [visibility.js](../../src/render/world/visibility.js), [slices.js](../../src/render/slices.js) | — |
| [school-portrait.test.js](../../tests/school-portrait.test.js) | 75 | 2 / 0 | [conversation.js](../../src/render/conversation.js), [portrait-uploads.js](../../src/render/portrait-uploads.js) | — |
| [schools.test.js](../../tests/schools.test.js) | 97 | 3 / 0 | [sim.js](../../src/core/sim.js), [disciplines.js](../../src/core/disciplines.js), [grimoire.js](../../src/client/grimoire.js) | — |
| [sculpt.test.js](../../tests/sculpt.test.js) | 68 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [dermis.js](../../src/render/actors/dermis.js) | — |
| [selka-art.test.js](../../tests/selka-art.test.js) | 61 | 5 / 0 | [selka-plan.js](../../src/expeditions/selka/selka-plan.js), [selka-terrain.js](../../src/expeditions/selka/selka-terrain.js), [selka-obstacles.js](../../src/expeditions/selka/selka-obstacles.js) | — |
| [selka-browser.mjs](../../tests/selka-browser.mjs) | 242 | 2 / 0 | [sim.js](../../src/core/sim.js), [selka-plan.js](../../src/expeditions/selka/selka-plan.js) | — |
| [selka-network.test.js](../../tests/selka-network.test.js) | 179 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [selka-plan.js](../../src/expeditions/selka/selka-plan.js) | — |
| [selka-resume.test.js](../../tests/selka-resume.test.js) | 68 | 4 / 0 | [sim.js](../../src/core/sim.js), [selka-plan.js](../../src/expeditions/selka/selka-plan.js), [land.js](../../src/world/land.js) | — |
| [selka-steps.js](../../tests/selka-steps.js) | 159 | 8 / 0 | `selkaSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [selka.test.js](../../tests/selka.test.js) | 366 | 10 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [shadow-target-browser.mjs](../../tests/shadow-target-browser.mjs) | 73 | 0 / 0 | — | — |
| [shadow-target.test.js](../../tests/shadow-target.test.js) | 137 | 1 / 0 | [shadow-target.js](../../src/render/shadow-target.js) | — |
| [shore-light.test.js](../../tests/shore-light.test.js) | 65 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [palette.js](../../src/render/palette.js), [rehearsal.js](../../src/client/atlas/rehearsal.js) | — |
| [shores-browser.mjs](../../tests/shores-browser.mjs) | 154 | 1 / 0 | [far-shores.js](../../src/client/atlas/far-shores.js) | — |
| [shores-steps.js](../../tests/shores-steps.js) | 157 | 9 / 0 | `shoreSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [siege.test.js](../../tests/siege.test.js) | 342 | 5 / 0 | [sim.js](../../src/core/sim.js), [siege.js](../../src/core/siege.js), [party-store.js](../../src/server/party-store.js) | — |
| [sim.test.js](../../tests/sim.test.js) | 414 | 3 / 0 | [land.js](../../src/world/land.js), [grove.js](../../src/world/grove.js), [sim.js](../../src/core/sim.js) | — |
| [simulation-trace.js](../../tests/simulation-trace.js) | 48 | 0 / 0 | `simulationTrace` | [ops-steps.js](../../tests/ops-steps.js) +2 |
| [simulation-trace.test.js](../../tests/simulation-trace.test.js) | 85 | 3 / 0 | [sim.js](../../src/core/sim.js), [realm-ops.js](../../src/server/realm-ops.js) | — |
| [sky-browser.mjs](../../tests/sky-browser.mjs) | 142 | 0 / 0 | — | — |
| [sky-light-browser.mjs](../../tests/sky-light-browser.mjs) | 200 | 0 / 0 | — | — |
| [sky.test.js](../../tests/sky.test.js) | 83 | 4 / 0 | [camera.js](../../src/render/camera.js), [selka-plan.js](../../src/expeditions/selka/selka-plan.js), [selka-terrain.js](../../src/expeditions/selka/selka-terrain.js) | — |
| [solar-regalia.test.js](../../tests/solar-regalia.test.js) | 182 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [visages.js](../../src/render/actors/visages.js) | — |
| [specifications.js](../../tests/specifications.js) | 36 | 0 / 0 | `examples` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [spell-profile.mjs](../../tests/spell-profile.mjs) | 107 | 0 / 0 | — | — |
| [spell-work-steps.js](../../tests/spell-work-steps.js) | 54 | 1 / 0 | `signature`, `spellWorkSteps` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [spell-work.test.js](../../tests/spell-work.test.js) | 175 | 3 / 0 | [sorcery.js](../../src/render/spells/sorcery.js), [spray.js](../../src/render/spells/spray.js) | — |
| [staged-actors.test.js](../../tests/staged-actors.test.js) | 123 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [slices.js](../../src/render/slices.js) | — |
| [static-dependencies.mjs](../../tests/static-dependencies.mjs) | 25 | 0 / 0 | — | — |
| [stories.test.js](../../tests/stories.test.js) | 273 | 6 / 0 | [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js), [land.js](../../src/world/land.js) | — |
| [streaming-profile.mjs](../../tests/streaming-profile.mjs) | 139 | 8 / 0 | [sim.js](../../src/core/sim.js), [wilds.js](../../src/render/world/wilds.js), [architecture.js](../../src/render/world/architecture.js) | — |
| [streaming.test.js](../../tests/streaming.test.js) | 403 | 18 / 0 | [sim.js](../../src/core/sim.js), [chart.js](../../src/client/chart.js), [architecture.js](../../src/render/world/architecture.js) | — |
| [strike-motion.test.js](../../tests/strike-motion.test.js) | 279 | 3 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js), [pose-transition.js](../../src/render/motion/pose-transition.js) | — |
| [strike-steps.js](../../tests/strike-steps.js) | 87 | 2 / 0 | `strikeSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [sun-steps.js](../../tests/sun-steps.js) | 179 | 7 / 0 | `sunSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [surface-detail.test.js](../../tests/surface-detail.test.js) | 52 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [survey-fixture.js](../../tests/survey-fixture.js) | 45 | 0 / 0 | `stage`, `independentStage` | [behaviour.test.js](../../tests/behaviour.test.js) +4 |
| [survey.test.js](../../tests/survey.test.js) | 105 | 2 / 0 | — | — |
| [sustained-profile.mjs](../../tests/sustained-profile.mjs) | 200 | 3 / 0 | `watchPresses`, `peakGaps`, `runSustained` | [sustained-profile.test.js](../../tests/sustained-profile.test.js) +1 |
| [sustained-profile.test.js](../../tests/sustained-profile.test.js) | 17 | 1 / 0 | — | — |
| [tablet-actors.test.js](../../tests/tablet-actors.test.js) | 122 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [approach.js](../../src/render/actors/approach.js), [slices.js](../../src/render/slices.js) | — |
| [tablet-menus-browser.mjs](../../tests/tablet-menus-browser.mjs) | 149 | 4 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js), [citizens.js](../../src/server/citizens.js) | — |
| [terrain-cache.test.js](../../tests/terrain-cache.test.js) | 362 | 8 / 0 | [world-jobs.js](../../src/client/world-jobs.js), [world-preparation.js](../../src/client/world-preparation.js), [terrain-data.js](../../src/render/terrain-data.js) | — |
| [terrain-pressure.test.js](../../tests/terrain-pressure.test.js) | 151 | 7 / 0 | [sim.js](../../src/core/sim.js), [land.js](../../src/world/land.js), [places.js](../../src/world/places.js) | — |
| [terrain-steps.js](../../tests/terrain-steps.js) | 81 | 2 / 0 | `terrainSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [touch-layout.test.js](../../tests/touch-layout.test.js) | 117 | 1 / 0 | [touch-layout.js](../../src/client/touch-layout.js) | — |
| [trade-browser.mjs](../../tests/trade-browser.mjs) | 156 | 2 / 0 | [party-store.js](../../src/server/party-store.js), [sim.js](../../src/core/sim.js) | — |
| [trade.test.js](../../tests/trade.test.js) | 279 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [trade.js](../../src/server/trade.js) | — |
| [traffic.test.js](../../tests/traffic.test.js) | 75 | 3 / 0 | [control-channel.js](../../src/net/control-channel.js), [realm-clock.js](../../src/server/realm-clock.js), [realm-input.js](../../src/server/realm-input.js) | — |
| [travel-preparation.test.js](../../tests/travel-preparation.test.js) | 136 | 10 / 0 | [caverns.js](../../src/world/caverns.js), [elder-preview.js](../../src/render/actors/elder-preview.js), [houses.js](../../src/world/houses.js) | — |
| [travel-profile.mjs](../../tests/travel-profile.mjs) | 397 | 7 / 0 | [sim.js](../../src/core/sim.js), [realm-stream.js](../../src/server/realm-stream.js), [static-site.js](../../src/server/static-site.js) | — |
| [tree-steps.js](../../tests/tree-steps.js) | 93 | 3 / 0 | `treeSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [trees-browser.mjs](../../tests/trees-browser.mjs) | 145 | 0 / 0 | — | — |
| [ultra-clarity-browser.mjs](../../tests/ultra-clarity-browser.mjs) | 226 | 0 / 0 | — | — |
| [under-court.test.js](../../tests/under-court.test.js) | 146 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [underking-browser.mjs](../../tests/underking-browser.mjs) | 174 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [vault.test.js](../../tests/vault.test.js) | 84 | 3 / 0 | [ascent.js](../../src/core/ascent.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [viewport-browser.mjs](../../tests/viewport-browser.mjs) | 213 | 1 / 0 | [static-site.js](../../src/server/static-site.js) | — |
| [viewport-steps.js](../../tests/viewport-steps.js) | 48 | 1 / 0 | `viewportSteps` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [visibility-browser.mjs](../../tests/visibility-browser.mjs) | 349 | 0 / 0 | — | — |
| [warbands.test.js](../../tests/warbands.test.js) | 114 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [wardrobe.test.js](../../tests/wardrobe.test.js) | 102 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [heraldry.js](../../src/render/actors/heraldry.js), [motion.js](../../src/render/motion/motion.js) | — |
| [water-profile.mjs](../../tests/water-profile.mjs) | 103 | 3 / 0 | [caverns.js](../../src/world/caverns.js), [terrain-data.js](../../src/render/terrain-data.js), [slices.js](../../src/render/slices.js) | — |
| [weather-browser.mjs](../../tests/weather-browser.mjs) | 126 | 1 / 0 | [caverns.js](../../src/world/caverns.js) | — |
| [weather-quality.test.js](../../tests/weather-quality.test.js) | 171 | 6 / 0 | [squall.js](../../src/render/world/squall.js), [weather.js](../../src/render/weather.js), [vista.js](../../src/render/vista.js) | — |
| [words-steps.js](../../tests/words-steps.js) | 123 | 6 / 0 | `wordsSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [world-cover.test.js](../../tests/world-cover.test.js) | 151 | 6 / 0 | [cascade.js](../../src/render/world/cascade.js), [waystones.js](../../src/render/world/waystones.js), [fauna.js](../../src/render/world/fauna.js) | — |
| [world-worker-browser.mjs](../../tests/world-worker-browser.mjs) | 90 | 5 / 0 | [world-jobs.js](../../src/client/world-jobs.js), [walk-planner.js](../../src/client/walk-planner.js), [world-preparation.js](../../src/client/world-preparation.js) | — |
| [world-worker.test.js](../../tests/world-worker.test.js) | 175 | 12 / 0 | [terrain-data.js](../../src/render/terrain-data.js), [terrain-cache.js](../../src/render/terrain-cache.js), [world-jobs.js](../../src/client/world-jobs.js) | — |
| [zone-steps.js](../../tests/zone-steps.js) | 83 | 4 / 0 | `zoneSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |

<a id="group-40"></a>

## tests/fixtures

Platform project configuration and build metadata.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [diagnostics.js](../../tests/fixtures/diagnostics.js) | 15 | 0 / 0 | `exampleReport` | [diagnostic-report.test.js](../../tests/diagnostic-report.test.js) +2 |
| [economy-host.mjs](../../tests/fixtures/economy-host.mjs) | 44 | 2 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js) | — |
| [recovery-host.mjs](../../tests/fixtures/recovery-host.mjs) | 51 | 0 / 0 | — | — |

<a id="group-41"></a>

## tools

Build and maintenance commands plus the interactive learning lab. Run through package.json when a script is available.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [art-lab.html](../../tools/art-lab.html) | 85 | 0 / 0 | — | — |
| [art-lab.js](../../tools/art-lab.js) | 276 | 2 / 0 | — | — |
| [basis-evaluation.mjs](../../tools/basis-evaluation.mjs) | 187 | 0 / 0 | — | — |
| [capacity-report.mjs](../../tools/capacity-report.mjs) | 224 | 1 / 0 | `capacityIssues`, `independentTrial`, `stageSurvey` | [behaviour.test.js](../../tests/behaviour.test.js) +2 |
| [code-atlas.mjs](../../tools/code-atlas.mjs) | 300 | 0 / 0 | `sourceGraph`, `reachable`, `runtimeAudit`, `documentGraph` | [asset-rights.test.js](../../tests/asset-rights.test.js) +1 |
| [day-report.mjs](../../tools/day-report.mjs) | 34 | 2 / 1 | `dayReport` | [observe-realm.mjs](../../tests/observe-realm.mjs) |
| [housekeeping.mjs](../../tools/housekeeping.mjs) | 123 | 0 / 0 | `captures`, `viteResidue`, `pruneResidue` | [housekeeping.test.js](../../tests/housekeeping.test.js) |
| [learning-lab.css](../../tools/learning-lab.css) | 168 | 0 / 0 | — | — |
| [learning-lab.html](../../tools/learning-lab.html) | 67 | 0 / 0 | — | — |
| [learning-lab.js](../../tools/learning-lab.js) | 190 | 6 / 0 | — | — |
| [mage-portraits.mjs](../../tools/mage-portraits.mjs) | 58 | 0 / 0 | — | — |
| [mobile-tiles.mjs](../../tools/mobile-tiles.mjs) | 86 | 1 / 0 | — | — |
| [notices.mjs](../../tools/notices.mjs) | 119 | 1 / 0 | — | — |
| [package.mjs](../../tools/package.mjs) | 76 | 1 / 0 | — | — |
| [prism-collar.py](../../tools/prism-collar.py) | 94 | 0 / 0 | — | — |
| [realm-endurance.mjs](../../tools/realm-endurance.mjs) | 385 | 0 / 3 | `deliveryMeter`, `workload`, `positionStatus`, `recordPosition`, `approach`, `memoryFields`, `memoryTrend`, `healthRollup`, `activityReport`, `delivered`, `siegeReport`, `independentTransport`, `workloadIssues`, `enduranceShape`, `restoredRun`, `soakReport` | [horizon-steps.js](../../tests/horizon-steps.js) +6 |
| [realm-observation.mjs](../../tools/realm-observation.mjs) | 145 | 1 / 1 | `journalLimit`, `freeSpace`, `createJournal`, `checkPulse`, `requireDuration`, `processSample`, `observe`, `readObservation` | [observation-steps.js](../../tests/observation-steps.js) +3 |
| [realm-ops.mjs](../../tools/realm-ops.mjs) | 5 | 1 / 0 | — | — |
| [release-check.mjs](../../tools/release-check.mjs) | 97 | 1 / 0 | `fingerprint`, `receipt`, `verify`, `checkSequence` | [observe-realm.mjs](../../tests/observe-realm.mjs) +2 |
| [rights.mjs](../../tools/rights.mjs) | 79 | 0 / 2 | `inventory`, `previewFiles`, `checkAssets`, `checkComponents` | [asset-rights.test.js](../../tests/asset-rights.test.js) |
| [sign-play-macos.py](../../tools/sign-play-macos.py) | 90 | 0 / 0 | — | — |

¹ Importers exclude tests. For every direct edge and check, run `node tools/code-atlas.mjs src/world/land.js` with the desired path.
