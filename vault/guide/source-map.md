---
type: note
project: "[[vault/projects/dark-dance]]"
area: Engineering
status: active
---

# Source map

[Start here](start.md) · [Architecture](architecture.md) · [Generator](../../tools/code-atlas.mjs)

Generated with `npm run guide:write`. Run `npm run guide:check` after moving a file or changing an export.

594 source, configuration and test files. The 372 files in src contain 85209 lines. Local imports include re-exports, literal dynamic imports and relative stylesheet references. Counts exclude third-party packages. A dash in the checks column means no test imports the file directly. Browser tests also exercise modules through the game.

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

[Root](#group-1) · [mobile/android](#group-2) · [mobile/checks](#group-3) · [mobile](#group-4) · [mobile/ios](#group-5) · [mobile/ios/DarkDance.xcodeproj](#group-6) · [public](#group-7) · [src/audio](#group-8) · [src/client](#group-9) · [src/client/atlas](#group-10) · [src/client/codex](#group-11) · [src/client/styles](#group-12) · [src/core](#group-13) · [src/expeditions/abyss](#group-14) · [src/expeditions/avara](#group-15) · [src/expeditions/dhoram](#group-16) · [src/expeditions/eirn](#group-17) · [src/expeditions](#group-18) · [src/expeditions/lethra](#group-19) · [src/expeditions/mireth](#group-20) · [src/expeditions/norrveil](#group-21) · [src/expeditions/orsava](#group-22) · [src/expeditions/othrys](#group-23) · [src/expeditions/rifts](#group-24) · [src/expeditions/selka](#group-25) · [src/expeditions/vaults](#group-26) · [src](#group-27) · [src/net](#group-28) · [src/render/actors](#group-29) · [src/render](#group-30) · [src/render/motion](#group-31) · [src/render/spells](#group-32) · [src/render/world](#group-33) · [src/server](#group-34) · [src/world](#group-35) · [tests](#group-36) · [tools](#group-37)

<a id="group-1"></a>

## Root

Start the browser with index.html, serve it through server.js, then inspect build and launch configuration.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [Caddyfile.example](../../Caddyfile.example) | 3 | 0 / 0 | — | — |
| [Dockerfile](../../Dockerfile) | 13 | 0 / 0 | — | — |
| [Host Co-op.command](../../Host%20Co-op.command) | 5 | 0 / 0 | — | — |
| [Host Friends Online.command](../../Host%20Friends%20Online.command) | 17 | 0 / 0 | — | — |
| [Play Dark Dance.command](../../Play%20Dark%20Dance.command) | 5 | 0 / 0 | — | — |
| [compose.yaml](../../compose.yaml) | 19 | 0 / 0 | — | — |
| [index.html](../../index.html) | 124 | 0 / 0 | — | — |
| [package.json](../../package.json) | 46 | 0 / 0 | — | — |
| [server.js](../../server.js) | 157 | 3 / 0 | — | — |
| [vite.config.js](../../vite.config.js) | 62 | 0 / 0 | `default` | — |

<a id="group-2"></a>

## mobile/android

Android WebView, device options, metadata, packaging and verification.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [AndroidManifest.xml](../../mobile/android/AndroidManifest.xml) | 20 | 0 / 0 | — | — |
| [DeviceSettings.java](../../mobile/android/DeviceSettings.java) | 143 | 0 / 0 | — | — |
| [GameActivity.java](../../mobile/android/GameActivity.java) | 390 | 0 / 0 | — | — |
| [build.sh](../../mobile/android/build.sh) | 93 | 0 / 0 | — | — |
| [theme.xml](../../mobile/android/theme.xml) | 12 | 0 / 0 | — | — |
| [verify.py](../../mobile/android/verify.py) | 63 | 0 / 0 | — | — |

<a id="group-3"></a>

## mobile/checks

Check that all clients target one world.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [cross-platform.mjs](../../mobile/checks/cross-platform.mjs) | 125 | 0 / 0 | — | — |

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
| [DarkDance.swift](../../mobile/ios/DarkDance.swift) | 331 | 0 / 0 | — | — |
| [DeviceSettings.swift](../../mobile/ios/DeviceSettings.swift) | 87 | 0 / 0 | — | — |
| [Info.plist](../../mobile/ios/Info.plist) | 34 | 0 / 0 | — | — |
| [PrivacyInfo.xcprivacy](../../mobile/ios/PrivacyInfo.xcprivacy) | 15 | 0 / 0 | — | — |
| [build.sh](../../mobile/ios/build.sh) | 72 | 0 / 0 | — | — |

<a id="group-6"></a>

## mobile/ios/DarkDance.xcodeproj

Platform project configuration and build metadata.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [project.pbxproj](../../mobile/ios/DarkDance.xcodeproj/project.pbxproj) | 126 | 0 / 0 | — | — |

<a id="group-7"></a>

## public

Service worker fallback for failed navigations. It does not cache account traffic.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [vale-worker.js](../../public/vale-worker.js) | 73 | 0 / 0 | — | — |

<a id="group-8"></a>

## src/audio

Turn game events into audible feedback.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [rift-sound.js](../../src/audio/rift-sound.js) | 170 | 1 / 1 | `createRiftSound` | [rift-sound.test.js](../../tests/rift-sound.test.js) |
| [sound.js](../../src/audio/sound.js) | 417 | 1 / 1 | `audio` | — |

<a id="group-9"></a>

## src/client

Inputs, dialogs, maps, marketplace displays and navigation. These modules ask the simulation to act.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [arena-ui.js](../../src/client/arena-ui.js) | 87 | 3 / 1 | `duelObjective`, `duelKey`, `duelPanel` | — |
| [chart.js](../../src/client/chart.js) | 1433 | 21 / 1 | `prepareChart`, `drawMap` | [streaming.test.js](../../tests/streaming.test.js) |
| [chronicle.css](../../src/client/chronicle.css) | 514 | 0 / 1 | — | — |
| [chronicle.js](../../src/client/chronicle.js) | 169 | 8 / 1 | `dial`, `huntJournal`, `updateJournal`, `scrollCase`, `passage`, `workshop` | [expedition-stream.test.js](../../tests/expedition-stream.test.js) |
| [community.css](../../src/client/community.css) | 652 | 0 / 1 | — | — |
| [community.js](../../src/client/community.js) | 402 | 6 / 1 | `gateway`, `mountGateway`, `community` | — |
| [controls.js](../../src/client/controls.js) | 436 | 4 / 2 | `bindings`, `wheelZoom`, `controls` | [controls-input.test.js](../../tests/controls-input.test.js) +1 |
| [credits.js](../../src/client/credits.js) | 22 | 3 / 1 | `showCredits` | — |
| [districts.css](../../src/client/districts.css) | 233 | 0 / 1 | — | — |
| [districts.js](../../src/client/districts.js) | 126 | 8 / 1 | `journalTabs`, `mapTabs`, `nearTown`, `cityPanel`, `floorPanel`, `destination`, `streetPanel` | — |
| [echoes.css](../../src/client/echoes.css) | 270 | 0 / 1 | — | — |
| [echoes.js](../../src/client/echoes.js) | 177 | 6 / 1 | `riverGoal`, `elderJournal`, `elderTalk`, `riverside`, `rankSummary`, `ascentPanel` | — |
| [exchange.css](../../src/client/exchange.css) | 230 | 0 / 1 | — | — |
| [exchange.js](../../src/client/exchange.js) | 321 | 5 / 1 | `createExchange` | — |
| [expansion.css](../../src/client/expansion.css) | 363 | 0 / 1 | — | — |
| [expansion.js](../../src/client/expansion.js) | 293 | 19 / 9 | `esc`, `itemTile`, `trader`, `interaction`, `objective`, `equipment`, `market`, `book`, `dominion`, `atlas` | [abyss.test.js](../../tests/abyss.test.js) +1 |
| [first-steps.js](../../src/client/first-steps.js) | 84 | 0 / 1 | `firstSteps` | [ring-steps.js](../../tests/ring-steps.js) |
| [frame-report.js](../../src/client/frame-report.js) | 37 | 0 / 1 | `frameReport` | [frame-steps.js](../../tests/frame-steps.js) +1 |
| [gamepad.css](../../src/client/gamepad.css) | 55 | 0 / 1 | — | — |
| [gamepad.js](../../src/client/gamepad.js) | 193 | 0 / 1 | `spells`, `shortcuts`, `stick`, `padReader`, `gamepad` | [gamepad.test.js](../../tests/gamepad.test.js) |
| [grimoire.css](../../src/client/grimoire.css) | 280 | 0 / 1 | — | — |
| [grimoire.js](../../src/client/grimoire.js) | 69 | 4 / 1 | `schoolLink`, `academy`, `ultimateButton` | — |
| [mage-choice.css](../../src/client/mage-choice.css) | 258 | 6 / 1 | — | — |
| [mage-choice.js](../../src/client/mage-choice.js) | 147 | 2 / 3 | `mageChoice`, `mountChoice`, `mirrorLink`, `mirrorPanel`, `mountMirror` | — |
| [market-ui.js](../../src/client/market-ui.js) | 408 | 4 / 1 | `createMarket` | — |
| [market.css](../../src/client/market.css) | 382 | 0 / 1 | — | — |
| [mobile-runtime.js](../../src/client/mobile-runtime.js) | 133 | 0 / 2 | `qualities`, `mobileDevice`, `nativeBridge`, `adaptiveGraphics`, `renderScale` | [frame-steps.js](../../tests/frame-steps.js) +3 |
| [quest-ui.css](../../src/client/quest-ui.css) | 191 | 0 / 1 | — | — |
| [quest-ui.js](../../src/client/quest-ui.js) | 51 | 2 / 1 | `questJournal` | — |
| [roster.css](../../src/client/roster.css) | 65 | 0 / 1 | — | — |
| [roster.js](../../src/client/roster.js) | 92 | 4 / 1 | `mountRoster` | — |
| [safety-ui.js](../../src/client/safety-ui.js) | 150 | 3 / 2 | `conduct`, `privacyPanel`, `deletePanel`, `reportPanel`, `mountSafety`, `deletionPending` | — |
| [story-ui.css](../../src/client/story-ui.css) | 342 | 0 / 1 | — | — |
| [story-ui.js](../../src/client/story-ui.js) | 109 | 6 / 1 | `storyJournal`, `dialogue` | — |
| [war-ui.js](../../src/client/war-ui.js) | 116 | 3 / 1 | `warPanel`, `updateWar` | — |

<a id="group-10"></a>

## src/client/atlas

Discovery, journey previews and rehearsals. Compare with real gates in expeditions.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [crossings.js](../../src/client/atlas/crossings.js) | 90 | 0 / 3 | `continents` | [new-horizons.test.js](../../tests/new-horizons.test.js) |
| [far-shores.js](../../src/client/atlas/far-shores.js) | 181 | 2 / 1 | `shores`, `shoreStop` | [dhoram-steps.js](../../tests/dhoram-steps.js) +10 |
| [horizon-charts.js](../../src/client/atlas/horizon-charts.js) | 267 | 1 / 1 | `paintSurvey`, `surveyPage` | [heavens-steps.js](../../tests/heavens-steps.js) |
| [horizon.css](../../src/client/atlas/horizon.css) | 327 | 0 / 1 | — | — |
| [horizon.js](../../src/client/atlas/horizon.js) | 110 | 4 / 1 | `continents`, `crossing`, `expedition`, `horizonPanel`, `mountHorizon` | [atlas-browser.mjs](../../tests/atlas-browser.mjs) +3 |
| [new-horizons.js](../../src/client/atlas/new-horizons.js) | 257 | 1 / 2 | `horizons` | [avara-cast.test.js](../../tests/avara-cast.test.js) +11 |
| [rehearsal.js](../../src/client/atlas/rehearsal.js) | 66 | 0 / 1 | `rehearsal` | [avara-cast.test.js](../../tests/avara-cast.test.js) +8 |
| [sea-chart.js](../../src/client/atlas/sea-chart.js) | 543 | 0 / 1 | `charts`, `paintSeas` | — |
| [shores-ui.js](../../src/client/atlas/shores-ui.js) | 293 | 6 / 1 | `shorePage`, `bossPose`, `mountShores`, `shorePanel` | [avara-cast.test.js](../../tests/avara-cast.test.js) +8 |

<a id="group-11"></a>

## src/client/codex

Inspection of existing models, appearances and moves.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [field-codex.css](../../src/client/codex/field-codex.css) | 267 | 0 / 1 | — | — |
| [field-codex.js](../../src/client/codex/field-codex.js) | 226 | 4 / 1 | `entries`, `attackStudy`, `mageStudy`, `profile`, `codex`, `mountCodex` | [choreography.test.js](../../tests/choreography.test.js) +4 |
| [study-controls.js](../../src/client/codex/study-controls.js) | 19 | 0 / 2 | `turnModel` | — |

<a id="group-12"></a>

## src/client/styles

Shared screen layout, typography, HUD and touch styling.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [arena.css](../../src/client/styles/arena.css) | 42 | 0 / 1 | — | — |
| [base.css](../../src/client/styles/base.css) | 440 | 0 / 1 | — | — |
| [frontiers.css](../../src/client/styles/frontiers.css) | 283 | 0 / 1 | — | — |
| [hud.css](../../src/client/styles/hud.css) | 889 | 0 / 1 | — | — |
| [panels.css](../../src/client/styles/panels.css) | 324 | 0 / 1 | — | — |
| [safety.css](../../src/client/styles/safety.css) | 126 | 0 / 1 | — | — |
| [shores.css](../../src/client/styles/shores.css) | 457 | 0 / 1 | — | — |

<a id="group-13"></a>

## src/core

Authoritative gameplay and pure helpers shared by solo play and rooms.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [almanac.js](../../src/core/almanac.js) | 133 | 0 / 11 | `solarHour`, `worldDay`, `clock`, `ranks`, `rankEnemy`, `hunts`, `huntLanding`, `restoreHunts`, `untilHunt`, `schedule`, `advanceHunts` | [almanac.test.js](../../tests/almanac.test.js) +3 |
| [arena.js](../../src/core/arena.js) | 228 | 4 / 6 | `copyArenaState`, `endedThisStep`, `dueling`, `duelOpponent`, `validDuelAction`, `persistArena`, `recoverArena`, `endDuel`, `tickDuel`, `duelAction` | [arena.test.js](../../tests/arena.test.js) +1 |
| [ascent.js](../../src/core/ascent.js) | 56 | 0 / 10 | `MAX_LEVEL`, `COMBAT_RATE`, `xpFor`, `xpUntil`, `talentCap`, `milestones`, `masteryAction`, `rankTitle`, `restoreMastery`, `applyMastery`, `masteryAvailable`, `combatXP` | [ascent.test.js](../../tests/ascent.test.js) +3 |
| [attunement.js](../../src/core/attunement.js) | 74 | 0 / 3 | `weaves`, `WEAVE_WINDOW`, `setAttunement`, `weave` | [attunement.test.js](../../tests/attunement.test.js) |
| [barter.js](../../src/core/barter.js) | 76 | 4 / 3 | `equipment`, `emptyOffer`, `isEmpty`, `tradeBlock`, `duplicate`, `readOffer`, `capacity` | [arena.test.js](../../tests/arena.test.js) +2 |
| [battle-grid.js](../../src/core/battle-grid.js) | 83 | 0 / 1 | `battleGrid`, `stationaryTargets`, `mageNeighborhood` | [combat-index.test.js](../../tests/combat-index.test.js) +1 |
| [breakables.js](../../src/core/breakables.js) | 119 | 4 / 3 | `breakables`, `REPAIR_SECONDS`, `restoreBreakables`, `repairBreakables`, `shatterBolt`, `shatterArea` | [market-life.test.js](../../tests/market-life.test.js) |
| [disciplines.js](../../src/core/disciplines.js) | 168 | 0 / 5 | `rites`, `riteOf`, `unlocks`, `fee`, `signatureCost`, `signatureTime`, `schooling`, `schoolStats`, `isRite`, `train` | [age.test.js](../../tests/age.test.js) |
| [leap.js](../../src/core/leap.js) | 58 | 0 / 4 | `peak`, `jumpDelay`, `liftAt`, `airborne`, `tickLeap`, `boltHeight`, `sweepContact` | [leap.test.js](../../tests/leap.test.js) +1 |
| [lineage.js](../../src/core/lineage.js) | 25 | 0 / 8 | `lineages`, `lineageOf`, `traits`, `mageLook`, `likeness`, `appearanceChange` | [dhoram-steps.js](../../tests/dhoram-steps.js) +5 |
| [mage-profile.js](../../src/core/mage-profile.js) | 149 | 0 / 1 | `skull`, `relief` | — |
| [market-rules.js](../../src/core/market-rules.js) | 56 | 4 / 2 | `MAX_PRICE`, `STALL_SIZE`, `LISTING_DAYS`, `isGear`, `itemInfo`, `validLot`, `stock`, `marketBlock`, `receiveBlock` | — |
| [pilgrimage.js](../../src/core/pilgrimage.js) | 207 | 1 / 6 | `springs`, `shrines`, `chapters`, `chapterIndex`, `boons`, `restorePilgrimage`, `elderAt`, `gateAt`, `validPilgrimage`, `nextStep`, `localQuest`, `riverInteraction`, `pilgrimage` | [pilgrimage.test.js](../../tests/pilgrimage.test.js) |
| [quests.js](../../src/core/quests.js) | 179 | 4 / 7 | `villagers`, `quests`, `restoreQuests`, `villagerAt`, `progress`, `questLabel`, `activeQuest`, `questAction`, `questKill`, `questVisit` | [cities.test.js](../../tests/cities.test.js) +2 |
| [relics.js](../../src/core/relics.js) | 39 | 0 / 2 | `relicWeapons`, `relicArmors`, `relicCast` | — |
| [rewards.js](../../src/core/rewards.js) | 151 | 1 / 10 | `SCROLL_CAP`, `scrolls`, `restoreRewards`, `improvement`, `rewardAction`, `rates`, `spireWarden`, `rollLoot` | [hunts-browser.mjs](../../tests/hunts-browser.mjs) +2 |
| [rites.js](../../src/core/rites.js) | 106 | 4 / 1 | `signature`, `pulseRite` | — |
| [siege.js](../../src/core/siege.js) | 317 | 4 / 14 | `validWarAction`, `clanLocked`, `isFighter`, `opponent`, `siegeTarget`, `resumeSiege`, `warAction`, `siegeDamage`, `tickWar`, `validWarSave` | [arena.test.js](../../tests/arena.test.js) +1 |
| [sim.js](../../src/core/sim.js) | 2142 | 32 / 18 | `MAX_LEVEL`, `xpFor`, `TALENTS`, `SPELLS`, `RUNES`, `spellFor`, `WEAPONS`, `ARMORS`, `STOCK`, `validAction`, `BESTIARY`, `createWorld`, `profileOf`, `join`, `leave`, `atWaystone`, `advanceTime`, `nextHunt`, `canRest`, `step`, `saveWorld`, `validDrop`, `resumeHero`, `loadWorld` | [abyss.test.js](../../tests/abyss.test.js) +86 |
| [spell-duration.js](../../src/core/spell-duration.js) | 3 | 0 / 2 | `castDuration` | [choreography.test.js](../../tests/choreography.test.js) |

<a id="group-14"></a>

## src/expeditions/abyss

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [abyss-art.js](../../src/expeditions/abyss/abyss-art.js) | 359 | 1 / 1 | `paving`, `buildAbyss` | [abyss.test.js](../../tests/abyss.test.js) |
| [abyss-film.js](../../src/expeditions/abyss/abyss-film.js) | 49 | 0 / 1 | `directBoss`, `titleCard` | [abyss.test.js](../../tests/abyss.test.js) |
| [abyss-plan.js](../../src/expeditions/abyss/abyss-plan.js) | 150 | 1 / 21 | `floors`, `floorAt`, `abyssHeight`, `registerAbyss` | [abyss.test.js](../../tests/abyss.test.js) +6 |
| [abyss-ui.js](../../src/expeditions/abyss/abyss-ui.js) | 96 | 2 / 3 | `stairChoices`, `floorRoutes`, `floorDestination`, `floorPlaces`, `drawAbyss` | — |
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
| [avara-plan.js](../../src/expeditions/avara/avara-plan.js) | 83 | 1 / 24 | `AVARA`, `GAOL`, `BASILICA`, `avaraCenters`, `avaraWidths`, `avaraZone`, `ferry`, `lines`, `avaraRegion`, `WIND_SECONDS`, `windAt`, `RIDE_SECONDS`, `rideProgress`, `airLift`, `GAOL_LANE`, `KEEL`, `alarmBounds` | [avara-browser.mjs](../../tests/avara-browser.mjs) +8 |
| [avara-rigging.js](../../src/expeditions/avara/avara-rigging.js) | 58 | 0 / 1 | `rigging` | — |
| [avara-road.js](../../src/expeditions/avara/avara-road.js) | 175 | 3 / 1 | `hull`, `causeway` | — |
| [avara-sails.js](../../src/expeditions/avara/avara-sails.js) | 183 | 3 / 5 | `oak`, `char`, `gilt`, `ash`, `cream`, `iron`, `teal`, `red`, `ember`, `turquoise`, `sail`, `ring`, `wheel`, `lantern`, `pennants`, `kite`, `riders` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-steppe.js](../../src/expeditions/avara/avara-steppe.js) | 367 | 5 / 1 | `mesa`, `steppeGeometry`, `steppe` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-terrain.js](../../src/expeditions/avara/avara-terrain.js) | 45 | 1 / 10 | `ramp`, `grade`, `gorge`, `settlement`, `track`, `prairie`, `gaolY`, `keelY`, `avaraHeight` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) |
| [avara-ui.js](../../src/expeditions/avara/avara-ui.js) | 245 | 5 / 2 | `windClock`, `windTask`, `windObjective`, `windPrompt`, `windSpeaker`, `windBook`, `windRoutes`, `windSignature`, `windUpdate` | — |
| [avara.css](../../src/expeditions/avara/avara.css) | 119 | 0 / 1 | — | — |
| [avara.js](../../src/expeditions/avara/avara.js) | 251 | 6 / 7 | `avaraCommand`, `avaraLord`, `avaraFight`, `inAvaraArena`, `avaraHazard`, `atHalion`, `nearLine`, `avaraRest`, `avaraRewards`, `wakeAvara`, `createAvara`, `avaraAction`, `kiteFerry`, `visitAvara`, `avaraDefeat`, `tickAvara`, `validAvara` | [avara-browser.mjs](../../tests/avara-browser.mjs) +4 |
| [reed-pier.js](../../src/expeditions/avara/reed-pier.js) | 74 | 3 / 1 | `reedPier` | — |

