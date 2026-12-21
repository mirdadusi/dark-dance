---
type: project
status: active
categories: [Realm, Combat, Art, Engineering]
tags: [dark-dance, sdd, bdd, tdd]
---

# Dark Dance

Open the repository root in VS Code. In **Vaultbench → Projects → Dark Dance**, expand a requirement to follow its design, implementation and verification. Use **Connections** on a source file to trace a change back to its requirements.

**Iron Vigil · 0.15.0** has ten executable examples across the six requirements. To run one, open its Markdown file and choose **Terminal → Run Task → Dark Dance · Run open requirement**.

**Capacity decision.** DD-006 remains open. Keep admission at 200. In the [encrypted host test](../evidence/iron-vigil.md), 1,000 active players received as few as 2.58 updates per second. The target is eight.

| Question | Specification |
| --- | --- |
| Does combat keep real time during server stalls? | [DD-001 · Realm clock](../requirements/DD-001-clock.md) |
| What state can each player see? | [DD-002 · Private and shared frames](../requirements/DD-002-frames.md) |
| When does a client send movement? | [DD-003 · Responsive controls](../requirements/DD-003-controls.md) |
| What happens to an interrupted attack? | [DD-004 · Strike continuity](../requirements/DD-004-combat.md) |
| Can a mage inspect equipment from the side? | [DD-005 · Face and armor inspection](../requirements/DD-005-gear.md) |
| When is the host ready for 1,000 players? | [DD-006 · Sustained active population](../requirements/DD-006-capacity.md) |

Use the [development guide](../workflow.md) for a change, the [architecture](../design/architecture.md) for boundaries and the [test record](../evidence/iron-vigil.md) for release decisions.
