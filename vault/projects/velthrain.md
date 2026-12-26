---
type: project
status: active
categories: [Realm, Combat, Art, World, Engineering]
tags: [velthrain, sdd, bdd, tdd]
---

# Velthrain

**Release checks · 0.37.2** connects [DD-081](../requirements/DD-081-release.md) to [the release procedure](../design/release-checks.md), [menu focus](../design/menu-focus.md), [account safety](../guide/safe-return.md), [the system map](../guide/stability.md#follow-the-0372-checks) and the [decision by platform](../evidence/qualification-0372.md).

**Existing characters and gameplay · 0.37.1** connects [faces and armor](../requirements/DD-005-gear.md), [combat cues](../requirements/DD-004-combat.md), [ground contact](../requirements/DD-049-motion.md), [weather fronts](../requirements/DD-035-moving-sky.md), [public defenses](../requirements/DD-073-field-combat.md) and [progression](../requirements/DD-012-ascent.md) to the [architecture map](../guide/stability.md#follow-the-0371-changes) and [comparative evidence](../evidence/polish-0371.md). The [endurance record](../evidence/stability-0370.md#two-hour-result-and-interrupted-day) belongs to the preceding candidate.

**Stability and performance · 0.37.0** starts with [the system map](../guide/stability.md), [client resource ownership](../guide/client-lifetime.md) and [room architecture](../guide/realm-architecture.md). [Repository boundaries](../requirements/DD-027-repository.md), [portrait memory](../requirements/DD-005-gear.md), [camera clearance](../requirements/DD-074-tree-sightlines.md), [durability](../requirements/DD-075-progress.md) and [continuous observation](../requirements/DD-080-observation.md) connect the [admission decision](../design/admission.md) and [day procedure](../design/day-observation.md) to [candidate evidence](../evidence/stability-0370.md).

**Finding your way and recovery · 0.36.0** connects [obstacle visibility](../requirements/DD-074-tree-sightlines.md) to [contact geometry](../design/tree-sightlines.md#walking-into-a-solid-object) and [render checks](../evidence/reliability-0360.md). [Capacity](../requirements/DD-006-capacity.md) and [operations](../requirements/DD-076-realm-ops.md) cover [increasing populations](../design/realm-ladder.md), [simulation timing](../design/simulation-trace.md) and the [day-long observation plan](../design/day-observation.md). [Recovery requirements](../requirements/DD-078-recovery-drill.md) link the [operator procedure](../design/realm-ops.md) and [recovery rehearsal](../evidence/recovery-0360.md).

**Multiplayer and world travel · 0.35.0** links [DD-077](../requirements/DD-077-zones.md), [public frames](../requirements/DD-002-frames.md) and [delivery](../requirements/DD-008-delivery.md) to [world ownership](../design/world-zones.md), [slow connections](../design/delivery-gateway.md), the [paired profile](../design/network-profile.md), [measurements](../evidence/networking-0350.md) and the [developer walkthrough](../guide/network.md).

**Extended exploration · 0.34.6** connects [tablet controls](../requirements/DD-003-controls.md), [lighting](../requirements/DD-051-lights.md), [terrain](../requirements/DD-054-streaming.md) and [waterfall travel](../requirements/DD-060-crossings.md) with the [sustained browser test](../design/sustained-play.md) and [measurements](../evidence/exploration-0346.md).

**Tablet recovery and light · 0.34.5** connects [DD-003](../requirements/DD-003-controls.md) to [tablet controls](../design/play-viewport.md), [DD-050](../requirements/DD-050-displays.md) to [adaptive recovery](../design/adaptive-recovery.md), [DD-035](../requirements/DD-035-moving-sky.md) to [mist and sky](../design/moving-sky.md), [DD-051](../requirements/DD-051-lights.md) to [shadow scheduling](../design/shadow-target.md), [DD-072](../requirements/DD-072-puddles.md) to [water geometry](../design/puddles.md) and [DD-070](../requirements/DD-070-responsiveness.md) to [Winter Crown](../design/spell-work.md). See the [results and hardware limits](../evidence/viewport-0345.md).

**Crowds and combat · 0.34.4** links [DD-050](../requirements/DD-050-displays.md) to [animation and skinning](../design/crowd-animation.md), [DD-071](../requirements/DD-071-hero-detail.md) to [rig preparation](../design/rig-construction.md), [DD-070](../requirements/DD-070-responsiveness.md) to [confirmed effects](../design/spell-work.md) and [DD-060](../requirements/DD-060-crossings.md) to [waterfalls](../design/travel-preparation.md). Compare [measurements](../evidence/combat-0344.md) using the [developer procedure](../guide/frame-time.md#check-combat-and-crowd-animation).

**City and dungeon travel · 0.34.3** connects [DD-054](../requirements/DD-054-streaming.md), [DD-059](../requirements/DD-059-arrival.md) and [DD-060](../requirements/DD-060-crossings.md) to [worker fallback](../design/terrain-streaming.md), [hall ownership](../design/hall-lifetime.md), [travel preparation](../design/travel-preparation.md) and [first visits and returns](../evidence/travel-0343.md).

**Texture delivery and GPU memory · 0.34.2** connects [DD-054](../requirements/DD-054-streaming.md), [DD-052](../requirements/DD-052-bundles.md) and [DD-067](../requirements/DD-067-return-loading.md) to [ground maps](../design/texture-delivery.md), [DD-051](../requirements/DD-051-lights.md) to [shadow storage](../design/shadow-target.md), and both to the [measurements](../evidence/textures-0342.md) and [KTX2 decision](../evidence/basis-0342.md).

**City and combat visibility · 0.34.1** connects [DD-050](../requirements/DD-050-displays.md) and [DD-051](../requirements/DD-051-lights.md) to [actor visibility](../design/actor-visibility.md), [building geometry](../design/scenery-visibility.md) and the [paired visual and timing checks](../evidence/visibility-0341.md). The tablet profile uses a desktop GPU. Physical Redmi verification remains open.

[Release roadmap from 0.32 through 0.37](../roadmap.md) · [0.34.0 rendering evidence](../evidence/rendering-0340.md) · [0.33.6 acceptance and limits](../roadmap.md#0336-acceptance-and-limits)

**Rendering at fixed detail · 0.34.0** connects [DD-050](../requirements/DD-050-displays.md) to [ground sampling](../design/ground-sampling.md), [frame costs](../guide/frame-time.md) and [DD-070](../requirements/DD-070-responsiveness.md) to [school portraits](../design/school-portrait.md). Reproduce the [browser profiles](../../tests/render-profile.mjs) and [forest replay](../../tests/forest-transfer.mjs). Physical Android measurements remain open.

Open the repository root in VS Code. In **Vaultbench → Projects → Velthrain**, expand a requirement to follow its design, implementation and verification. Use **Connections** on a source file to trace a change back to its requirements.

Earlier releases used **Dark Dance**. The [title decision](../evidence/names.md) explains the change. Keep the existing `DD-` requirement numbers and [save locations](../guide/platforms.md) when working from the [Velthrain repository](https://github.com/mirdadusi/velthrain).

**Public progress and recovery · 0.33.6** follows [DD-075](../requirements/DD-075-progress.md) through [in-flight simulation](../design/progress-commit.md#public-simulation-and-a-delayed-file), [market and trade interruptions](../evidence/economy-0336.md) and [rollback and reconnects](../evidence/recovery-0336.md). [DD-076](../requirements/DD-076-realm-ops.md) measures [server memory](../design/realm-ops.md#read-the-endurance-memory-series). Check the [200-player fault injection](../evidence/public-0336.md) separately from the [two-hour trials](../evidence/endurance-0336.md). The [third run](../evidence/endurance-0336.md#third-run-passed-all-720-intervals) passed all 720 intervals after two travel failures. The candidate has 188 executable examples across 76 requirements.

**Isolated gameplay saves · 0.33.5** has 186 examples across 76 requirements. Follow [DD-075](../requirements/DD-075-progress.md) from [the room boundary](../design/progress-commit.md#isolate-the-room-during-a-gameplay-write) to [storage and socket evidence](../evidence/isolation-0335.md). [DD-076](../requirements/DD-076-realm-ops.md) measures async saves separately from host stalls. The [two-hour run](../evidence/endurance-0335.md) passed [DD-006](../requirements/DD-006-capacity.md), including the check of all 200 restored characters.

**Realm delivery · 0.33.4** has 182 examples across 76 requirements. Follow [shared enemy visibility](../requirements/DD-002-frames.md) to the [packet comparison](../evidence/nearby-0334.md) and [private updates](../requirements/DD-008-delivery.md) to the [reward replay](../evidence/owner-0334.md). For [sustained population](../requirements/DD-006-capacity.md), see [individual delivery and recovery](../evidence/delivery-0334.md) and the [zero additional cost policy](../workflow.md#zero-additional-cost).

**Saving character progress · 0.33.3** has 177 examples across 76 requirements. Follow [choices and puzzle hints](../design/progress-commit.md#puzzle-clues-and-character-choices) from [DD-075](../requirements/DD-075-progress.md) to the [paired comparison and restart checks](../evidence/checkpoints-0333.md). Use [DD-076](../requirements/DD-076-realm-ops.md) to investigate [a slow save](../design/realm-ops.md#find-the-cost-of-a-synchronous-save). The [two-hour Ubuntu run](../evidence/endurance-0333.md) failed delivery. The public limit remains 200.

**Crowded cities · 0.33.2** has 173 examples across 76 requirements. [Private and shared frames](../requirements/DD-002-frames.md) covers nearby player selection and the [packet comparison](../evidence/nearby-0332.md). [Sustained population](../requirements/DD-006-capacity.md) covers the [initial misses](../evidence/realm-0332.md), [successful two-hour run](../evidence/endurance-0332.md) and [siege rehearsals](../capacity.md#reproduce-the-blood-moon-checks).

**Checkpoint performance · 0.33.1** has 171 examples across 76 requirements. Follow [the measurements](../evidence/checkpoints-0331.md), [offline data reuse](../design/progress-commit.md#reusing-offline-records), [startup and stall attribution](../design/realm-ops.md) and [the stricter endurance test](../design/realm-endurance.md). The same public save format and 200-player admission limit apply.

**Realm reliability · 0.33.0** has 167 executable examples across 76 requirements. Follow the [release evidence](../evidence/production-033.md) across four areas of work.

| Area | Requirement | Design notes |
| --- | --- | --- |
| Realm | [DD-075 · Saved victories](../requirements/DD-075-progress.md) | [Commit order and retries](../design/progress-commit.md) |
| Engineering | [DD-076 · Server health and recovery](../requirements/DD-076-realm-ops.md) | [Private monitoring and backup](../design/realm-ops.md) |
| Engineering | [DD-006 · Sustained population](../requirements/DD-006-capacity.md) | [Endurance checks](../design/realm-endurance.md) |
| Engineering | [DD-050 · Local performance](../requirements/DD-050-displays.md) | [Frame measurements](../guide/frame-time.md) |

**Monster balance and image clarity · 0.32.0 hosted update** covers 160 scenarios across 74 requirements. See the [level 1–100 audit](../evidence/monster-coverage.md), [monster appearance checks](../evidence/monster-render.md) and [tablet and Ultra comparison](../evidence/clarity.md). The [earlier field feedback](../evidence/field-feedback.md) explains the original controls and camera changes. Follow [the development rule](../workflow.md#keep-the-design-current-with-the-game) for every change a player can experience.

| Area | Requirement | Design notes |
| --- | --- | --- |
| Combat | [DD-012 · Experience to 100](../requirements/DD-012-ascent.md) | [Level thresholds, Crown and returning mages](../design/level-100.md) · [Quest payouts](../design/quest-experience.md) |
| Engineering | [DD-071 · Readable mage](../requirements/DD-071-hero-detail.md) | [Lighting, cape and Low framing](../design/hero-detail.md) |
| World | [DD-072 · Standing water](../requirements/DD-072-puddles.md) | [Puddles, currents and weather](../design/puddles.md) |
| Combat | [DD-073 · Field combat](../requirements/DD-073-field-combat.md) | [Enemy health and tactics](../design/field-combat.md) |
| Art | [DD-074 · Sightlines](../requirements/DD-074-tree-sightlines.md) | [Whole-tree fading](../design/tree-sightlines.md) · [Stone and fire](../design/ruin-sightlines.md) |

**Performance and responsiveness · 0.32.0** originally shipped with 143 executable examples across 70 requirements. Start with [DD-070](../requirements/DD-070-responsiveness.md), [client and server timing](../guide/frame-time.md) and [the verification report](../evidence/responsiveness-032.md).

**Safe Return to the Vale · 0.31.0** has 140 executable examples across 69 requirements. Open the [guide to returning players](../guide/safe-return.md), [local test record](../evidence/safe-return.md) and [title study](../evidence/names.md).

**Words of the Vale · 0.30.0** Start with [languages, travel and counterplay](../guide/languages.md) and [the verification report](../evidence/words.md). For earlier milestones see [character slots and duels](../guide/cinder-ring.md) and [their tests](../evidence/cinder-ring.md). Follow [a displayed frame](../guide/frame-time.md), the [comparison and limits](../evidence/steady-stride.md) or the [previous release](../evidence/nail-for-the-sky.md). To run one, open its Markdown file and choose **Terminal → Run Task → Velthrain · Run open requirement**.

**Review of 0.31.0** · [Server and device responsibilities, performance and release decisions](../guide/review-031.md) · [Reproduction steps](../evidence/architecture-031-replay.md)

**Reviews of 0.30.0** · [Architecture, game design and mobile versions](../guide/review-030.md) · [Trademark and licensing review](../guide/commercial-readiness.md)

**Art workshop** · [Edit a mage, room and spell](../guide/handcraft.md) · [Adapt external scenes, models and animations](../guide/art-workshop.md) · [Preview a local GLB](../../tools/art-lab.html)

Board the cliff railway in Yewbridge, [Mireth](../design/mireth.md) for [Othrys](../design/othrys.md). Follow [one wheel lock](../guide/othrys.md) through the game and server. Find [all three routes](../design/moving-heavens.md) under **World Map → Atlas → New Horizons** in the Vale. Every dungeon offers a solo and an assisted rehearsal.

**New to 3D development?** Open [Your first 3D game](../guide/start.md), [turn the meridian needle](../guide/lethra.md), [architecture and code review](../guide/architecture.md) or the [source map](../guide/source-map.md). The [interactive lab](../../tools/learning-lab.html) runs under the development server.

The ferry to Eirn, barge to Orsava and icebreaker to Norrveil are open. Find all three routes in **World Map → Atlas** outdoors in the Vale. For [Selka](../design/selka.md), take the ferry to Eirn and use the cutter in Gullwatch. For [Dhoram](../design/dhoram.md), take the barge to Orsava and ride the freight cage in Veyra. For [Lethra](../design/lethra.md), board the ice skiff in Skallvik, Norrveil.

**Capacity.** Public admission stays at 200. Compare the [separate generator results](../evidence/responsiveness-032.md) with the [0.16 host test](../evidence/drowned-horizon.md).

| Question | Specification |
| --- | --- |
| Does combat keep real time during server stalls? | [DD-001 · Realm clock](../requirements/DD-001-clock.md) |
| What state can each player see? | [DD-002 · Private and shared frames](../requirements/DD-002-frames.md) |
| When does a client send movement? | [DD-003 · Responsive controls](../requirements/DD-003-controls.md) |
| What happens to an interrupted attack? | [DD-004 · Strike continuity](../requirements/DD-004-combat.md) |
| Can a mage inspect equipment from the side? | [DD-005 · Face and armor inspection](../requirements/DD-005-gear.md) |
| When is the host ready for 1,000 players? | [DD-006 · Sustained active population](../requirements/DD-006-capacity.md) |
| Which crossings are open? | [DD-007 · Drowned Horizon atlas](../requirements/DD-007-atlas.md) · [Continent plans](../design/continents.md) |
| Can a packed client recover its loot? | [DD-008 · Compact combat delivery](../requirements/DD-008-delivery.md) |
| Can I watch an attack without risking my mage? | [DD-009 · Combat Codex](../requirements/DD-009-codex.md) |
| How do we measure the active player ceiling? | [DD-010 · Population survey](../requirements/DD-010-survey.md) |
| Can a crew share a crossing and survive the flood? | [DD-011 · Sail to Eirn](../requirements/DD-011-eirn.md) |
| What does it cost to reach level 100? | [DD-012 · Progression](../requirements/DD-012-ascent.md) · [XP table](../design/level-100.md) |
| Can a crew solve the Kiln and survive an inversion? | [DD-013 · Cross Orsava](../requirements/DD-013-orsava.md) · [Dungeons and rewards](../design/continents.md) |
| Does lineage stay visible after reconnecting? | [DD-014 · Human and dark elf mages](../requirements/DD-014-lineage.md) |
| What happens if a lantern bearer disconnects during the relay? | [DD-015 · Norrveil](../requirements/DD-015-norrveil.md) |
| Can a dwarf keep a mantle and change lineage? | [DD-016 · Dwarves](../requirements/DD-016-dwarves.md) |
| What must a new expedition preserve? | [DD-017 · Expedition boundaries](../requirements/DD-017-expeditions.md) · [Architecture review](../design/ADR-004-expeditions.md) |
| Where will the next voyages lead? | [DD-018 · The Far Shores](../requirements/DD-018-far-shores.md) · [Cities and dungeons](../design/far-shores.md) |
| Can a player practise a boss handoff alone? | [DD-019 · Encounter rehearsals](../requirements/DD-019-rehearsal.md) |
| How can I inspect the existing cast in motion? | [DD-020 · Combat detail](../requirements/DD-020-combat-detail.md) · [Visual guide](../design/shores-art.md) |
| How does the surge affect the road to Highweir? | [DD-021 · Selka](../requirements/DD-021-selka.md) · [Quest guide](../design/selka.md) |
| Who can operate the next lever? | [DD-022 · River wards](../requirements/DD-022-sluices.md) |
| How can I see the sky above the city? | [DD-023 · Camera](../requirements/DD-023-sky.md) |
| What changes below the waterline? | [DD-024 · Motion and materials](../requirements/DD-024-river-motion.md) |
| How do I cross the gorge safely? | [DD-025 · Dhoram](../requirements/DD-025-dhoram.md) |
| Who answers the second note? | [DD-026 · Resonance](../requirements/DD-026-resonance.md) |
| What can a game rule import? | [DD-027 · Repository and guide](../requirements/DD-027-repository.md) |
| Which actors and armor appear in the forge? | [DD-028 · Existing cast](../requirements/DD-028-foundry.md) |
| How do I reach Stillglass? | [DD-029 · Lethra](../requirements/DD-029-lethra.md) · [Quest guide](../design/lethra.md) |
| Can I read the charts outside an eclipse? | [DD-030 · The missing hour](../requirements/DD-030-eclipse.md) |
| Who closes the west shutter? | [DD-031 · Totality](../requirements/DD-031-totality.md) |
| What changes in faces, equipment and motion? | [DD-032 · Lunar cast](../requirements/DD-032-lunar-cast.md) |
| Which voyages follow Lethra? | [DD-033 · New Horizons](../requirements/DD-033-new-horizons.md) |
| How can I practise either role? | [DD-034 · Sky trials](../requirements/DD-034-sky-trials.md) |
| Why does a passing cloud soften my shadow? | [DD-035 · Moving sky](../requirements/DD-035-moving-sky.md) |
| How does Inara return in a second encounter? | [DD-036 · Returning guard](../requirements/DD-036-returning-guard.md) |
| Where does the kite ferry land and when can I fly? | [DD-037 · Crossing Avara](../requirements/DD-037-avara.md) |
| What does the loom remember? | [DD-038 · City puzzles](../requirements/DD-038-loom.md) |
| How can two mages answer the same bell? | [DD-039 · Windward](../requirements/DD-039-windward.md) |
| How do terrain and animation respond to the wind? | [DD-040 · The steppe and cast](../requirements/DD-040-steppe.md) |
| Where can I cross the flooded streets? | [DD-041 · Mireth](../requirements/DD-041-mireth.md) |
| When can I open the silver pear? | [DD-042 · Orchard](../requirements/DD-042-orchard.md) |
| Who answers each cue? | [DD-043 · Reflections](../requirements/DD-043-reflections.md) |
| How do I recognise the returning cast? | [DD-044 · Silver](../requirements/DD-044-silver.md) |
| When do stars strike the high road? | [DD-045 · Othrys](../requirements/DD-045-othrys.md) |
| What survives a return to Halion? | [DD-046 · Scale and chart](../requirements/DD-046-scale.md) |
| Which player can turn the die? | [DD-047 · Forge and axle](../requirements/DD-047-axle.md) |
| What makes a gaze convincing? | [DD-048 · Existing cast](../requirements/DD-048-gaze.md) |
| Why does a walk look uneven at 60 fps? | [DD-049 · Smooth the spaces between updates](../requirements/DD-049-motion.md) |
| How much resolution fits a phone or a Mac? | [DD-050 · Fit the screen without losing control](../requirements/DD-050-displays.md) |
| Which passes can share a shadow map? | [DD-051 · Keep the light and combat cues readable](../requirements/DD-051-lights.md) |
| Which files survive a repeat visit? | [DD-052 · Reuse assets across visits](../requirements/DD-052-bundles.md) |
| How do gestures and the frame report work? | [DD-053 · Keep movement and feedback consistent](../requirements/DD-053-handling.md) |
| What gets prepared before entry? | [DD-054 · Prepare the next scene during exploration](../requirements/DD-054-streaming.md) |
| How can players control the GPU budget? | [DD-055 · Keep player control of rendering detail](../requirements/DD-055-detail.md) |
| How do saves and account identity interact? | [DD-056 · Keep four mages under one identity](../requirements/DD-056-characters.md) |
| How do I practise and avoid a low arrow? | [DD-057 · Offer an optional in-world guide and timed jumps](../requirements/DD-057-first-steps.md) |
| Which players can exchange damage? | [DD-058 · Fight by consent and train in the Cinder Ring](../requirements/DD-058-duels.md) |
| Keep loading responsive through the first visible frame | [DD-059](../requirements/DD-059-arrival.md) |
| Prepare a city or dungeon before crossing its gates | [DD-060](../requirements/DD-060-crossings.md) |
| Choose English or Czech per device | [DD-061](../requirements/DD-061-languages.md) |
| Keep shared identity and game data independent of language | [DD-062](../requirements/DD-062-words.md) |
| Parry one direct spell and time a counterattack | [DD-063](../requirements/DD-063-counterplay.md) |
| Keep castle ownership and persistence consistent | [DD-064](../requirements/DD-064-clan-save.md) |
| Preserve loot across large roster checkpoints | [DD-065](../requirements/DD-065-dormant-loot.md) |
| Recover an account with an offline code | [DD-066](../requirements/DD-066-offline-recovery.md) |
| Prepare the returning character and recover texture uploads | [DD-067](../requirements/DD-067-return-loading.md) |
| Animate a reviewed GLB alongside a procedural mage | [DD-068](../requirements/DD-068-prism.md) |
| Understand the same world on different clients | [DD-069](../requirements/DD-069-return-client.md) |
| Keep controls responsive under load | [DD-070](../requirements/DD-070-responsiveness.md) |
| Keep the local mage readable on mobile Low | [DD-071](../requirements/DD-071-hero-detail.md) |
| Separate puddles from river currents | [DD-072](../requirements/DD-072-puddles.md) |
| Balance patrols, packs and rift waves | [DD-073](../requirements/DD-073-field-combat.md) |
| Follow the mage through trees, granite and ruins | [DD-074](../requirements/DD-074-tree-sightlines.md) |
| Hold rewards until the save succeeds | [DD-075](../requirements/DD-075-progress.md) |
| Check a stalled realm and verify backups | [DD-076](../requirements/DD-076-realm-ops.md) |

Use the [development guide](../workflow.md) for a change, the [architecture](../design/architecture.md) for boundaries and the [test record](../evidence/hour-without-stars.md) for release decisions.