<a id="group-16"></a>

## src/expeditions/dhoram

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [dhoram-art.js](../../src/expeditions/dhoram/dhoram-art.js) | 48 | 8 / 1 | `dhoramArt` | — |
| [dhoram-bridges.js](../../src/expeditions/dhoram/dhoram-bridges.js) | 157 | 4 / 1 | `bridges` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-cities.js](../../src/expeditions/dhoram/dhoram-cities.js) | 299 | 6 / 1 | `cities` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-encounters.js](../../src/expeditions/dhoram/dhoram-encounters.js) | 88 | 2 / 3 | `dhoramFight`, `dhoramLord`, `inDhoramArena`, `helpedDhoram`, `pausedDhoram`, `canHitDhoram`, `hitDhoram`, `restoreDhoramRun`, `awakenDhoram`, `cueLabel`, `operate`, `finishDhoram`, `dhoramHazard`, `tickDhoramFight`, `validDhoramFight`, `dhoramCommand`, `dhoramVolley` | — |
| [dhoram-gorge.js](../../src/expeditions/dhoram/dhoram-gorge.js) | 217 | 7 / 1 | `shelfGeometry`, `flutes`, `gorge` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-halls.js](../../src/expeditions/dhoram/dhoram-halls.js) | 196 | 5 / 1 | `alarmBounds`, `hall` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-map.js](../../src/expeditions/dhoram/dhoram-map.js) | 108 | 4 / 1 | `drawDhoram`, `ironPlaces` | — |
| [dhoram-obstacles.js](../../src/expeditions/dhoram/dhoram-obstacles.js) | 102 | 2 / 7 | `deckHalfWidth`, `deckHalfLength`, `dhoramWidth`, `insideDhoram`, `dhoramLots`, `dhoramObstacles`, `portalArches`, `cauldrons`, `cityArches`, `lamps`, `lifts`, `pipeRow` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | 50 | 1 / 19 | `DHORAM`, `CHOIR`, `CRUCIBLE`, `dhoramCenters`, `dhoramWidths`, `dhoramZone`, `cage`, `bells`, `dhoramRegion`, `STORM_SECONDS`, `stormSpans`, `flashTimes`, `stormAt`, `exposed` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) +4 |
| [dhoram-slag.js](../../src/expeditions/dhoram/dhoram-slag.js) | 71 | 1 / 2 | `slag` | — |
| [dhoram-terrain.js](../../src/expeditions/dhoram/dhoram-terrain.js) | 19 | 1 / 6 | `rise`, `grade`, `ridge`, `dhoramHeight` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) |
| [dhoram-ui.js](../../src/expeditions/dhoram/dhoram-ui.js) | 209 | 3 / 2 | `ironTask`, `ironObjective`, `ironPrompt`, `ironSpeaker`, `ironBook`, `ironRoutes`, `ironSignature`, `ironUpdate` | — |
| [dhoram-works.js](../../src/expeditions/dhoram/dhoram-works.js) | 108 | 0 / 5 | `iron`, `copper`, `gold`, `limestone`, `basalt`, `fire`, `sky`, `slate`, `sides`, `bell`, `cog`, `cable`, `arch`, `freightCage` | — |
| [dhoram.css](../../src/expeditions/dhoram/dhoram.css) | 80 | 0 / 1 | — | — |
| [dhoram.js](../../src/expeditions/dhoram/dhoram.js) | 205 | 5 / 8 | `dhoramCommand`, `dhoramLord`, `dhoramFight`, `inDhoramArena`, `dhoramHazard`, `atVeyra`, `nearBell`, `dhoramRest`, `dhoramRewards`, `createDhoram`, `dhoramAction`, `wakeDhoram`, `freightCage`, `pitches`, `visitDhoram`, `dhoramDefeat`, `tickDhoram`, `validDhoram` | [dhoram-art.test.js](../../tests/dhoram-art.test.js) +3 |

