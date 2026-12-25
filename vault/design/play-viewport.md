---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keeping the stick reachable on a magnified page · 0.34.5

[DD-003](../requirements/DD-003-controls.md) protects movement and spell input. [DD-050](../requirements/DD-050-displays.md) keeps the chosen drawing resolution independent from the controls. Both matter when the browser shows only part of the layout.

## Which zoom changed?

* Pinching with two fingers on the world changes the distance of the in-game camera. The two moving contacts belong to the camera. A separate finger can still steer. In this case the joystick stays in its corner.
* Browser magnification can move the lower edge of the page outside the visible window. The canvas, labels and stick still exist at their old coordinates. A window resize handler alone can miss this. The aim ray must use the same coordinate system as the camera.
* The adaptive renderer changes how many pixels are drawn into the canvas. It leaves CSS placement and the input transform alone. The iPad regression keeps a fixed buffer while the page zooms.

## Keeping the world, controls and touch points together

The [viewport adapter](../../src/client/play-viewport.js) listens for visual viewport resize and scroll, window resize and scroll, orientation, focus and page restoration. It coalesces events into one animation callback. On arrival and a manual reset, the game can also synchronize immediately. A regular keyboard-only resize at normal page scale does not enable compensation.

When the browser magnifies the page, take the smaller of visible width divided by layout width and visible height divided by layout height. Cap at one and centre the result in the visible area. Use page offsets for the translation because [the game surface](../../src/client/styles/base.css) is absolutely positioned. The world, labels, controls and active session overlay receive one transform. The sign-in screen stays independent. The layout, render dimensions and spell button ordering stay unchanged.

For example, a 1366 × 1024 page at 2× may show only 683 × 512 layout pixels. The game presents itself there at half scale. Browser magnification brings the controls back to their normal apparent size. The browser's own zoom setting does not change.

The [controls](../../src/client/controls.js) read the transformed rectangle once on demand after a change. Subtract the client-space origin and multiply by the ratio of the original size to the displayed size. Apply that conversion to aim, orbit and pinch. The stick already measures against its own client rectangle and must avoid a second conversion. With no transform the original pointer event passes through unchanged.

## Recovery and exceptions

* While playing, reserve Safari gesture events and multi-contact touch movement on the play surface for the game. Keep single-finger scrolling and text entry available in panels. Never set a global maximum scale or disable zoom across the site.
* If the fitted surface moves or changes size with active fingers, clear the old gesture, stick and held commands and send the existing stop notification. A late release cannot become a ground tap. Start moving again with a fresh press. Merely moving a camera finger leaves the stick active.
* An iPad can report a fine primary pointer with a trackpad. Keep the movement stick available on [recognized touch devices](../../src/client/mobile-runtime.js). The existing gamepad and cinematic rules still apply.
* **Menu → Restore camera and controls** closes the panel, clears stale input, refits the display and resets heading, pitch, obstruction history and camera distance. The [view](../../src/render/view.js) remembers its original zoom even if the automatic quality tier changed. Keep the current landscape or overhead mode, custom spell layout, save and session. The compass keeps its existing narrower function.
* The game cannot observe magnification applied by the operating system outside the page. A physical iPad check is still needed for browser chrome, split-screen changes, keyboard dismissal and switching apps.

Use the [geometry and event tests](../../tests/play-viewport.test.js), [input tests](../../tests/controls-input.test.js) and [browser reproduction](../../tests/viewport-browser.mjs). See the [paired results](../evidence/viewport-0345.md).
