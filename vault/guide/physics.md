---
type: note
project: '[[vault/projects/dark-dance]]'
area: Engineering
status: active
---

# Physics you can predict with a pencil

[Guide](start.md) · [Bridge lab](../../tools/learning-lab.html) · [World building](environment.md)

In this game you control a point on a horizontal plane with a radius for collision. The renderer puts a three-dimensional body over that point. The point can reach the next floor through an entrance. Gravity, momentum, rigid-body stacking and ragdoll collisions are outside this model. A swinging bell can look heavy while a timed region on the floor decides who it hits.

## 1. Three coordinates, several frames of reference

**World space** gives every place a shared address. X increases east, Y increases up and Z increases south. Coordinates use metres. A station in the [Hanging Choir](../../src/expeditions/dhoram/dhoram-plan.js) can have X = 5494 and Z = −32. The Choir centre is at X = 5500. Subtract that origin and the station is six metres west. A floor with a different centre can reuse local positions. Sending an unconverted local coordinate would move this mage into another part of the world.

**Model space** puts a mesh near its own origin. **Parent space** is where the mesh is positioned relative to its immediate parent. **View space** moves everything relative to a camera. **Screen space** measures the resulting image in pixels. Move the camera around the lab. Its pixels change and its world coordinates stay the same. In the south span lab, the first bridge is centred at world Z = 170. The diagram subtracts 170 from every Z before drawing.

**Try it.** Stand at (5200, 170) and head to (5206, 162). Subtract start from target to get (6, −8). The distance is √(6² + 8²) = 10. Divide by 10 for the direction (0.6, −0.8). Multiplying by metres per second gives velocity. Multiplying velocity by seconds gives displacement. The value 0.6 alone has no units.

## 2. A moving tick

[relative](../../src/render/camera.js) rotates a screen command around the vertical axis. It uses radians, so a quarter turn is π/2. For a command (x, z) and yaw θ it returns

```text
east  = x cos θ − z sin θ
south = x sin θ + z cos θ
```

With yaw zero, pressing forward means (0, −1). With yaw π/2 the same input gives (1, 0), east. A monster's facing elsewhere can use a model convention with +Z forward. Check the actual sine and cosine signs before reusing a facing formula as a camera control.

In [tickPlayer](../../src/core/sim.js), the two input components are checked for finite numbers and clamped to ±1. The scale is `speed * dt / max(1, hypot(x,z))`. The denominator preserves a lightly tilted stick while preventing diagonal acceleration. On an ordinary dry path [movement speed](../../src/expeditions/expedition-state.js) resolves to 5.8 m/s. Over 50 ms a full input covers 0.29 m. A diagonal (1, −1) gives approximately (0.205, −0.205) m. A half stick produces 0.145 m. Selka's flooded ground can reduce speed to 3.4 m/s.

[step](../../src/core/sim.js) accepts seconds. A full host interval of 0.05 is split into **two** 0.025 substeps. It limits a call to one second and calculates the substep count as `ceil(min(dt, 1) * 30)`. Invalid or non-positive intervals return no events. With no players the step exits immediately. Persistent room clock handling has its own [schedule](../../src/server/realm-clock.js). The first substep consumes one-shot actions. The simulation still moves the player on the second.

| Order in a substep | Consequence |
| --- | --- |
| Advance time | All decisions in that substep see the same world time |
| Update mages and casts | Targets still have their pre-enemy-movement positions |
| Handle public pickup and build the nearby-player index as needed | Indexing can use settled mage positions |
| Move enemies | Projectiles can query the resulting enemy positions |
| Advance bolts and other systems | A bolt can expire or hit even before the next image appears |

**Clock crossing.** A simulation that jumps from 71.98 to 72.005 never equals 72. [tickDhoram](../../src/expeditions/dhoram/dhoram.js) tests whether the deadline is inside the step with an exclusive previous endpoint and an inclusive current endpoint. Each flash is eight seconds from the next within the active part of the cycle. Test a tick ending exactly on the deadline, one straddling it and one immediately after. The last must not deal a second hit.

## 3. Collision, sliding and grounding

Open [land.js](../../src/world/land.js) at `buildGrid`, `obstacle`, `walkable` and `clearShot`. Each answers a different question.