<a id="group-17"></a>

## src/expeditions/eirn

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [eirn-art.js](../../src/expeditions/eirn/eirn-art.js) | 189 | 11 / 1 | `eirnCoast` | — |
| [eirn-cathedral.js](../../src/expeditions/eirn/eirn-cathedral.js) | 341 | 3 / 1 | `cathedral` | — |
| [eirn-map.js](../../src/expeditions/eirn/eirn-map.js) | 147 | 5 / 1 | `drawCoast`, `coastalPlaces` | — |
| [eirn-obstacles.js](../../src/expeditions/eirn/eirn-obstacles.js) | 47 | 1 / 5 | `cottages`, `beacon`, `hulks`, `coastObstacles` | — |
| [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js) | 62 | 0 / 17 | `EIRN`, `EIRN_RADIUS`, `onEirn`, `ports`, `TIDE_SECONDS`, `tideLevel`, `risingTide`, `laneAt`, `inNave`, `shoreWidth`, `shoreHeight`, `inShallows`, `coastName` | [brine-steps.js](../../tests/brine-steps.js) +4 |
| [eirn-sea.js](../../src/expeditions/eirn/eirn-sea.js) | 219 | 3 / 1 | `coastline` | [heavens-light.test.js](../../tests/heavens-light.test.js) |
| [eirn-ui.js](../../src/expeditions/eirn/eirn-ui.js) | 195 | 5 / 2 | `tideText`, `atStation`, `coastalPrompt`, `eirnTask`, `eirnObjective`, `crossingButton`, `logbook`, `coastRoutes`, `updateTide` | — |
| [eirn-vessels.js](../../src/expeditions/eirn/eirn-vessels.js) | 171 | 3 / 4 | `rope`, `fleet`, `riverCutter` | — |
| [eirn-villages.js](../../src/expeditions/eirn/eirn-villages.js) | 377 | 4 / 1 | `portVillage`, `outcrops` | — |
| [eirn.css](../../src/expeditions/eirn/eirn.css) | 207 | 0 / 1 | — | — |
| [eirn.js](../../src/expeditions/eirn/eirn.js) | 219 | 3 / 7 | `fen`, `atFen`, `nearPort`, `bride`, `title`, `bellName`, `VEIL`, `createCoast`, `boarding`, `portAction`, `coastAction`, `hitVessa`, `endVessa`, `tickCoast`, `validCoast` | [brine-steps.js](../../tests/brine-steps.js) +2 |

<a id="group-18"></a>

## src/expeditions

