---
type: decision
project: '[[vault/projects/dark-dance]]'
area: Art
status: active
---

# Trace one cloud from sky to shadow

[DD-035 · Moving sky](../requirements/DD-035-moving-sky.md) · [DD-036 · Returning guard](../requirements/DD-036-returning-guard.md) · [Sky timelapse](../../previews/heavens-sky.mp4) · [Motion study](../../previews/heavens-motion.mp4)

Stand on the Stillglass causeway and look east. A dark cloud crosses the disc, the paving loses its hard highlight and the amber staff stays readable against the mountain. Turn around. The light on the paving must still come from the east.

## One frame

1. [Almanac](../../src/core/almanac.js) turns simulation seconds into a realm hour. A fresh world starts at 06:45. One day takes 720 seconds. The phase travels through π radians from 06:00 to 18:00. East is +X and north is −Z.
2. [Sky cycle](../../src/render/sky-cycle.js) rotates a unit direction on a tilted arc. During the night the opposite body lights the world. The direct contribution falls to zero near the horizon so changing bodies cannot flip a bright shadow. A [regional eclipse](../../src/world/climate.js) changes the light while the realm clock keeps ticking.
3. [View](../../src/render/view.js) shares that result with [weather](../../src/render/weather.js) and the [panorama](../../src/render/vista.js). To aim the outdoor light at the mage, add the direction times its distance to its target. A fixed world position makes the lighting on distant continents point back to the Vale. For broad reflections rotate the [environment](../../src/render/probe.js) around the vertical axis.
4. Each pixel of the [sky](../../src/render/sky-shader.js) starts with a ray. The field of view and aspect ratio describe its angle inside the camera. The orientation rotates it into the world. Distance between two unit directions gives a chord on a sphere. Use that distance to draw a round disc even near a screen edge. Translation is irrelevant at this distance. The nearer 3D mountains still show parallax.
5. The shader draws the body behind the cloud deck. Nearby samples towards the source model light entering thinner edges. A thicker patch hides the disc. Fog blends the distant view into the terrain. Outside, there is no separate screen of light beams. Interior light shafts keep their local direction.
6. [Water](../../src/render/world/water-sky.js) looks up the same cloud field along the reflected ray. Surface normals disturb that ray. The direct highlight still belongs to the light, so an obstruction can cast a shadow. This is a reduced sky reflection. It omits individual stars and a full second rendering of the world.

## Why sample a cloud twice?

The graphics processor knows the colour of the sky at every visible pixel. The CPU needs just one number for lighting, even when the sun is behind the camera. Reading pixels back on every frame can stall both processors.

[Cloud sampling](../../src/render/sky-clouds.js) provides a JavaScript and a shader version. Both intersect a ray with a curved deck, drift two scales of wind across it and sample four scales of the same tiled [noise](../../src/render/patina.js). The JavaScript version interpolates four neighbouring texels around each sample, including across the repeat seam. A texel is a pixel in a texture. Keep the half-texel offset, matrix multiplication order and density thresholds together when editing the two versions.

On a long-running realm, the wind may have advanced thousands of texture widths. A graphics processor working with 32-bit floats can lose fractions of a texel when adding such a large offset. In `windOffsets`, first calculate the total translation for each of the seven scales in JavaScript. Keep only the remainder after each whole texture repeat. The shader receives fourteen small numbers. Wrapping the original clock once would make the finer layers jump because each uses a different rotation and frequency.

The weather system blends direct sunlight with diffuse skylight. At a fixed elevation under fair weather a cloud with coverage 0.97 leaves roughly 5.5 percent of the direct beam. Diffuse skylight still reaches the armor and stone. Totality removes the beam completely. A storm can reduce it further before the cloud calculation. Lightning is a separate brief event.

## Reproduce the change

* Start with `node --test tests/heavens-light.test.js`. It checks actual light directions at the Vale and at a remote target, indoor lighting, water, aurora and lamp visibility.
* In [the executable example](../../tests/heavens-steps.js) sample clear weather at 55, 65 and 70 seconds. The calculated direct fraction changes from about 0.96 to 0.06 and back to 0.92. This is a controlled comparison. Regional weather can vary in ordinary play.
* Run `node tests/sky-light-browser.mjs` to compile the shader in Chrome. This diagnostic alone reads the GPU results back. It checks 412 samples within 0.03 coverage, including clocks advanced by a week, a month and a year, plus the relative brightness of clear sky, storm, transit and totality. Try changing one wind coefficient on only one side to see the comparison fail, then undo the experiment.
* Compare [the gap](../../previews/heavens-dawn.jpg), [the cloud](../../previews/heavens-clouds.jpg), [totality](../../previews/heavens-eclipse.jpg) and [moonrise](../../previews/heavens-night.jpg). On a phone, pitch up, rotate between landscape and portrait, then look back towards the horizon. Check both the disc and the shadows.

## Follow the light onto a character

* A sprite faces the camera. When a lamp is hidden between the viewer and the mage, hide its glow in the same step. [Masonry](../../src/render/world/masonry.js) does this for the lanterns. At rest the legendary staff has a physical amber setting. A casting pulse activates a separate glow attached to the hand via the staff tip. Inspect the [actor](../../src/render/actors/actors.js) and the extra local layer in [view](../../src/render/view.js) together.
* [Expression](../../src/render/motion/expression.js) and [eyes](../../src/render/actors/eyes.js) control attention and lid movement. Inspect the [portraits](../../previews/heavens-cast.jpg) at normal framing and at close range. The existing face topology, sculpted hair and eyelids remain visible in close-ups.
* Compare [plating](../../src/render/actors/plating.js) with [surface detail](../../src/render/actors/surface-detail.js). Check the highlight at a grazing angle and again in diffuse light. Move the shoulder to ensure the inlaid piece follows the same skeleton.
* [Abyss motion](../../src/render/motion/abyss-motion.js) and [paw stance](../../src/render/motion/paw-stance.js) vary the approach, weight transfer and recovery around a shared hit instant. Contact tests in [heavens-cast](../../tests/heavens-cast.test.js) step through the animation at multiple frame rates, transform the bones into model space and measure drift around impact. The game still decides hit timing in simulation.

The [new rehearsals](moving-heavens.md) select six existing wardens by floor. Inara has a specific set of Crucible poses in Dhoram. Her Othrys rehearsal uses her regular attack. Keep the score on the encounter so a shared model never silently imports another dungeon’s timing.
