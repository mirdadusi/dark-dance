---
type: project
status: active
categories: [Realm, Combat, Art, World, Engineering]
tags: [dark-dance, sdd, bdd, tdd]
---

# Dark Dance

Open the repository root in VS Code. In **Vaultbench → Projects → Dark Dance**, expand a requirement to follow its design, implementation and verification. Use **Connections** on a source file to trace a change back to its requirements.

**The Second Sun · 0.18.0** has 28 executable examples across 14 requirements. See the [release checks](../evidence/second-sun.md). To run one, open its Markdown file and choose **Terminal → Run Task → Dark Dance · Run open requirement**.

Take the ferry to Eirn or the barge to Orsava. Open **World Map → Atlas** outdoors in the Vale for both routes and the [planned crossing to Norrveil](../design/continents.md).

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

Use the [development guide](../workflow.md) for a change, the [architecture](../design/architecture.md) for boundaries and the [test record](../evidence/second-sun.md) for release decisions.