Region dispatch, shared journals, sentries, cues and persistent state.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [expedition-actions.js](../../src/expeditions/expedition-actions.js) | 93 | 9 / 3 | `expeditionCommand`, `crossing` | [avara.test.js](../../tests/avara.test.js) +6 |
| [expedition-art.js](../../src/expeditions/expedition-art.js) | 157 | 4 / 8 | `expeditionWaymarks`, `expeditionArt` | — |
| [expedition-book.js](../../src/expeditions/expedition-book.js) | 86 | 2 / 8 | `travelCard`, `travelBook`, `routeList` | — |
| [expedition-combat.js](../../src/expeditions/expedition-combat.js) | 197 | 17 / 2 | `followReflection`, `expeditionBoss` | — |
| [expedition-state.js](../../src/expeditions/expedition-state.js) | 154 | 19 / 1 | `advanceFlight`, `recordSpell`, `releaseLantern`, `createExpeditions`, `validExpeditions`, `restoreExpeditions`, `expeditionProgress`, `expeditionBonuses`, `emptyRuns`, `resumeExpeditions`, `expeditionRest`, `expeditionSpeed`, `tickExpeditions` | [selka-steps.js](../../tests/selka-steps.js) +1 |
| [expedition-ui.js](../../src/expeditions/expedition-ui.js) | 282 | 31 / 3 | `journeys`, `books`, `journeyAt`, `departureAt`, `voyageCards`, `voyageTarget`, `chartChanged` | [lethra-steps.js](../../tests/lethra-steps.js) +3 |
| [expedition-warning.js](../../src/expeditions/expedition-warning.js) | 52 | 0 / 4 | `warning` | — |
| [regions.js](../../src/expeditions/regions.js) | 62 | 10 / 10 | `expeditions`, `regionKeys`, `expeditionAt` | [milestone-steps.js](../../tests/milestone-steps.js) +2 |
| [sentries.js](../../src/expeditions/sentries.js) | 62 | 0 / 6 | `sentries` | — |
| [timed-ward.js](../../src/expeditions/timed-ward.js) | 214 | 0 / 12 | `emptyFight`, `timedWard` | — |
| [ward-journey.js](../../src/expeditions/ward-journey.js) | 38 | 1 / 6 | `tell`, `wardJourney`, `isWardGate` | — |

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
| [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js) | 57 | 1 / 21 | `LETHRA`, `PARALLAX`, `CROWN`, `lethraCenters`, `lethraWidths`, `lethraZone`, `skiff`, `dials`, `lethraRegion`, `ECLIPSE_SECONDS`, `eclipseAt` | [avara-browser.mjs](../../tests/avara-browser.mjs) +7 |
| [lethra-terrain.js](../../src/expeditions/lethra/lethra-terrain.js) | 33 | 1 / 7 | `ramp`, `grade`, `ridge`, `stairY`, `lethraHeight` | [lethra-art.test.js](../../tests/lethra-art.test.js) |
| [lethra-ui.js](../../src/expeditions/lethra/lethra-ui.js) | 263 | 5 / 2 | `lunarTask`, `lunarObjective`, `lunarPrompt`, `lunarSpeaker`, `lunarBook`, `lunarRoutes`, `lunarSignature`, `lunarUpdate` | [lethra-steps.js](../../tests/lethra-steps.js) +1 |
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
| [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | 77 | 1 / 21 | `MIRETH`, `GROVE`, `NURSERY`, `mirethCenters`, `mirethWidths`, `mirethZone`, `barge`, `roots`, `mirethRegion`, `FOG_SECONDS`, `fogAt`, `rooted`, `falsePool`, `beds`, `sheltered` | [mireth-browser.mjs](../../tests/mireth-browser.mjs) +8 |
| [mireth-terrain.js](../../src/expeditions/mireth/mireth-terrain.js) | 51 | 1 / 8 | `ramp`, `grade`, `spans`, `crown`, `causeway`, `orchardBed`, `mirethHeight` | [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) |
| [mireth-ui.js](../../src/expeditions/mireth/mireth-ui.js) | 238 | 5 / 2 | `orchardClock`, `orchardTask`, `orchardPrompt`, `orchardObjective`, `orchardSpeaker`, `orchardBook`, `orchardRoutes`, `orchardSignature`, `orchardUpdate` | [mireth-steps.js](../../tests/mireth-steps.js) |
| [mireth.css](../../src/expeditions/mireth/mireth.css) | 105 | 0 / 1 | — | — |
| [mireth.js](../../src/expeditions/mireth/mireth.js) | 271 | 5 / 7 | `mirethCommand`, `mirethLord`, `mirethFight`, `inMirethArena`, `mirethHazard`, `atTarnholt`, `nearRoot`, `mirethRest`, `mirethRewards`, `wakeMireth`, `createMireth`, `mirethAction`, `reedBarge`, `visitMireth`, `mirethDefeat`, `tickMireth`, `validMireth` | [mireth-network.test.js](../../tests/mireth-network.test.js) +3 |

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
| [norrveil-plan.js](../../src/expeditions/norrveil/norrveil-plan.js) | 28 | 0 / 18 | `NORTH`, `ABBEY`, `MERIDIAN`, `northCenters`, `northWidths`, `northZone`, `inNorth`, `beacons`, `northRegion` | [expedition-stream.test.js](../../tests/expedition-stream.test.js) +6 |
| [norrveil-sky.js](../../src/expeditions/norrveil/norrveil-sky.js) | 107 | 2 / 2 | `nightSky` | [heavens-light.test.js](../../tests/heavens-light.test.js) |
| [norrveil-ui.js](../../src/expeditions/norrveil/norrveil-ui.js) | 192 | 5 / 2 | `iceButton`, `northPrompt`, `northTask`, `northObjective`, `starSpeaker`, `starBook`, `starRoutes`, `northPanelKey` | — |
| [norrveil.css](../../src/expeditions/norrveil/norrveil.css) | 28 | 0 / 1 | — | — |
| [norrveil.js](../../src/expeditions/norrveil/norrveil.js) | 274 | 4 / 7 | `northLord`, `NORTH_DURATIONS`, `ridge`, `atRidge`, `nearBeacon`, `northRest`, `starSafe`, `GLYPHS`, `createNorrveil`, `icebreaker`, `northAction`, `releaseLantern`, `visitNorth`, `northDefeat`, `tickNorrveil`, `validNorrveil` | [expedition-stream.test.js](../../tests/expedition-stream.test.js) +5 |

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
| [orsava-plan.js](../../src/expeditions/orsava/orsava-plan.js) | 31 | 0 / 15 | `ORSAVA`, `KILN`, `COURT`, `sunCenters`, `sunWidths`, `orsavaZone`, `inOrsava`, `stops`, `sunRegion` | [milestone-steps.js](../../tests/milestone-steps.js) +4 |
| [orsava-temples.js](../../src/expeditions/orsava/orsava-temples.js) | 483 | 5 / 1 | `temples` | — |
| [orsava-ui.js](../../src/expeditions/orsava/orsava-ui.js) | 202 | 4 / 2 | `bargeButton`, `sunPrompt`, `sunTask`, `sunObjective`, `compassSpeaker`, `compassBook`, `compassRoutes`, `sunPanelKey` | — |
| [orsava.css](../../src/expeditions/orsava/orsava.css) | 58 | 0 / 1 | — | — |
| [orsava.js](../../src/expeditions/orsava/orsava.js) | 413 | 4 / 8 | `scar`, `atScar`, `nearStop`, `sunRest`, `sunSpeed`, `inArena`, `sunLord`, `guideSafe`, `mirrorsAligned`, `ECHO`, `TURN`, `OPEN`, `createOrsava`, `barge`, `stopAction`, `sunAction`, `recordSpell`, `restoreSun`, `canHitSun`, `sunHit`, `contributed`, `sunDefeat`, `tickOrsava`, `sunVolley`, `validOrsava` | [orsava-browser.mjs](../../tests/orsava-browser.mjs) +3 |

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
| [othrys-instruments.js](../../src/expeditions/othrys/othrys-instruments.js) | 61 | 1 / 1 | `scale`, `tracing` | — |
| [othrys-ironwork.js](../../src/expeditions/othrys/othrys-ironwork.js) | 72 | 0 / 3 | `brass`, `iron`, `bronze`, `limestone`, `slate`, `tiles`, `brick`, `scarlet`, `ice`, `gold`, `tau`, `gear`, `arch`, `lamp`, `inlay` | — |
| [othrys-map.js](../../src/expeditions/othrys/othrys-map.js) | 163 | 4 / 1 | `drawOthrys`, `ridgePlaces` | — |
| [othrys-obstacles.js](../../src/expeditions/othrys/othrys-obstacles.js) | 97 | 1 / 6 | `sides`, `markets`, `othrysWidth`, `insideOthrys`, `othrysLots`, `othrysObstacles`, `gates`, `galleries` | [othrys-terrain.test.js](../../tests/othrys-terrain.test.js) |
| [othrys-plan.js](../../src/expeditions/othrys/othrys-plan.js) | 117 | 2 / 21 | `OTHRYS`, `FORGE`, `AXIS`, `othrysCenters`, `othrysWidths`, `othrysZone`, `rail`, `chart`, `stations`, `othrysRegion`, `STARFALL_SECONDS`, `starfallAt`, `ribs`, `gap`, `sheltered`, `impactRadius`, `impactsAt`, `landingsAt` | [othrys-browser.mjs](../../tests/othrys-browser.mjs) +4 |
| [othrys-starfall.js](../../src/expeditions/othrys/othrys-starfall.js) | 219 | 3 / 1 | `starfall` | [othrys-terrain.test.js](../../tests/othrys-terrain.test.js) |
| [othrys-terrain.js](../../src/expeditions/othrys/othrys-terrain.js) | 39 | 1 / 6 | `ramp`, `district`, `ridge`, `track`, `chalk`, `othrysHeight` | — |
| [othrys-ui.js](../../src/expeditions/othrys/othrys-ui.js) | 229 | 4 / 2 | `ridgeClock`, `ridgeTask`, `ridgePrompt`, `ridgeObjective`, `ridgeSpeaker`, `ridgeBook`, `ridgeRoutes`, `ridgeSignature`, `ridgeUpdate` | [othrys-steps.js](../../tests/othrys-steps.js) |
| [othrys.css](../../src/expeditions/othrys/othrys.css) | 100 | 0 / 1 | — | — |
| [othrys.js](../../src/expeditions/othrys/othrys.js) | 285 | 5 / 9 | `othrysCommand`, `othrysLord`, `othrysFight`, `inOthrysArena`, `othrysHazard`, `atYewbridge`, `nearStation`, `othrysRest`, `othrysRewards`, `wakeOthrys`, `createOthrys`, `othrysAction`, `cliffRailway`, `weightOf`, `visitOthrys`, `othrysDefeat`, `tickOthrys`, `validOthrys` | [othrys-network.test.js](../../tests/othrys-network.test.js) +3 |

<a id="group-24"></a>

## src/expeditions/rifts

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [rift-art.js](../../src/expeditions/rifts/rift-art.js) | 667 | 5 / 1 | `riftArt`, `riftEffects` | — |
| [rift-sites.js](../../src/expeditions/rifts/rift-sites.js) | 7 | 0 / 4 | `riftSites` | [attunement.test.js](../../tests/attunement.test.js) |
| [rift-ui.js](../../src/expeditions/rifts/rift-ui.js) | 239 | 6 / 1 | `sigil`, `nearRift`, `activeRift`, `recommended`, `approach`, `riftPanel`, `updateRiftPanel`, `riftHud` | — |
| [rift.css](../../src/expeditions/rifts/rift.css) | 601 | 0 / 1 | — | — |
| [rifts.js](../../src/expeditions/rifts/rifts.js) | 311 | 2 / 10 | `RIFT_TOUCH`, `RIFT_RANGE`, `RIFT_COOLDOWN`, `ASCENSION_LEVEL`, `rifts`, `riftAt`, `mayAscend`, `riftLevel`, `inRift`, `riftProfile`, `startRift`, `riftPayout`, `skipRiftTime`, `tickRifts`, `validRifts`, `riftVolley` | [ascent-browser.mjs](../../tests/ascent-browser.mjs) +4 |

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
| [selka-plan.js](../../src/expeditions/selka/selka-plan.js) | 47 | 2 / 21 | `SELKA`, `MILL`, `ROOT`, `selkaCenters`, `selkaWidths`, `selkaZone`, `cutter`, `reeds`, `selkaRegion`, `SURGE_SECONDS`, `waterPhase`, `waterLevel`, `flooded` | [characters.test.js](../../tests/characters.test.js) +8 |
| [selka-roots.js](../../src/expeditions/selka/selka-roots.js) | 139 | 2 / 1 | `cedarRoots` | — |
| [selka-terrain.js](../../src/expeditions/selka/selka-terrain.js) | 34 | 0 / 6 | `SELKA`, `VALLEY_RADIUS`, `ramp`, `bankHeight`, `selkaHeight` | [selka-art.test.js](../../tests/selka-art.test.js) +1 |
| [selka-ui.js](../../src/expeditions/selka/selka-ui.js) | 167 | 3 / 2 | `riverTask`, `riverObjective`, `riverPrompt`, `riverSpeaker`, `riverBook`, `riverRoutes`, `riverSignature`, `riverUpdate` | — |
| [selka-valley.js](../../src/expeditions/selka/selka-valley.js) | 321 | 9 / 1 | `valley` | — |
| [selka-water.js](../../src/expeditions/selka/selka-water.js) | 270 | 3 / 2 | `floodMesh`, `waterMaterial`, `ripples`, `sprayCurtain`, `fallsAt` | [heavens-light.test.js](../../tests/heavens-light.test.js) +1 |
| [selka.css](../../src/expeditions/selka/selka.css) | 32 | 0 / 1 | — | — |
| [selka.js](../../src/expeditions/selka/selka.js) | 182 | 4 / 8 | `selkaCommand`, `selkaLord`, `selkaFight`, `inSelkaArena`, `selkaHazard`, `atGullwatch`, `nearReed`, `selkaRest`, `selkaRewards`, `createSelka`, `selkaAction`, `wakeSelka`, `riverCutter`, `visitSelka`, `selkaDefeat`, `tickSelka`, `validSelka` | [selka-network.test.js](../../tests/selka-network.test.js) +2 |

<a id="group-26"></a>

## src/expeditions/vaults

Follow the plan and encounter rules before the map, interface and scenery.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [vault-signs.js](../../src/expeditions/vaults/vault-signs.js) | 57 | 3 / 1 | `vaultSigns` | — |
| [vault-ui.js](../../src/expeditions/vaults/vault-ui.js) | 50 | 3 / 3 | `vaultJournal`, `vaultRoutes`, `vaultDestination` | [long-roads.test.js](../../tests/long-roads.test.js) |
| [vaults.js](../../src/expeditions/vaults/vaults.js) | 188 | 2 / 5 | `vaults`, `vaultAt`, `restoreVows`, `applyVows`, `vaultBoss`, `vaultTask`, `vaultInteraction`, `vaultAction`, `vaultDefeat`, `vaultVolley` | [long-roads.test.js](../../tests/long-roads.test.js) |

<a id="group-27"></a>

## src

main.js orchestrates the browser. rooms.js orchestrates a server room. Follow their imports one responsibility at a time.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [main.js](../../src/main.js) | 2072 | 80 / 0 | — | — |
| [rooms.js](../../src/rooms.js) | 653 | 17 / 1 | `attachRooms` | [arena-network.test.js](../../tests/arena-network.test.js) +20 |

<a id="group-28"></a>

## src/net

Input transport, packet representation and reconstruction of nearby state.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [control-channel.js](../../src/net/control-channel.js) | 21 | 0 / 1 | `controlChannel` | [behaviour.test.js](../../tests/behaviour.test.js) +3 |
| [hero-snapshot.js](../../src/net/hero-snapshot.js) | 117 | 0 / 1 | `personal` | [realm-stream.test.js](../../tests/realm-stream.test.js) |
| [online.js](../../src/net/online.js) | 43 | 0 / 3 | `invited`, `inviteKey`, `isLocal`, `hostKey`, `invitation`, `backupMage`, `restoreMage` | — |
| [packed.js](../../src/net/packed.js) | 159 | 0 / 3 | `visualEvent`, `decodeEffects`, `projectile`, `readProjectile`, `equipped`, `readEquipped` | [avara.test.js](../../tests/avara.test.js) +9 |
| [scene-delta.js](../../src/net/scene-delta.js) | 117 | 1 / 1 | `sceneDelta` | — |
| [stream.js](../../src/net/stream.js) | 88 | 1 / 2 | `streamFrame`, `readFrame`, `readState` | [age.test.js](../../tests/age.test.js) +16 |

<a id="group-29"></a>

## src/render/actors

Procedural modelling, rigging, face detail, equipment and creature materials.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [actors.js](../../src/render/actors/actors.js) | 3028 | 36 / 6 | `npcEyes`, `riggedMesh`, `stageResident`, `dungeonColor`, `createActor` | [actors-frame.test.js](../../tests/actors-frame.test.js) +35 |
| [armorer.js](../../src/render/actors/armorer.js) | 250 | 0 / 1 | `fittings` | — |
| [avara-regalia.js](../../src/render/actors/avara-regalia.js) | 207 | 0 / 1 | `fittings` | — |
| [beast-anatomy.js](../../src/render/actors/beast-anatomy.js) | 59 | 0 / 3 | `tuft`, `throat`, `hornCurve` | — |
| [bride.js](../../src/render/actors/bride.js) | 610 | 2 / 1 | `brideSuit`, `brideVeil`, `bridalMotion` | — |
| [casting-hand.js](../../src/render/actors/casting-hand.js) | 88 | 0 / 1 | `castingJoints`, `rigHand`, `castingHand`, `castPhrase` | — |
| [contact-shadow.js](../../src/render/actors/contact-shadow.js) | 98 | 0 / 1 | `bakeShelter` | [foundry-cast.test.js](../../tests/foundry-cast.test.js) |
| [cuirass.js](../../src/render/actors/cuirass.js) | 202 | 0 / 1 | `cuirass`, `celestialPlate`, `hauberk` | — |
| [dark-elf.js](../../src/render/actors/dark-elf.js) | 369 | 0 / 2 | `elvenFeatures`, `elvenHair` | — |
| [deep-court.js](../../src/render/actors/deep-court.js) | 381 | 0 / 1 | `courts`, `deepCourt` | — |
| [dermis.js](../../src/render/actors/dermis.js) | 45 | 0 / 1 | `dermis` | [sculpt.test.js](../../tests/sculpt.test.js) |
| [dwarven-groom.js](../../src/render/actors/dwarven-groom.js) | 270 | 0 / 2 | `dwarfHead`, `dwarfGroom` | — |
| [expedition-cast.js](../../src/render/actors/expedition-cast.js) | 55 | 0 / 1 | `expeditionCast` | [avara-cast.test.js](../../tests/avara-cast.test.js) +7 |
| [eyes.js](../../src/render/actors/eyes.js) | 297 | 0 / 1 | `paintEyes`, `paintBrow` | — |
| [features.js](../../src/render/actors/features.js) | 438 | 4 / 5 | `sculpt` | — |
| [field-harness.js](../../src/render/actors/field-harness.js) | 268 | 0 / 1 | `fieldArms`, `fieldCollar`, `weatherSuit` | — |
| [foundry-regalia.js](../../src/render/actors/foundry-regalia.js) | 242 | 0 / 2 | `cantorFittings`, `inaraFittings` | — |
| [guard.js](../../src/render/actors/guard.js) | 63 | 0 / 1 | `guard` | — |
| [hadrun.js](../../src/render/actors/hadrun.js) | 578 | 3 / 1 | `hadrun` | — |
| [heraldry.js](../../src/render/actors/heraldry.js) | 146 | 0 / 1 | `vestures`, `heraldry` | [wardrobe.test.js](../../tests/wardrobe.test.js) |
| [hunter.js](../../src/render/actors/hunter.js) | 228 | 0 / 1 | `bow`, `archerPose` | — |
| [mage-court.js](../../src/render/actors/mage-court.js) | 529 | 3 / 1 | `mageHead` | — |
| [mesh-buffer.js](../../src/render/actors/mesh-buffer.js) | 104 | 1 / 1 | `MeshBuffer` | — |
| [mireth-regalia.js](../../src/render/actors/mireth-regalia.js) | 197 | 0 / 1 | `orchardFittings` | — |
| [mirror-hound.js](../../src/render/actors/mirror-hound.js) | 353 | 2 / 1 | `mirrorHound` | — |
| [northern-regalia.js](../../src/render/actors/northern-regalia.js) | 795 | 2 / 1 | `starMantle`, `northernSuit`, `cantorMotion` | — |
| [othrys-regalia.js](../../src/render/actors/othrys-regalia.js) | 124 | 0 / 1 | `starFittings` | — |
| [pattern-cache.js](../../src/render/actors/pattern-cache.js) | 46 | 0 / 1 | `patternCache` | — |
| [people.js](../../src/render/actors/people.js) | 1667 | 2 / 2 | `people`, `npcEyes`, `craftsman` | — |
| [plating.js](../../src/render/actors/plating.js) | 929 | 0 / 1 | `sabaton`, `neckWrap`, `crownBand`, `fitCrown`, `tailored`, `villageStaff`, `forgeInlay`, `warMantle`, `marchingMage` | — |
| [portrait.js](../../src/render/actors/portrait.js) | 482 | 0 / 1 | `face`, `skull`, `specter`, `helmDetail` | — |
| [quadruped.js](../../src/render/actors/quadruped.js) | 113 | 2 / 2 | `quadruped` | — |
| [rift-regalia.js](../../src/render/actors/rift-regalia.js) | 193 | 0 / 1 | `riftMantles`, `riftRegalia` | — |
| [river-finish.js](../../src/render/actors/river-finish.js) | 73 | 2 / 2 | `riverLight`, `riverFinish`, `wetClothes`, `eyeFilm` | [mireth-cast.test.js](../../tests/mireth-cast.test.js) +1 |
| [shipwreck-gear.js](../../src/render/actors/shipwreck-gear.js) | 234 | 0 / 1 | `saltBlessing`, `shipwreckGear` | — |
| [solar-regalia.js](../../src/render/actors/solar-regalia.js) | 795 | 1 / 1 | `sunMantle`, `sunSuit`, `solarMotion` | — |
| [surface-detail.js](../../src/render/actors/surface-detail.js) | 480 | 3 / 1 | `finishShader` | — |
| [under-court.js](../../src/render/actors/under-court.js) | 585 | 4 / 1 | `underCourt`, `rigPendants`, `abyssSuit` | — |
| [visages.js](../../src/render/actors/visages.js) | 164 | 0 / 3 | `prepareVisages`, `uploadVisages`, `attachVisages`, `skinCoordinates`, `pigments` | [solar-regalia.test.js](../../tests/solar-regalia.test.js) |
| [warbands.js](../../src/render/actors/warbands.js) | 420 | 0 / 1 | `warband`, `drownedFace` | — |

<a id="group-30"></a>

## src/render

Follow view.js into the camera, lighting, scene construction and frame updates.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [camera.js](../../src/render/camera.js) | 166 | 0 / 6 | `relative`, `cameraRig`, `companionFade`, `residentFade`, `terrainAim` | [camera.test.js](../../tests/camera.test.js) +2 |
| [cinder-ring.js](../../src/render/cinder-ring.js) | 191 | 3 / 1 | `cinderRing` | — |
| [conversation.js](../../src/render/conversation.js) | 222 | 4 / 1 | `conversation` | — |
| [daylight.js](../../src/render/daylight.js) | 201 | 1 / 2 | `windowLight`, `nightDome` | — |
| [frame-budget.js](../../src/render/frame-budget.js) | 21 | 0 / 1 | `shadowClock`, `shadowSize`, `labelScale` | [frame-steps.js](../../tests/frame-steps.js) +2 |
| [inspection.js](../../src/render/inspection.js) | 18 | 0 / 1 | `inspectionGeometry` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [lens-clearance.js](../../src/render/lens-clearance.js) | 80 | 11 / 1 | `lensClearance` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) +4 |
| [lightshafts.js](../../src/render/lightshafts.js) | 121 | 1 / 1 | `lightshafts` | [heavens-light.test.js](../../tests/heavens-light.test.js) |
| [palette.js](../../src/render/palette.js) | 20 | 0 / 8 | `hueColors`, `spellColors`, `gearColors`, `castLight` | [shore-light.test.js](../../tests/shore-light.test.js) |
| [patina.js](../../src/render/patina.js) | 112 | 0 / 26 | `patina`, `weathering` | — |
| [presentation.js](../../src/render/presentation.js) | 43 | 0 / 1 | `present` | [frame-steps.js](../../tests/frame-steps.js) +1 |
| [probe.js](../../src/render/probe.js) | 34 | 0 / 2 | `reflectionProbe` | [heavens-light.test.js](../../tests/heavens-light.test.js) |
| [realm.js](../../src/render/realm.js) | 652 | 11 / 14 | `glowMap`, `halo`, `glyph`, `surface`, `warmGround`, `createRealm` | [streaming-profile.mjs](../../tests/streaming-profile.mjs) |
| [sky-clouds.js](../../src/render/sky-clouds.js) | 105 | 1 / 5 | `cloudGLSL`, `windOffsets`, `cloudAlong` | — |
| [sky-cycle.js](../../src/render/sky-cycle.js) | 25 | 2 / 3 | `skyCycle` | [heavens-light.test.js](../../tests/heavens-light.test.js) +1 |
| [sky-shader.js](../../src/render/sky-shader.js) | 130 | 1 / 1 | `skyFragment` | — |
| [slices.js](../../src/render/slices.js) | 31 | 0 / 7 | `finishNow`, `runSlices` | [ring-steps.js](../../tests/ring-steps.js) +1 |
| [terrain-cache.js](../../src/render/terrain-cache.js) | 103 | 0 / 1 | `terrainCache` | [camera.test.js](../../tests/camera.test.js) +2 |
| [view.js](../../src/render/view.js) | 1546 | 59 / 1 | `assets`, `createView` | — |
| [vista.js](../../src/render/vista.js) | 102 | 6 / 1 | `panorama` | — |
| [weather.js](../../src/render/weather.js) | 337 | 18 / 1 | `orientKey`, `atmosphere` | [heavens-light.test.js](../../tests/heavens-light.test.js) |

