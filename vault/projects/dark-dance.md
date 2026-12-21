---
type: project
status: active
categories: [Realm, Combat, Art, World, Engineering]
tags: [dark-dance, sdd, bdd, tdd]
---

# Dark Dance

Open the repository root in VS Code. In **Vaultbench → Projects → Dark Dance**, expand a requirement to follow its design, implementation and verification. Use **Connections** on a source file to trace a change back to its requirements.

**Against the River · 0.21.0** has 54 executable examples across 24 requirements. See the [release checks](../evidence/against-the-river.md). To run one, open its Markdown file and choose **Terminal → Run Task → Dark Dance · Run open requirement**.

The ferry to Eirn, barge to Orsava and icebreaker to Norrveil are open. Find all three routes in **World Map → Atlas** outdoors in the Vale. For [Selka](../design/selka.md), take the ferry to Eirn and use the cutter in Gullwatch.

**Capacity.** Public admission stays at 200. Read the [0.16 host test](../evidence/drowned-horizon.md) for the measured ceiling and the first missed stage.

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

Use the [development guide](../workflow.md) for a change, the [architecture](../design/architecture.md) for boundaries and the [test record](../evidence/against-the-river.md) for release decisions.