- **Broad phase.** Divide the map into four-metre cells and register a blocker in every cell its expanded footprint touches. A movement query can examine a small bucket. Forest blockers are loaded by nearby twelve-metre sectors. This saves an exhaustive scan of distant cities and trees.
- **Narrow phase.** For a column, compare squared distance to the square of its radius plus the actor radius, 0.3. Squared distances preserve ordering and avoid taking square roots. For a rectangular footprint, first clamp the candidate point to its closest point in the box. The remaining distance rounds the corners.
- **Response.** In `move`, push a blocked trial position outward along its contact normal. Repeat up to four times because correcting one overlap can push the mage into another. A tiny clearance prevents immediate recontact. For room boundaries the code can accept one axis when both together fail. Enemies also get a lateral correction when charging straight into an obstacle.
- **Grounding.** [Height](../../src/world/terrain.js) gives the support surface. A mesh resting on a visually convincing staircase needs a matching numeric slope. An arch is traversable when its posts block the sides and leave the centre open. A decorative canopy can be overhead with no walking obstruction.

**Worked collision.** A column of radius 0.7 centred at (0, 0) receives a trial centre at (0.48, 0.64). The distance is 0.8, under 1.0. The unit outward normal is (0.6, 0.8). Ignoring the tiny clearance, the corrected point is (0.6, 0.8). Trying to pass near a corner can therefore slide you along it. This is a geometric correction, with no simulation of surface friction or elastic bounce.

## 4. Finding a path and moving along it

[paths.js](../../src/world/paths.js) has three layers. `pathTo` selects a coarse road or local search. `localPath` finds walkable points. `followGuide` steers toward them. A route is a suggestion which can be interrupted at any moment.

1. For a distant Dhoram destination, join the central road, use the straight spine and search locally again near the exit. The Veyra departure uses explicit bends to avoid the camp. The pathfinder cannot infer a moving enemy's intent from solid scenery.
2. Within a local search, try eligible straight paths first. Otherwise start a half-metre lattice at the actor. Check four neighbors, the walkable endpoint and the midpoint between cells. A first-in, first-out queue expands one ring per distance. This is breadth-first search. It finds a shortest grid path under these uniform costs. It does not guarantee a shortest continuous route.
3. Store the predecessor of each visited cell in a typed array. Walk backwards from a point inside the target radius. Skip grid points when the segment remains clear at roughly 0.15 m intervals. Leave enough bends to pass the real pillars.
4. Slow near a turn. Within 0.24 m, discard that waypoint. After 1.5 seconds without progress, try a fresh path once. Stop on death, combat or changed room. The guide uses **milliseconds** for progress. The simulation uses **seconds**.

The search needs O(V + E) operations for visited cells and neighbor edges before path simplification. With four neighbors this scales with the visited grid. The two integer buffers allocate for the whole bounded grid. Halving the cell width in both dimensions for a fixed area would roughly quadruple the number of cells. Split very long trips before increasing the grid.

## 5. Camera and aim

[The camera rig](../../src/render/camera.js) keeps yaw wrapped with `atan2(sin θ, cos θ)`. Pitch controls the sightline. As the user looks up, the physical camera can stop descending while the lens continues upward. [Clearance](../../src/render/lens-clearance.js) shortens the boom near buildings. A new wall needs a camera check as well as a movement check. Test entering a narrow lane, approaching a doorway from the side, backing out, then looking up.

**Pointing a spell.** A click produces a ray with an origin and direction. For distance d, sample `origin + direction * d`. [terrainAim](../../src/render/camera.js) advances in 0.5 m steps to 50 m looking for the first place the ray goes below the surface. Seven interval halvings refine a detected crossing to about 0.004 m along the ray. A sky ray without an intersection uses the hero's facing and lateral deflection. Spell range is still enforced during casting. A behind-the-camera target at the zenith would feel particularly wrong.

**Projectile contacts.** An Arc Bolt travels 26 m/s. At the maximum substep of 1/30 s it moves about 0.867 m. `tickBolt` checks the segment for terrain obstructions. [battle-grid.js](../../src/core/battle-grid.js) can narrow the actor list before exact tests. A grid is valid only while its actors are stationary. If summons replace the list or change its size, the lookup falls back to the full array. Preserving candidate order matters for ties. A wall test and a hit radius solve separate problems.

## Exercises

- In the [lab](start.md), try an eastward walk while facing north, then rotate the camera and move forward. Watch world X increase in both cases. What happens after a right-angle turn if you already chose automatic shelter?
- In [camera tests](../../tests/camera.test.js), compare the lens in an unobstructed field and against a wall. Read [sky tests](../../tests/sky.test.js) for the high angles.
- Run `node --test tests/combat-index.test.js tests/dhoram.test.js tests/camera.test.js tests/sky.test.js`. For a failing path log the room, start, target, first blocked midpoint and candidate radius. Avoid printing a whole world for every substep.