<a id="group-31"></a>

## src/render/motion

Time, gait and combat state in. Joint or surface adjustments out.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [abyss-motion.js](../../src/render/motion/abyss-motion.js) | 62 | 0 / 1 | `abyssMotion` | — |
| [avara-motion.js](../../src/render/motion/avara-motion.js) | 122 | 1 / 1 | `avaraMotion`, `pendantMotion` | — |
| [choreography.js](../../src/render/motion/choreography.js) | 264 | 0 / 4 | `aimPolearm`, `aimHand`, `castingMotion`, `braceBow` | — |
| [expression.js](../../src/render/motion/expression.js) | 116 | 0 / 1 | `expression` | [heavens-cast.test.js](../../tests/heavens-cast.test.js) |
| [film.js](../../src/render/motion/film.js) | 179 | 1 / 1 | `film` | — |
| [foundry-motion.js](../../src/render/motion/foundry-motion.js) | 74 | 0 / 1 | `foundryMotion` | — |
| [lunar-motion.js](../../src/render/motion/lunar-motion.js) | 84 | 0 / 1 | `lunarMotion` | [lethra-cast.test.js](../../tests/lethra-cast.test.js) |
| [mireth-motion.js](../../src/render/motion/mireth-motion.js) | 171 | 1 / 1 | `mirethMotion` | — |
| [motion.js](../../src/render/motion/motion.js) | 575 | 2 / 2 | `drapery`, `footfall`, `reaction`, `attackTrack`, `locomotion`, `expression`, `followThrough`, `weightShift`, `pinions`, `footPlant`, `schoolPose`, `combatMotion`, `combatFootwork`, `shoulderGirdle` | [actors-frame.test.js](../../tests/actors-frame.test.js) +9 |
| [othrys-motion.js](../../src/render/motion/othrys-motion.js) | 150 | 1 / 1 | `othrysMotion` | — |
| [paw-stance.js](../../src/render/motion/paw-stance.js) | 80 | 0 / 1 | `pawStance` | — |
| [pose-transition.js](../../src/render/motion/pose-transition.js) | 99 | 0 / 2 | `poseTransition`, `turnTowards` | [strike-motion.test.js](../../tests/strike-motion.test.js) |
| [river-motion.js](../../src/render/motion/river-motion.js) | 45 | 0 / 4 | `bootClearance`, `riverPose`, `submersion`, `drawCurrent` | [river-motion.test.js](../../tests/river-motion.test.js) +1 |

<a id="group-32"></a>

## src/render/spells

Projectile, spell and impact visuals. Damage belongs to the rules.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [ritual-fx.js](../../src/render/spells/ritual-fx.js) | 116 | 1 / 1 | `ritualFX` | — |
| [sorcery.js](../../src/render/spells/sorcery.js) | 243 | 1 / 1 | `lightning`, `stream`, `shockwave` | [landscape-animation.test.js](../../tests/landscape-animation.test.js) |
| [spell-effects.js](../../src/render/spells/spell-effects.js) | 329 | 3 / 1 | `styleMissile`, `spellEffects` | — |
| [weapon-trail.js](../../src/render/spells/weapon-trail.js) | 73 | 0 / 1 | `weaponTrail` | [actors-frame.test.js](../../tests/actors-frame.test.js) |

<a id="group-33"></a>

## src/render/world

Meshes and effects for places. Compare with the walkable footprints in world.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [architecture.js](../../src/render/world/architecture.js) | 1112 | 15 / 1 | `createArchitecture` | [palaces.test.js](../../tests/palaces.test.js) +2 |
| [breakable-art.js](../../src/render/world/breakable-art.js) | 247 | 2 / 1 | `breakableArt` | [market-life.test.js](../../tests/market-life.test.js) |
| [cascade.js](../../src/render/world/cascade.js) | 632 | 4 / 1 | `surfaceCurrent`, `cataracts` | [cascade.test.js](../../tests/cascade.test.js) +1 |
| [city.js](../../src/render/world/city.js) | 674 | 9 / 5 | `frontage`, `doorSeal`, `lancet`, `cityZones`, `walks`, `streetLife` | [cities.test.js](../../tests/cities.test.js) +1 |
| [escarpment.js](../../src/render/world/escarpment.js) | 137 | 2 / 1 | `mountainBelt`, `escarpment` | [escarpment.test.js](../../tests/escarpment.test.js) |
| [fauna.js](../../src/render/world/fauna.js) | 542 | 3 / 1 | `deerRuns`, `rookPass`, `fauna` | [fauna.test.js](../../tests/fauna.test.js) +1 |
| [fire.js](../../src/render/world/fire.js) | 70 | 0 / 4 | `turbulence`, `flameAt`, `fireTime` | — |
| [granite.js](../../src/render/world/granite.js) | 67 | 1 / 1 | `granite` | — |
| [grotto.js](../../src/render/world/grotto.js) | 933 | 5 / 1 | `createGrotto` | — |
| [interiors.js](../../src/render/world/interiors.js) | 775 | 7 / 1 | `furnish`, `furnishSteps` | [houses.test.js](../../tests/houses.test.js) +1 |
| [masonry.js](../../src/render/world/masonry.js) | 402 | 3 / 3 | `stageMasonry`, `masonryKit` | [avara-terrain.test.js](../../tests/avara-terrain.test.js) +9 |
| [palace.js](../../src/render/world/palace.js) | 446 | 2 / 2 | `cathedralTheme`, `palace` | — |
| [skyline.js](../../src/render/world/skyline.js) | 147 | 0 / 4 | `lanternTower`, `upperKeep`, `flyingButtresses` | — |
| [squall.js](../../src/render/world/squall.js) | 133 | 1 / 2 | `precipitation`, `forkedLightning` | — |
| [village.js](../../src/render/world/village.js) | 228 | 2 / 6 | `lantern`, `barrel`, `buildVillage` | — |
| [wagon.js](../../src/render/world/wagon.js) | 758 | 1 / 1 | `createWagon` | [wardrobe.test.js](../../tests/wardrobe.test.js) |
| [water-sky.js](../../src/render/world/water-sky.js) | 47 | 1 / 5 | `reflectSky` | — |
| [waystones.js](../../src/render/world/waystones.js) | 101 | 4 / 1 | `waystones` | — |
| [wilds.js](../../src/render/world/wilds.js) | 970 | 5 / 4 | `plants`, `createWilds` | [streaming-profile.mjs](../../tests/streaming-profile.mjs) +1 |

<a id="group-34"></a>

## src/server

Admission, durable storage, privacy, social features, commerce and output scheduling.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [account-deletion.js](../../src/server/account-deletion.js) | 95 | 7 / 1 | `deleteAccount` | [characters.test.js](../../tests/characters.test.js) +1 |
| [characters.js](../../src/server/characters.js) | 136 | 4 / 4 | `CHARACTER_LIMIT`, `namePattern`, `activeSlot`, `characterAt`, `loginName`, `validCharacters`, `characterList`, `chooseCharacter` | [characters.test.js](../../tests/characters.test.js) +1 |
| [citizens.js](../../src/server/citizens.js) | 335 | 4 / 7 | `PUBLIC_CODE`, `REALM_SIZE`, `MAX_ACCOUNTS`, `validProfile`, `indexCitizens`, `admitCitizens`, `sendPeer`, `sendFriends`, `presence`, `hiddenFrom`, `acceptsInvite`, `privacy`, `friendship`, `chat` | [account-scale.mjs](../../tests/account-scale.mjs) +6 |
| [market.js](../../src/server/market.js) | 225 | 4 / 3 | `validMarket`, `refreshMarket`, `market` | [market.test.js](../../tests/market.test.js) |
| [moderate.js](../../src/server/moderate.js) | 42 | 4 / 0 | — | — |
| [moderation.js](../../src/server/moderation.js) | 137 | 0 / 5 | `acceptableContent`, `validSafety`, `validReports`, `pruneSafety`, `reportPlayer`, `moderate` | [moderation.test.js](../../tests/moderation.test.js) |
| [party-store.js](../../src/server/party-store.js) | 313 | 10 / 2 | `partyStore`, `enterParty`, `depart`, `changeClan` | [account-scale.mjs](../../tests/account-scale.mjs) +24 |
| [realm-clock.js](../../src/server/realm-clock.js) | 28 | 0 / 1 | `STEP_MS`, `realmClock`, `deliveryDue` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [realm-input.js](../../src/server/realm-input.js) | 34 | 1 / 1 | `acceptInput`, `inputForStep` | [leap.test.js](../../tests/leap.test.js) +1 |
| [realm-stream.js](../../src/server/realm-stream.js) | 374 | 7 / 1 | `privateEvent`, `visibleEffect`, `publicMage`, `worldNews`, `publicEnemy`, `publicBolt`, `realmBroadcast` | [avara.test.js](../../tests/avara.test.js) +15 |
| [region-stream.js](../../src/server/region-stream.js) | 59 | 2 / 2 | `regionState`, `publicScope`, `regionFrames` | — |
| [review-inbox.js](../../src/server/review-inbox.js) | 29 | 1 / 2 | `reviewInbox` | — |
| [static-site.js](../../src/server/static-site.js) | 110 | 0 / 1 | `cacheableAsset`, `staticSite` | [cache-browser.mjs](../../tests/cache-browser.mjs) +4 |
| [trade.js](../../src/server/trade.js) | 185 | 2 / 4 | `checkTrades`, `trade`, `trading`, `tradePartner` | [market.test.js](../../tests/market.test.js) +1 |
| [tunnel.js](../../src/server/tunnel.js) | 52 | 0 / 1 | `openTunnel` | — |

