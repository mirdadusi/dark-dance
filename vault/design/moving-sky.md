---
type: decision
project: '[[vault/projects/velthrain]]'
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

## Preparing the sky and mist in 0.34.5

The sky, water, stained masonry and interior light shafts sample one [seeded texture](../../src/render/patina.js). Its 256 × 256 pixels contain four one-byte channels. Cloud density and speckles use different blends of smooth noise. Both include the same eight-pixel scale. Evaluate that scale once. Write the seeded values directly to a typed array in the original order.

The distance between sample points is a power of two from 2 through 64 pixels. Within a 16-pixel cell, a point three pixels from its edge has the same interpolation weight as a point 12 pixels into a 64-pixel cell. Prepare 64 weights in double precision and read them with an integer stride for each scale. If adding another spacing, check that it divides 64 and that the cell mask still works. The [map test](../../tests/lighting-work.test.js) checks the original RGBA bytes and reduced the measured number of weight evaluations from 917,504 to 64.

In the [weather renderer](../../src/render/weather.js) the mist shares a colour and a common opacity factor. Compute them once per bank. Each wisp still moves independently with its original drift, lift, distance fade and depth order. At the Vale start, Full weather used 112 colour interpolations per atmosphere update in 0.34.4 and 42 in 0.34.5. Light weather uses the first five of the same 15 layers. Minimal hides the bank. In a room without visible mist, hide the layers and skip their placement. Returning outdoors or restoring Full recomputes their positions from the current animation clock. Mireth's spore warning remains an independent dust layer. See [tier changes](../../tests/weather-quality.test.js) and [shadow timing](shadow-target.md).

On 25 December 2026, nine fresh Node 26.15.1 processes per version measured a median of 8.11 ms to build the map in 0.34.4 and 5.47 ms in 0.34.5 on an Apple M2 Pro. Run `node tests/lighting-profile.mjs /path/to/0.34.4` from the newer checkout with dependencies installed in both. The [replay](../../tests/lighting-profile.mjs) alternates revision order and checks the map digest on every trial. The first pair also compared 5,040 lighting and visible mist states in the Vale, Stillglass, Mireth and four interiors, including changes between weather settings. Both digests matched. The timings exclude module loading, GPU transfer and browser startup.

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

## The northern snow line

At Z = −98 one step used to replace every raindrop, change all the clouds, brighten the water and quiet the rain sound at once. The same snap occurred along X = 6 on the eastern return. In 0.37.1 the [local forecast](../../src/world/climate.js) takes the smaller of the two inward distances, 6 − X and −98 − Z. Divide by 16, add one half, clamp to 0 through 1 and apply the cubic curve u²(3 − 2u). That last step flattens the ends so the transition starts and ends gently. It yields half snow at the old threshold and a full change over 16 metres. The label still picks the dominant side and remains localized.

The lowland front keeps its normal onset and decay. The cold part continues through changes to distant weather. Local snowfall in Norrveil and beyond the pass fades over the last five seconds before the blood moon and returns over five seconds after midnight. The blood moon schedule and damage stay on the original world clock. Forecasts for Mireth spores, Lethra eclipses, Dhoram lightning and Othrys starfall retain their own rules.

Use `weatherAmount(air, kind)` for a continuous signal. The [light calculation](../../src/render/sky-cycle.js), [fog range](../../src/render/vista.js), [bounce light](../../src/render/weather.js), [wind](../../src/render/world/wilds.js), [surface](../../src/render/realm.js) and [water audio](../../src/main.js) all read the same weights. A clear sky can blend into snow with no rain. A storm flash scales with the remaining storm. A teleport evaluates its destination immediately. There is no client history, extra save field or network message.

The [particle shader](../../src/render/world/squall.js) reuses the 5,200 world-space seeds. At equal weights, 4,000 rain drops and 4,370 flakes become 4,185 instances in total. Storm and snow give 4,785. Density scales the count after mixing. Minimal still submits zero. A stable rank from the instance number chooses rain or snow. Each sprite fades out before switching trajectory, then fades back in. The renderer keeps one material and one draw. Separate storm and snow velocities prevent a gust from redirecting every falling flake. The screen test checks draw count and continuity. It cannot measure GPU time on an Android device.

Run `node --test tests/weather-quality.test.js` and `node tests/weather-browser.mjs`. For WebKit, set `WEBKIT_BIN` to an installed Playwright WebKit launcher. [Measured differences and limits](../evidence/polish-0371.md) include the previous renderer and both screen layouts.
