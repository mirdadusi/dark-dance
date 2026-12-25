---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Which character transforms can we skip? · 0.34.1

[DD-050](../requirements/DD-050-displays.md) protects the selected image quality. [DD-051](../requirements/DD-051-lights.md) protects shadows and attack cues. The server still owns movement, collision, aggro, hit timing and rewards. The new decision applies only to rendering on the device.

A rig is a hierarchy of joints. The animation step bends each joint relative to its parent. A second step computes its position in the world by multiplying the transforms down the hierarchy. That second step can be expensive in a town. A hand on a concealed character still needs to finish a cast on time, and its staff may be the source of a visible projectile.

## Follow one frame

1. [The view](../../src/render/view.js) updates the camera and applies weather to the directional light. On a shadow refresh it updates the light, its target and its shadow volume before testing visibility. A cached depth map keeps the matrix used when it was drawn.
2. [Architecture](../../src/render/world/architecture.js) attaches the current district and resolves the wall between the camera and the mage. Only now can [the visibility test](../../src/render/actor-visibility.js) decide whether a wall is solid this frame. [Masonry batches](scenery-visibility.md) apply their own camera and light test.
3. [Street performers](../../src/render/world/city.js) keep their old schedules, staging rules, turning, work poses and reactions. A concealed rig can leave the scene graph while remaining available to the schedule. A visible one rejoins it before the matrix walk. Those at least 12 m away already had shadow casting disabled. Preserve that rule.
4. For active characters keep interpolation, clothing, hit reactions, equipment, spell effects, warning positions and projected HUD positions current. The local mage, duel opponent, hovered target, dying or airborne characters, wardens, hunts, frozen targets and active wind-ups bypass the new character rejection. Projectiles can still read a weapon socket directly. The ground warning, compass bearing and target ring remain separate from the rig.
5. The scene walks visible roots. The original hero detail, distant clothing and 3 m hysteresis stay in place. The lower-detail remote outfit still starts beyond 12 m on mobile Low and 21 m elsewhere. The check uses distance to the camera. It never substitutes a lighter face for the local player. A projected ally still counts towards crowding before an offscreen label skips text measurement.

## Keep a late caster ready

The character's color pass and its depth pass use different shader programs. The depth program decides how far each point is from the light. The older [loading sequence](../../src/render/shadow-programs.js) released every temporary material immediately after the first real draw. If a character had been outside the light, its depth variant could lose the last reference. Entering the light several seconds later linked that program again on the active frame.

After a successful first draw, [the view](../../src/render/view.js) keeps only untextured, non-alpha-tested skinned depth materials, keyed by side. Three.js has three face orientations, so there are at most three such owners per renderer. The map contains no meshes, bone hierarchies or source materials. When a new warm-up replaces an entry it disposes the previous owner. Disabling shadows clears the map. Cancellation and failed first draws dispose all temporary materials. The Low preset with shadows disabled creates none. The [loading tests](../../tests/loading.test.js) check both retained and released materials. The [timed street route](../../tests/visibility-browser.mjs) counts new program links after the warm-up lap without querying the driver.

## The conservative test

A sphere encloses the rig about a point one metre above the root. The current radii are 3.2 m for residents, 4.5 m for ordinary enemies and 5.5 m for remote mages with staff and glows. Keep the rig if it can cast into an active light pass. Otherwise reject it when its whole sphere misses the camera's viewing volume. If the sphere touches the screen, require stronger evidence to hide it.

Only real, axis-aligned stone or plaster boxes baked into exterior plots can provide that evidence. Each must be at least 4 m across both axes and 2.4 m tall. A detached group, blended or cutaway plot, wall clipped by the near plane, open doorway or sloped roof is ineligible. A 64 m distance cap limits the candidate search. Ignoring a potential wall can only retain extra work.

Imagine looking along the axis perpendicular to the wall. Let `q` be the sphere centre's depth on that axis, `u` its sideways offset from the eye, and `s` the slope from the eye to the left edge. The distance inside that edge is `(u − s × q) / sqrt(1 + s²)`. This distance and the three corresponding distances for the other edges must all exceed the radius. The whole sphere must lie beyond the face. The test insets the edges by 4 cm and keeps a 5 cm depth margin. A gap between buildings stays open because one face has to pass all four tests. The test uses no GPU readback.

When extending a model, check its largest staff, cape, aura, shadow, motion and scale before enabling this shortcut. Use the always-drawn path for an unbounded effect. [Camera and wall examples](../../tests/actor-visibility.test.js) check both camera directions, the near plane, cutaways, edge visibility and shadow exceptions. [The browser comparison](../../tests/visibility-browser.mjs) turns the player away from an incoming attack and compares both canvases. See [measurements and remaining risks](../evidence/visibility-0341.md).