<a id="group-35"></a>

## src/world

Where things are, where you may walk, and how to get there.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [arena.js](../../src/world/arena.js) | 12 | 0 / 11 | `ring`, `arenaZone`, `inArena` | [arena-network.test.js](../../tests/arena-network.test.js) +3 |
| [cave-floor.js](../../src/world/cave-floor.js) | 57 | 1 / 3 | `caveWidth`, `insideCave`, `caveRocks`, `registerCaveRocks` | — |
| [caverns.js](../../src/world/caverns.js) | 45 | 1 / 12 | `FALLS`, `CAVES`, `elders`, `caveAt`, `fallAt`, `caveMask`, `registerCliffs` | [cascade.test.js](../../tests/cascade.test.js) +3 |
| [climate.js](../../src/world/climate.js) | 94 | 10 / 4 | `skyNames`, `bloodMoon`, `climate` | [age.test.js](../../tests/age.test.js) +4 |
| [fallbanks.js](../../src/world/fallbanks.js) | 56 | 1 / 4 | `basins`, `riverbed`, `unobstructed`, `caveTrail` | [cascade.test.js](../../tests/cascade.test.js) |
| [frontier.js](../../src/world/frontier.js) | 246 | 0 / 10 | `reaches`, `farRoads`, `frontierPosts`, `ease`, `biome`, `reachName`, `relief` | [long-roads.test.js](../../tests/long-roads.test.js) |
| [geography.js](../../src/world/geography.js) | 38 | 0 / 6 | `roomShift`, `LIMIT`, `moveOldPosition`, `migrateHero`, `upgradeMap` | [escarpment.test.js](../../tests/escarpment.test.js) +1 |
| [grove.js](../../src/world/grove.js) | 173 | 5 / 28 | `sectorSize`, `stream`, `grove`, `blockers` | [highlands.test.js](../../tests/highlands.test.js) +1 |
| [houses.js](../../src/world/houses.js) | 101 | 2 / 16 | `BUILDINGS`, `insideHouse`, `registerHouses` | [camera.test.js](../../tests/camera.test.js) +9 |
| [land.js](../../src/world/land.js) | 251 | 29 / 21 | `SITES`, `roads`, `trail`, `clear`, `river`, `height`, `terrainHeight`, `naturalHeight`, `actorRadius`, `obstacle`, `walkable`, `clearShot` | [abyss.test.js](../../tests/abyss.test.js) +32 |
| [market-life.js](../../src/world/market-life.js) | 285 | 1 / 1 | `workers`, `workerPosition` | [market-life.test.js](../../tests/market-life.test.js) |
| [palace-plan.js](../../src/world/palace-plan.js) | 115 | 0 / 9 | `palaceFloors`, `cathedralFloors`, `palacePillars`, `palaceHeight`, `insideFloor`, `boundary`, `palaceEdges`, `cathedralEdges`, `registerPalace` | [camera.test.js](../../tests/camera.test.js) +1 |
| [paths.js](../../src/world/paths.js) | 236 | 14 / 3 | `pathTo`, `followGuide`, `walkGuide` | [abyss.test.js](../../tests/abyss.test.js) +21 |
| [places.js](../../src/world/places.js) | 95 | 7 / 43 | `LIMIT`, `VILLAGES`, `CASTLES`, `DUNGEONS`, `INTERIORS`, `ROOMS`, `buildingAt`, `doorAt`, `WILDS`, `regionAt`, `WAYPOINTS`, `interiorAt`, `entrance`, `throne`, `bossPoint`, `wingPoint`, `atExit` | [abyss.test.js](../../tests/abyss.test.js) +39 |
| [plan.js](../../src/world/plan.js) | 387 | 2 / 9 | `marketHouses`, `wards`, `houses`, `cityRoads`, `cityClearance`, `districtAt`, `stalls`, `villageLamps`, `gatePiers`, `gateFires`, `depthFloors`, `depthEdges`, `blueprint`, `courtStandards`, `registerBuildings` | [cities.test.js](../../tests/cities.test.js) |
| [ranges.js](../../src/world/ranges.js) | 107 | 2 / 3 | `tracks`, `uplift`, `plinths` | [highlands.test.js](../../tests/highlands.test.js) |
| [stories.js](../../src/world/stories.js) | 350 | 3 / 8 | `speakers`, `storyProps`, `stories`, `restoreStories`, `storyMask`, `storyProgress`, `speakerAt`, `speakerLabel`, `deliveriesFor`, `storyTargets`, `storyInteraction`, `activeStory`, `validStoryAction`, `storyAction`, `storyKill`, `storyVisit` | [city-party.mjs](../../tests/city-party.mjs) +4 |
| [streets.js](../../src/world/streets.js) | 176 | 3 / 5 | `walks`, `streetPosition`, `streetPeople`, `passerby` | [age.test.js](../../tests/age.test.js) +4 |
| [terrain.js](../../src/world/terrain.js) | 341 | 25 / 2 | `SITES`, `roads`, `clamp`, `trail`, `clear`, `river`, `height`, `terrainHeight`, `naturalHeight` | — |
| [vigil.js](../../src/world/vigil.js) | 135 | 3 / 6 | `roadsides`, `troves`, `hiddenDoors`, `hiddenAt`, `atTrove`, `trouble`, `threatened`, `roadTarget`, `caravan`, `cartNear`, `vigil`, `finishVigil` | [age.test.js](../../tests/age.test.js) +1 |

<a id="group-36"></a>

## tests

