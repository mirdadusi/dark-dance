---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keeping the stick reachable on a magnified page · 0.34.6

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

## Returning from a suspended tab

The original iPad Pro reporter confirmed on 26 December 2026 that the zoom lockout had disappeared. Keep the movement and tab restoration checks. That report covers the original symptom only.

The browser can restore a different visible area without reporting a resize or focus change. The 0.34.5 adapter kept the old transform and aim rectangle in a replay where the only signal was a return to visibility. At 2× magnification, the first aim after a 300 by 196 pixel pan was off by 600 by 392 layout pixels.

* On `pagehide`, the controls release movement, held spells and the camera even if no blur or pointer release arrived. While the document is hidden, gameplay ignores new presses. A late release cannot restart an old gesture.
* The [game loop](../../src/main.js) still saves the game on hide and pauses solo play on loss of visibility. The online world continues. The existing [control channel](../../src/net/control-channel.js) coalesces duplicate neutral movement samples if blur and hide both arrive.
* When the document becomes visible, the adapter immediately refits the play surface and clears the cached rectangle. This also applies to the pause menu. The next aim reads the updated rectangle. No polling runs while hidden. A solo player can press Resume and move again with a fresh touch.
* In the Chromium history test, lifting the original thumb delivered `pointerup` and `touchend` to the stick, then a browser-generated click to the menu backdrop. The click dismissed the pause menu. The controls now cancel the default action of a touch ending on the covered play surface while a panel is open. The menu sits outside that surface, so a fresh tap can still activate a button. Chat remains usable during play.

The [tablet test](../../tests/viewport-browser.mjs) holds the stick during a page restoration replay and checks the pause menu before and after releasing the stick in a separate suspension test. Chromium changes focus across two tabs. Headless Chromium can keep both visible, so the test also enables the browser's back/forward cache, navigates away and checks that the original document reports hidden, freeze, resume and visible on return. Desktop WebKit replays a hidden document, a silent pan and a return to visibility. Both paths verify fresh movement, rotation and casting. A physical app switch on iPadOS still needs the [device procedure](../guide/frame-time.md#reproduce-the-ipad-movement-report).

## Recovery and exceptions

* While playing, reserve Safari gesture events and multi-contact touch movement on the play surface for the game. Keep single-finger scrolling and text entry available in panels. Never set a global maximum scale or disable zoom across the site.
* If the fitted surface moves or changes size with active fingers, clear the old gesture, stick and held commands and send the existing stop notification. A late release cannot become a ground tap. Start moving again with a fresh press. Merely moving a camera finger leaves the stick active.
* An iPad can report a fine primary pointer with a trackpad. Keep the movement stick available on [recognized touch devices](../../src/client/mobile-runtime.js). The existing gamepad and cinematic rules still apply.
* **Menu → Restore camera and controls** closes the panel, clears stale input, refits the display and resets heading, pitch, obstruction history and camera distance. The [view](../../src/render/view.js) remembers its original zoom even if the automatic quality tier changed. Keep the current landscape or overhead mode, custom spell layout, save and session. The compass keeps its existing narrower function.
* The game cannot observe magnification applied by the operating system outside the page. A physical iPad check is still needed for browser chrome, split-screen changes, keyboard dismissal and switching apps.

Use the [geometry and event tests](../../tests/play-viewport.test.js), [input tests](../../tests/controls-input.test.js) and [browser reproduction](../../tests/viewport-browser.mjs). See the [original zoom results](../evidence/viewport-0345.md).
