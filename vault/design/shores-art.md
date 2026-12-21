---
type: decision
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Visual acceptance · The Far Shores

[DD-020](../requirements/DD-020-combat-detail.md) keeps the existing six appearances. Review the [rendered models](../../previews/shores-mages.jpg) alongside the [material study](../../previews/shores-armor.jpg). Studio lighting in the comparison sheets makes defects easier to see. Confirm them under the in-game lighting before signing off.

## Faces and armor

- Inspect a human, graphite dark elf and dwarf from both sides in each of the two existing appearances. Check the cornea at the lid margin, pupil seam, catchlight and the transition from eyebrow to temple. Switch to a distant view. The silhouette, ear attachment, gaze and iris size should remain recognizable.
- Under forge and dawn light the dark elf should retain a grey skin base, gold eyes and pale groom. Check hair at the crown and where the ears meet the circlet. Inspect copper dwarf braids where they pass the collar. Dye the school garment and confirm the skin and lashes hold their color.
- Rotate a forged suit under raking light. Wear marks should follow a plate rim and mail should stay within fabric panels. Change the weapon with the same armor equipped. The staff must retain the selected finish as it returns to rest. Compare a second mage with the same gear while casting. Shared materials must stay independent of either spell tint.

## Motion and creature surfaces

[View a cast](../../previews/shores-casting.jpg) by selecting the final portrait in **Pause → Combat Codex**. The study takes a snapshot of worn levels, visible upgrades and the selected spell hue. It has a local clock. A locked spell can be inspected without unlocking it. Half speed changes the animation sample time only. The game continues online while a panel is open.

| Subject | Inspect the preparation, contact and recovery |
| --- | --- |
| Arc Bolt and Fireball | Watch the guiding wrist and the hand gripping the staff. The larger cast should shift weight from the rear boot before release. Rotate through the silhouette to check for a passing elbow or staff across the face. |
| Frost Nova, Blink and Tempest | Compare the low sweep, compressed stance and high two-arm reach. Keep the end of the raised staff in frame. Check each tint at release and the return to weapon light. |
| Knight, wraith and archer | Alternate sword attack sides. Keep the target in sight during a retreat and wing-driven dive. Freeze a drawn bow before release and check for a stray arrow. |
| Hadrun and Mirror Hound | Watch the shadow below the jaw, muzzle and horn roots. Turn the head independently from the spine. Fur must follow the shoulders without sliding when the tail swings. Check the six eyes on Hadrun. |
| Hollow Cantor and Rimebound Guard | Keep the jaw hinge attached to the skull through a chord. Check teeth, visor gaps, horn collars, fur and steel edges against the sky. |

## Ownership and limits

Keep the [existing skeleton boundary](ADR-002-rigs.md). [Choreography](../../src/render/motion/choreography.js) drives the arm targets. [Actor assembly](../../src/render/actors/actors.js) binds the poses and equipment. [Creature anatomy](../../src/render/actors/beast-anatomy.js) binds fur and muzzle detail into the existing mesh. [Studio framing](../../src/render/conversation.js) reuses the portrait renderer across the Codex, Atlas, appearance editor and dialogue. Keep the interactive rotation control in [one module](../../src/client/codex/study-controls.js). A rehearsal should release the previous encounter rig when switching bosses. No new socket fields or account migrations are required.

The [creature sheet](../../previews/shores-monsters.jpg) and faces show **stylized real-time models**. Photographic realism remains a target. Eyelids, sculpted hair locks, layered fur and the transition from skin to fabric remain visible limitations. For a future pass, measure skin shading in neutral daylight, inspect deformations in profile, and compare GPU frame time with multiple equipped mages on physical handheld devices. Keep the current detail thresholds until those measurements exist.

The [landscape triptych](../../public/assets/far-shores.webp) illustrates the proposed climate and architecture. [Artwork provenance](../../ARTWORK.md) separates the generated environment art from the engine captures.