Node checks, executable specification steps, socket clients, load tools and browser journeys.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [abyss.test.js](../../tests/abyss.test.js) | 216 | 9 / 0 | [abyss-plan.js](../../src/expeditions/abyss/abyss-plan.js), [abyss.js](../../src/expeditions/abyss/abyss.js), [abyss-art.js](../../src/expeditions/abyss/abyss-art.js) | — |
| [account-scale.mjs](../../tests/account-scale.mjs) | 61 | 2 / 0 | [citizens.js](../../src/server/citizens.js), [party-store.js](../../src/server/party-store.js) | — |
| [actors-frame.test.js](../../tests/actors-frame.test.js) | 100 | 3 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js), [weapon-trail.js](../../src/render/spells/weapon-trail.js) | — |
| [age-browser.mjs](../../tests/age-browser.mjs) | 139 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [age.test.js](../../tests/age.test.js) | 195 | 7 / 0 | [sim.js](../../src/core/sim.js), [climate.js](../../src/world/climate.js), [disciplines.js](../../src/core/disciplines.js) | — |
| [almanac.test.js](../../tests/almanac.test.js) | 313 | 3 / 0 | [almanac.js](../../src/core/almanac.js), [land.js](../../src/world/land.js), [sim.js](../../src/core/sim.js) | — |
| [ancients.test.js](../../tests/ancients.test.js) | 104 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [appearance.test.js](../../tests/appearance.test.js) | 43 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [sim.js](../../src/core/sim.js) | — |
| [arena-network.test.js](../../tests/arena-network.test.js) | 66 | 3 / 0 | [rooms.js](../../src/rooms.js), [arena.js](../../src/world/arena.js) | — |
| [arena.test.js](../../tests/arena.test.js) | 333 | 8 / 0 | [party-store.js](../../src/server/party-store.js), [sim.js](../../src/core/sim.js), [arena.js](../../src/core/arena.js) | — |
| [ascent-browser.mjs](../../tests/ascent-browser.mjs) | 107 | 2 / 0 | [sim.js](../../src/core/sim.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [ascent.test.js](../../tests/ascent.test.js) | 153 | 3 / 0 | [sim.js](../../src/core/sim.js), [ascent.js](../../src/core/ascent.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [atlas-browser.mjs](../../tests/atlas-browser.mjs) | 110 | 1 / 0 | [horizon.js](../../src/client/atlas/horizon.js) | — |
| [atlas-steps.js](../../tests/atlas-steps.js) | 35 | 3 / 0 | `atlasSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [atlas.test.js](../../tests/atlas.test.js) | 45 | 3 / 0 | [ascent.js](../../src/core/ascent.js), [places.js](../../src/world/places.js), [horizon.js](../../src/client/atlas/horizon.js) | — |
| [attunement.test.js](../../tests/attunement.test.js) | 88 | 6 / 0 | [sim.js](../../src/core/sim.js), [attunement.js](../../src/core/attunement.js), [rift-sites.js](../../src/expeditions/rifts/rift-sites.js) | — |
| [avara-browser.mjs](../../tests/avara-browser.mjs) | 138 | 5 / 0 | [sim.js](../../src/core/sim.js), [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js), [avara-plan.js](../../src/expeditions/avara/avara-plan.js) | — |
| [avara-cast.test.js](../../tests/avara-cast.test.js) | 162 | 5 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js), [rehearsal.js](../../src/client/atlas/rehearsal.js), [shores-ui.js](../../src/client/atlas/shores-ui.js) | — |
| [avara-network.test.js](../../tests/avara-network.test.js) | 206 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [avara-plan.js](../../src/expeditions/avara/avara-plan.js) | — |
| [avara-steps.js](../../tests/avara-steps.js) | 158 | 7 / 0 | `avaraSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [avara-terrain.test.js](../../tests/avara-terrain.test.js) | 196 | 11 / 0 | [land.js](../../src/world/land.js), [lens-clearance.js](../../src/render/lens-clearance.js), [masonry.js](../../src/render/world/masonry.js) | — |
| [avara.test.js](../../tests/avara.test.js) | 659 | 10 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [behaviour.test.js](../../tests/behaviour.test.js) | 228 | 25 / 0 | [actors.js](../../src/render/actors/actors.js), [inspection.js](../../src/render/inspection.js), [control-channel.js](../../src/net/control-channel.js) | — |
| [bestiary.test.js](../../tests/bestiary.test.js) | 122 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [bride.test.js](../../tests/bride.test.js) | 105 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [brine-steps.js](../../tests/brine-steps.js) | 97 | 5 / 0 | `brineSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [browser.mjs](../../tests/browser.mjs) | 305 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [cache-browser.mjs](../../tests/cache-browser.mjs) | 94 | 1 / 0 | [static-site.js](../../src/server/static-site.js) | — |
| [cache-worker.test.js](../../tests/cache-worker.test.js) | 108 | 0 / 0 | — | — |
| [cache.test.js](../../tests/cache.test.js) | 105 | 1 / 0 | [static-site.js](../../src/server/static-site.js) | — |
| [camera.test.js](../../tests/camera.test.js) | 178 | 7 / 0 | [camera.js](../../src/render/camera.js), [lens-clearance.js](../../src/render/lens-clearance.js), [masonry.js](../../src/render/world/masonry.js) | — |
| [cascade.test.js](../../tests/cascade.test.js) | 48 | 4 / 0 | [caverns.js](../../src/world/caverns.js), [fallbanks.js](../../src/world/fallbanks.js), [land.js](../../src/world/land.js) | — |
| [characters.test.js](../../tests/characters.test.js) | 218 | 7 / 0 | [sim.js](../../src/core/sim.js), [arena.js](../../src/core/arena.js), [account-deletion.js](../../src/server/account-deletion.js) | — |
| [choreography.test.js](../../tests/choreography.test.js) | 164 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [spell-duration.js](../../src/core/spell-duration.js), [sim.js](../../src/core/sim.js) | — |
| [cities.test.js](../../tests/cities.test.js) | 104 | 7 / 0 | [city.js](../../src/render/world/city.js), [land.js](../../src/world/land.js), [masonry.js](../../src/render/world/masonry.js) | — |
| [city-party.mjs](../../tests/city-party.mjs) | 96 | 5 / 0 | [rooms.js](../../src/rooms.js), [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js) | — |
| [codex-browser.mjs](../../tests/codex-browser.mjs) | 106 | 1 / 0 | [field-codex.js](../../src/client/codex/field-codex.js) | — |
| [codex.test.js](../../tests/codex.test.js) | 26 | 2 / 0 | [field-codex.js](../../src/client/codex/field-codex.js), [sim.js](../../src/core/sim.js) | — |
| [combat-index.test.js](../../tests/combat-index.test.js) | 171 | 4 / 0 | [battle-grid.js](../../src/core/battle-grid.js), [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js) | — |
| [combat-profile.mjs](../../tests/combat-profile.mjs) | 66 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [commons-browser.mjs](../../tests/commons-browser.mjs) | 176 | 0 / 0 | — | — |
| [commons.test.js](../../tests/commons.test.js) | 538 | 2 / 0 | [rooms.js](../../src/rooms.js), [citizens.js](../../src/server/citizens.js) | — |
| [controls-browser.mjs](../../tests/controls-browser.mjs) | 207 | 0 / 0 | — | — |
| [controls-input.test.js](../../tests/controls-input.test.js) | 182 | 1 / 0 | [controls.js](../../src/client/controls.js) | — |
| [depths.test.js](../../tests/depths.test.js) | 230 | 3 / 0 | [sim.js](../../src/core/sim.js), [land.js](../../src/world/land.js), [places.js](../../src/world/places.js) | — |
| [dhoram-art.test.js](../../tests/dhoram-art.test.js) | 162 | 11 / 0 | [masonry.js](../../src/render/world/masonry.js), [dhoram-cities.js](../../src/expeditions/dhoram/dhoram-cities.js), [dhoram-gorge.js](../../src/expeditions/dhoram/dhoram-gorge.js) | — |
| [dhoram-browser.mjs](../../tests/dhoram-browser.mjs) | 138 | 3 / 0 | [sim.js](../../src/core/sim.js), [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | — |
| [dhoram-network.test.js](../../tests/dhoram-network.test.js) | 180 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [dhoram-plan.js](../../src/expeditions/dhoram/dhoram-plan.js) | — |
| [dhoram-steps.js](../../tests/dhoram-steps.js) | 188 | 7 / 0 | `dhoramSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [dhoram.test.js](../../tests/dhoram.test.js) | 398 | 9 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [doors-browser.mjs](../../tests/doors-browser.mjs) | 259 | 4 / 0 | [sim.js](../../src/core/sim.js), [streets.js](../../src/world/streets.js), [houses.js](../../src/world/houses.js) | — |
| [doors.test.js](../../tests/doors.test.js) | 102 | 7 / 0 | [sim.js](../../src/core/sim.js), [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js) | — |
| [echoes-browser.mjs](../../tests/echoes-browser.mjs) | 196 | 2 / 0 | [sim.js](../../src/core/sim.js), [caverns.js](../../src/world/caverns.js) | — |
| [eirn-browser.mjs](../../tests/eirn-browser.mjs) | 174 | 3 / 0 | [sim.js](../../src/core/sim.js), [eirn.js](../../src/expeditions/eirn/eirn.js), [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js) | — |
| [eirn-network.test.js](../../tests/eirn-network.test.js) | 152 | 6 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [places.js](../../src/world/places.js) | — |
| [eirn.test.js](../../tests/eirn.test.js) | 225 | 5 / 0 | [sim.js](../../src/core/sim.js), [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js), [places.js](../../src/world/places.js) | — |
| [escarpment.test.js](../../tests/escarpment.test.js) | 32 | 2 / 0 | [escarpment.js](../../src/render/world/escarpment.js), [geography.js](../../src/world/geography.js) | — |
| [expansion-browser.mjs](../../tests/expansion-browser.mjs) | 246 | 2 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js) | — |
| [expansion.test.js](../../tests/expansion.test.js) | 362 | 3 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [land.js](../../src/world/land.js) | — |
| [expedition-browser.mjs](../../tests/expedition-browser.mjs) | 126 | 1 / 0 | `testExpedition` | [avara-browser.mjs](../../tests/avara-browser.mjs) +5 |
| [expedition-stream.test.js](../../tests/expedition-stream.test.js) | 203 | 11 / 0 | [almanac.js](../../src/core/almanac.js), [chronicle.js](../../src/client/chronicle.js), [vigil.js](../../src/world/vigil.js) | — |
| [expression.test.js](../../tests/expression.test.js) | 67 | 1 / 0 | [motion.js](../../src/render/motion/motion.js) | — |
| [fauna.test.js](../../tests/fauna.test.js) | 55 | 2 / 0 | [fauna.js](../../src/render/world/fauna.js), [land.js](../../src/world/land.js) | — |
| [foundry-cast.test.js](../../tests/foundry-cast.test.js) | 133 | 5 / 0 | [actors.js](../../src/render/actors/actors.js), [contact-shadow.js](../../src/render/actors/contact-shadow.js), [far-shores.js](../../src/client/atlas/far-shores.js) | — |
| [frame-profile.mjs](../../tests/frame-profile.mjs) | 210 | 0 / 0 | — | — |
| [frame-steps.js](../../tests/frame-steps.js) | 118 | 6 / 0 | `frameSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [frame.test.js](../../tests/frame.test.js) | 76 | 4 / 0 | [presentation.js](../../src/render/presentation.js), [frame-report.js](../../src/client/frame-report.js), [frame-budget.js](../../src/render/frame-budget.js) | — |
| [friends.test.js](../../tests/friends.test.js) | 74 | 0 / 0 | — | — |
| [frontiers-browser.mjs](../../tests/frontiers-browser.mjs) | 151 | 1 / 0 | [party-store.js](../../src/server/party-store.js) | — |
| [gamepad-browser.mjs](../../tests/gamepad-browser.mjs) | 147 | 0 / 0 | — | — |
| [gamepad.test.js](../../tests/gamepad.test.js) | 81 | 1 / 0 | [gamepad.js](../../src/client/gamepad.js) | — |
| [gesture.test.js](../../tests/gesture.test.js) | 40 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [guard.test.js](../../tests/guard.test.js) | 34 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [heavens-browser.mjs](../../tests/heavens-browser.mjs) | 59 | 2 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js) | — |
| [heavens-cast.test.js](../../tests/heavens-cast.test.js) | 128 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [expression.js](../../src/render/motion/expression.js) | — |
| [heavens-light.test.js](../../tests/heavens-light.test.js) | 142 | 10 / 0 | [sky-cycle.js](../../src/render/sky-cycle.js), [weather.js](../../src/render/weather.js), [probe.js](../../src/render/probe.js) | — |
| [heavens-steps.js](../../tests/heavens-steps.js) | 151 | 9 / 0 | `heavensSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [highlands.test.js](../../tests/highlands.test.js) | 116 | 5 / 0 | [places.js](../../src/world/places.js), [ranges.js](../../src/world/ranges.js), [land.js](../../src/world/land.js) | — |
| [horizon-steps.js](../../tests/horizon-steps.js) | 68 | 6 / 0 | `horizonSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [housekeeping.test.js](../../tests/housekeeping.test.js) | 91 | 1 / 0 | — | — |
| [houses.test.js](../../tests/houses.test.js) | 101 | 6 / 0 | [houses.js](../../src/world/houses.js), [land.js](../../src/world/land.js), [stories.js](../../src/world/stories.js) | — |
| [hunts-browser.mjs](../../tests/hunts-browser.mjs) | 282 | 4 / 0 | [sim.js](../../src/core/sim.js), [almanac.js](../../src/core/almanac.js), [places.js](../../src/world/places.js) | — |
| [landscape-animation.test.js](../../tests/landscape-animation.test.js) | 100 | 3 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js), [sorcery.js](../../src/render/spells/sorcery.js) | — |
| [landscape-browser.mjs](../../tests/landscape-browser.mjs) | 187 | 1 / 0 | [places.js](../../src/world/places.js) | — |
| [leap.test.js](../../tests/leap.test.js) | 77 | 5 / 0 | [sim.js](../../src/core/sim.js), [leap.js](../../src/core/leap.js), [realm-input.js](../../src/server/realm-input.js) | — |
| [learning-lab.mjs](../../tests/learning-lab.mjs) | 39 | 0 / 0 | — | — |
| [lethra-art.test.js](../../tests/lethra-art.test.js) | 154 | 10 / 0 | [masonry.js](../../src/render/world/masonry.js), [lethra-cities.js](../../src/expeditions/lethra/lethra-cities.js), [lethra-lake.js](../../src/expeditions/lethra/lethra-lake.js) | — |
| [lethra-browser.mjs](../../tests/lethra-browser.mjs) | 162 | 3 / 0 | [sim.js](../../src/core/sim.js), [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js) | — |
| [lethra-cast.test.js](../../tests/lethra-cast.test.js) | 142 | 5 / 0 | [far-shores.js](../../src/client/atlas/far-shores.js), [rehearsal.js](../../src/client/atlas/rehearsal.js), [shores-ui.js](../../src/client/atlas/shores-ui.js) | — |
| [lethra-network.test.js](../../tests/lethra-network.test.js) | 192 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [lethra-plan.js](../../src/expeditions/lethra/lethra-plan.js) | — |
| [lethra-steps.js](../../tests/lethra-steps.js) | 216 | 12 / 0 | `lethraSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [lethra.test.js](../../tests/lethra.test.js) | 525 | 10 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [lifelike.test.js](../../tests/lifelike.test.js) | 72 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [inspection.js](../../src/render/inspection.js) | — |
| [likeness.test.js](../../tests/likeness.test.js) | 72 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [long-roads-browser.mjs](../../tests/long-roads-browser.mjs) | 154 | 2 / 0 | [places.js](../../src/world/places.js), [sim.js](../../src/core/sim.js) | — |
| [long-roads.test.js](../../tests/long-roads.test.js) | 179 | 8 / 0 | [sim.js](../../src/core/sim.js), [vaults.js](../../src/expeditions/vaults/vaults.js), [vault-ui.js](../../src/expeditions/vaults/vault-ui.js) | — |
| [loopback-proxy.mjs](../../tests/loopback-proxy.mjs) | 91 | 0 / 0 | `loopbackProxy` | [realm-capacity.mjs](../../tests/realm-capacity.mjs) |
| [market-browser.mjs](../../tests/market-browser.mjs) | 128 | 1 / 0 | [party-store.js](../../src/server/party-store.js) | — |
| [market-life.test.js](../../tests/market-life.test.js) | 114 | 8 / 0 | [streets.js](../../src/world/streets.js), [market-life.js](../../src/world/market-life.js), [expansion.js](../../src/client/expansion.js) | — |
| [market.test.js](../../tests/market.test.js) | 364 | 7 / 0 | [market.js](../../src/server/market.js), [citizens.js](../../src/server/citizens.js), [rooms.js](../../src/rooms.js) | — |
| [milestone-steps.js](../../tests/milestone-steps.js) | 197 | 10 / 0 | `milestoneSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [mireth-browser.mjs](../../tests/mireth-browser.mjs) | 136 | 4 / 0 | [sim.js](../../src/core/sim.js), [avara-plan.js](../../src/expeditions/avara/avara-plan.js), [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | — |
| [mireth-cast.test.js](../../tests/mireth-cast.test.js) | 158 | 8 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js), [rehearsal.js](../../src/client/atlas/rehearsal.js), [shores-ui.js](../../src/client/atlas/shores-ui.js) | — |
| [mireth-network.test.js](../../tests/mireth-network.test.js) | 219 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | — |
| [mireth-routes.test.js](../../tests/mireth-routes.test.js) | 55 | 4 / 0 | [paths.js](../../src/world/paths.js), [expedition-ui.js](../../src/expeditions/expedition-ui.js), [mireth-plan.js](../../src/expeditions/mireth/mireth-plan.js) | — |
| [mireth-steps.js](../../tests/mireth-steps.js) | 170 | 10 / 0 | `mirethSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [mireth-terrain.test.js](../../tests/mireth-terrain.test.js) | 161 | 12 / 0 | [land.js](../../src/world/land.js), [paths.js](../../src/world/paths.js), [lens-clearance.js](../../src/render/lens-clearance.js) | — |
| [mireth.test.js](../../tests/mireth.test.js) | 547 | 10 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [mirror-browser.mjs](../../tests/mirror-browser.mjs) | 133 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [mobile-runtime.test.js](../../tests/mobile-runtime.test.js) | 77 | 1 / 0 | [mobile-runtime.js](../../src/client/mobile-runtime.js) | — |
| [mobile-safety-browser.mjs](../../tests/mobile-safety-browser.mjs) | 176 | 0 / 0 | — | — |
| [moderation.test.js](../../tests/moderation.test.js) | 119 | 5 / 0 | [account-deletion.js](../../src/server/account-deletion.js), [citizens.js](../../src/server/citizens.js), [moderation.js](../../src/server/moderation.js) | — |
| [motion.test.js](../../tests/motion.test.js) | 94 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [new-horizons.test.js](../../tests/new-horizons.test.js) | 157 | 7 / 0 | [new-horizons.js](../../src/client/atlas/new-horizons.js), [shores-ui.js](../../src/client/atlas/shores-ui.js), [far-shores.js](../../src/client/atlas/far-shores.js) | — |
| [norrveil-actors.test.js](../../tests/norrveil-actors.test.js) | 182 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [norrveil-browser.mjs](../../tests/norrveil-browser.mjs) | 226 | 3 / 0 | [sim.js](../../src/core/sim.js), [norrveil.js](../../src/expeditions/norrveil/norrveil.js), [norrveil-plan.js](../../src/expeditions/norrveil/norrveil-plan.js) | — |
| [norrveil-network.test.js](../../tests/norrveil-network.test.js) | 185 | 6 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [places.js](../../src/world/places.js) | — |
| [norrveil.test.js](../../tests/norrveil.test.js) | 348 | 6 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [paths.js](../../src/world/paths.js) | — |
| [north-steps.js](../../tests/north-steps.js) | 132 | 3 / 0 | `northSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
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
| [packed.test.js](../../tests/packed.test.js) | 98 | 4 / 0 | [sim.js](../../src/core/sim.js), [realm-stream.js](../../src/server/realm-stream.js), [stream.js](../../src/net/stream.js) | — |
| [palaces.test.js](../../tests/palaces.test.js) | 83 | 6 / 0 | [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js), [palace-plan.js](../../src/world/palace-plan.js) | — |
| [people.test.js](../../tests/people.test.js) | 99 | 3 / 0 | [streets.js](../../src/world/streets.js), [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [pilgrimage.test.js](../../tests/pilgrimage.test.js) | 156 | 4 / 0 | [sim.js](../../src/core/sim.js), [caverns.js](../../src/world/caverns.js), [pilgrimage.js](../../src/core/pilgrimage.js) | — |
| [published.test.js](../../tests/published.test.js) | 100 | 1 / 0 | [rooms.js](../../src/rooms.js) | — |
| [quests-browser.mjs](../../tests/quests-browser.mjs) | 217 | 3 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [quests.js](../../src/core/quests.js) | — |
| [quests.test.js](../../tests/quests.test.js) | 285 | 6 / 0 | [sim.js](../../src/core/sim.js), [quests.js](../../src/core/quests.js), [land.js](../../src/world/land.js) | — |
| [realm-capacity.mjs](../../tests/realm-capacity.mjs) | 354 | 7 / 0 | [control-channel.js](../../src/net/control-channel.js), [rooms.js](../../src/rooms.js), [packed.js](../../src/net/packed.js) | — |
| [realm-client.js](../../tests/realm-client.js) | 44 | 2 / 0 | `enter` | [arena-network.test.js](../../tests/arena-network.test.js) +9 |
| [realm-stream.test.js](../../tests/realm-stream.test.js) | 229 | 7 / 0 | [eirn-plan.js](../../src/expeditions/eirn/eirn-plan.js), [sim.js](../../src/core/sim.js), [realm-stream.js](../../src/server/realm-stream.js) | — |
| [replica-profile.mjs](../../tests/replica-profile.mjs) | 54 | 2 / 0 | [sim.js](../../src/core/sim.js), [realm-stream.js](../../src/server/realm-stream.js) | — |
| [rewards-integration.test.js](../../tests/rewards-integration.test.js) | 175 | 5 / 0 | [sim.js](../../src/core/sim.js), [places.js](../../src/world/places.js), [almanac.js](../../src/core/almanac.js) | — |
| [rewards.test.js](../../tests/rewards.test.js) | 185 | 1 / 0 | [rewards.js](../../src/core/rewards.js) | — |
| [rift-sound.test.js](../../tests/rift-sound.test.js) | 106 | 2 / 0 | [rift-sound.js](../../src/audio/rift-sound.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [rifts-browser.mjs](../../tests/rifts-browser.mjs) | 173 | 0 / 0 | — | — |
| [rifts-touch.mjs](../../tests/rifts-touch.mjs) | 90 | 2 / 0 | [sim.js](../../src/core/sim.js), [rifts.js](../../src/expeditions/rifts/rifts.js) | — |
| [rifts.test.js](../../tests/rifts.test.js) | 351 | 6 / 0 | [rooms.js](../../src/rooms.js), [citizens.js](../../src/server/citizens.js), [sim.js](../../src/core/sim.js) | — |
| [ring-browser.mjs](../../tests/ring-browser.mjs) | 138 | 2 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js) | — |
| [ring-steps.js](../../tests/ring-steps.js) | 170 | 8 / 0 | `ringSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [river-motion.test.js](../../tests/river-motion.test.js) | 90 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [river-finish.js](../../src/render/actors/river-finish.js), [river-motion.js](../../src/render/motion/river-motion.js) | — |
| [rooms.test.js](../../tests/rooms.test.js) | 498 | 3 / 0 | [places.js](../../src/world/places.js), [party-store.js](../../src/server/party-store.js), [rooms.js](../../src/rooms.js) | — |
| [roster-browser.mjs](../../tests/roster-browser.mjs) | 93 | 2 / 0 | [rooms.js](../../src/rooms.js), [static-site.js](../../src/server/static-site.js) | — |
| [sanctuary.test.js](../../tests/sanctuary.test.js) | 95 | 2 / 0 | [sim.js](../../src/core/sim.js), [arena.js](../../src/world/arena.js) | — |
| [sculpt.test.js](../../tests/sculpt.test.js) | 68 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [dermis.js](../../src/render/actors/dermis.js) | — |
| [selka-art.test.js](../../tests/selka-art.test.js) | 61 | 5 / 0 | [selka-plan.js](../../src/expeditions/selka/selka-plan.js), [selka-terrain.js](../../src/expeditions/selka/selka-terrain.js), [selka-obstacles.js](../../src/expeditions/selka/selka-obstacles.js) | — |
| [selka-browser.mjs](../../tests/selka-browser.mjs) | 242 | 2 / 0 | [sim.js](../../src/core/sim.js), [selka-plan.js](../../src/expeditions/selka/selka-plan.js) | — |
| [selka-network.test.js](../../tests/selka-network.test.js) | 179 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [selka-plan.js](../../src/expeditions/selka/selka-plan.js) | — |
| [selka-resume.test.js](../../tests/selka-resume.test.js) | 68 | 4 / 0 | [sim.js](../../src/core/sim.js), [selka-plan.js](../../src/expeditions/selka/selka-plan.js), [land.js](../../src/world/land.js) | — |
| [selka-steps.js](../../tests/selka-steps.js) | 159 | 8 / 0 | `selkaSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [selka.test.js](../../tests/selka.test.js) | 366 | 10 / 0 | [realm-stream.js](../../src/server/realm-stream.js), [packed.js](../../src/net/packed.js), [stream.js](../../src/net/stream.js) | — |
| [shore-light.test.js](../../tests/shore-light.test.js) | 65 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [palette.js](../../src/render/palette.js), [rehearsal.js](../../src/client/atlas/rehearsal.js) | — |
| [shores-browser.mjs](../../tests/shores-browser.mjs) | 154 | 1 / 0 | [far-shores.js](../../src/client/atlas/far-shores.js) | — |
| [shores-steps.js](../../tests/shores-steps.js) | 157 | 9 / 0 | `shoreSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [siege.test.js](../../tests/siege.test.js) | 342 | 5 / 0 | [sim.js](../../src/core/sim.js), [siege.js](../../src/core/siege.js), [party-store.js](../../src/server/party-store.js) | — |
| [sim.test.js](../../tests/sim.test.js) | 414 | 3 / 0 | [land.js](../../src/world/land.js), [grove.js](../../src/world/grove.js), [sim.js](../../src/core/sim.js) | — |
| [sky-browser.mjs](../../tests/sky-browser.mjs) | 142 | 0 / 0 | — | — |
| [sky-light-browser.mjs](../../tests/sky-light-browser.mjs) | 170 | 0 / 0 | — | — |
| [sky.test.js](../../tests/sky.test.js) | 83 | 4 / 0 | [camera.js](../../src/render/camera.js), [selka-plan.js](../../src/expeditions/selka/selka-plan.js), [selka-terrain.js](../../src/expeditions/selka/selka-terrain.js) | — |
| [solar-regalia.test.js](../../tests/solar-regalia.test.js) | 182 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [visages.js](../../src/render/actors/visages.js) | — |
| [specifications.js](../../tests/specifications.js) | 36 | 0 / 0 | `examples` | [behaviour.test.js](../../tests/behaviour.test.js) +1 |
| [static-dependencies.mjs](../../tests/static-dependencies.mjs) | 21 | 0 / 0 | — | — |
| [stories.test.js](../../tests/stories.test.js) | 273 | 6 / 0 | [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js), [land.js](../../src/world/land.js) | — |
| [streaming-profile.mjs](../../tests/streaming-profile.mjs) | 92 | 6 / 0 | [sim.js](../../src/core/sim.js), [wilds.js](../../src/render/world/wilds.js), [architecture.js](../../src/render/world/architecture.js) | — |
| [streaming.test.js](../../tests/streaming.test.js) | 207 | 14 / 0 | [sim.js](../../src/core/sim.js), [chart.js](../../src/client/chart.js), [architecture.js](../../src/render/world/architecture.js) | — |
| [strike-motion.test.js](../../tests/strike-motion.test.js) | 171 | 3 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js), [pose-transition.js](../../src/render/motion/pose-transition.js) | — |
| [sun-steps.js](../../tests/sun-steps.js) | 179 | 7 / 0 | `sunSteps` | [behaviour.test.js](../../tests/behaviour.test.js) |
| [surface-detail.test.js](../../tests/surface-detail.test.js) | 52 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [survey-fixture.js](../../tests/survey-fixture.js) | 20 | 0 / 0 | `stage` | [horizon-steps.js](../../tests/horizon-steps.js) +1 |
| [survey.test.js](../../tests/survey.test.js) | 20 | 2 / 0 | — | — |
| [trade-browser.mjs](../../tests/trade-browser.mjs) | 155 | 2 / 0 | [party-store.js](../../src/server/party-store.js), [sim.js](../../src/core/sim.js) | — |
| [trade.test.js](../../tests/trade.test.js) | 279 | 5 / 0 | [rooms.js](../../src/rooms.js), [party-store.js](../../src/server/party-store.js), [trade.js](../../src/server/trade.js) | — |
| [traffic.test.js](../../tests/traffic.test.js) | 75 | 3 / 0 | [control-channel.js](../../src/net/control-channel.js), [realm-clock.js](../../src/server/realm-clock.js), [realm-input.js](../../src/server/realm-input.js) | — |
| [travel-profile.mjs](../../tests/travel-profile.mjs) | 134 | 3 / 0 | [sim.js](../../src/core/sim.js), [houses.js](../../src/world/houses.js), [places.js](../../src/world/places.js) | — |
| [under-court.test.js](../../tests/under-court.test.js) | 146 | 1 / 0 | [actors.js](../../src/render/actors/actors.js) | — |
| [underking-browser.mjs](../../tests/underking-browser.mjs) | 174 | 1 / 0 | [sim.js](../../src/core/sim.js) | — |
| [vault.test.js](../../tests/vault.test.js) | 63 | 1 / 0 | — | — |
| [warbands.test.js](../../tests/warbands.test.js) | 114 | 2 / 0 | [actors.js](../../src/render/actors/actors.js), [motion.js](../../src/render/motion/motion.js) | — |
| [wardrobe.test.js](../../tests/wardrobe.test.js) | 102 | 4 / 0 | [actors.js](../../src/render/actors/actors.js), [heraldry.js](../../src/render/actors/heraldry.js), [motion.js](../../src/render/motion/motion.js) | — |
| [weather-browser.mjs](../../tests/weather-browser.mjs) | 102 | 1 / 0 | [caverns.js](../../src/world/caverns.js) | — |

<a id="group-37"></a>

## tools

Build and maintenance commands plus the interactive learning lab. Run through package.json when a script is available.

| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |
|---|---:|---:|---|---|
| [capacity-report.mjs](../../tools/capacity-report.mjs) | 72 | 0 / 0 | `capacityIssues`, `stageSurvey` | [behaviour.test.js](../../tests/behaviour.test.js) +2 |
| [code-atlas.mjs](../../tools/code-atlas.mjs) | 285 | 0 / 0 | `sourceGraph`, `reachable`, `runtimeAudit`, `documentGraph` | [dhoram-steps.js](../../tests/dhoram-steps.js) |
| [housekeeping.mjs](../../tools/housekeeping.mjs) | 123 | 0 / 0 | `captures`, `viteResidue`, `pruneResidue` | [housekeeping.test.js](../../tests/housekeeping.test.js) |
| [learning-lab.css](../../tools/learning-lab.css) | 168 | 0 / 0 | — | — |
| [learning-lab.html](../../tools/learning-lab.html) | 67 | 0 / 0 | — | — |
| [learning-lab.js](../../tools/learning-lab.js) | 190 | 6 / 0 | — | — |
| [mage-portraits.mjs](../../tools/mage-portraits.mjs) | 58 | 0 / 0 | — | — |
| [notices.mjs](../../tools/notices.mjs) | 99 | 0 / 0 | — | — |
| [package.mjs](../../tools/package.mjs) | 179 | 0 / 0 | — | — |

¹ Importers exclude tests. For every direct edge and check, run `node tools/code-atlas.mjs src/world/land.js` with the desired path.
