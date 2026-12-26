---
type: decision
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Keyboard and touch navigation · 0.37.2

[DD-003](../requirements/DD-003-controls.md) covers controls. [DD-061](../requirements/DD-061-languages.md) covers English and Czech labels.

## What happens when a player opens Settings?

The client uses one dialog for many screens. [The menu renderer](../../src/main.js) replaces its contents whenever the menu changes. Previously, a keyboard user could open Settings, lose focus and reach the hidden game controls behind the dialog. Only the title was inert. A focused spellbook button could also lose Space to Blink.

1. Before replacing the old screen, [the focus helper](../../src/client/menu-focus.js) remembers the launching button on the permanent title or game surface. It keeps only a control ID or command for rebuilt panels. The temporary navigation state belongs to this page and clears on close. It contains no field values, passwords or detached account forms.
2. Both the HUD and title become inert while a menu is open. The dialog receives focus after rendering and has its name from the translated heading. The sign-in response can focus a field on desktop only while the dialog itself still holds focus. A touch user can choose when to open the software keyboard.
3. Tab and Shift+Tab traverse controls in document order and wrap inside the dialog. Compute this list on the keystroke so newly enabled controls and expanded details participate immediately. Closed details can still report geometry for their descendants, so the helper explicitly excludes them. Keep summary controls reachable. The regular frame loop never scans the menu for focus targets.
4. On return, resolve the remembered command against the new controls. Focus it if still usable, otherwise focus the dialog. Closing the final menu makes the title and game surfaces available again. A keyboard launcher receives focus if still present and visible. The current menu still decides whether Escape may leave it.

[Input handling](../../src/client/controls.js) leaves Space and Enter to the focused button. Walking or turning with WASD or arrows releases that focus. Pointer clicks release the HUD button after use. This keeps Blink and chat available during play. The gamepad retains its own [reader and menu navigation](../../src/client/gamepad.js), including a neutral sample after focus loss, page hiding or menu changes.

## Touch targets and language

The former 28 × 28 close button shrank to 23 × 23 on small screens. [Panel styles](../../src/client/styles/panels.css) give it a 44 × 44 CSS pixel target on coarse pointers in the gateway, pause, Settings and wide dialogs including diagnostics. Reserve space around the title. Dedicated map and character layouts keep their own geometry.

Use the [localized shell](../../src/client/language.js) for the name of the sound switch. Volume changes now set its pressed state alongside the icon, including changes made from Settings. For the map, use the existing translated count for carried Passage scrolls. For victory, show the localized journey label followed by its number. These presentation changes leave inventory, journey progression, server messages and saves untouched.

## Checking this change

On the previous UI the new test lost focus in Settings and found no pressed state on the sound control. A touch probe found a 28 × 28 close button. During development, checking collapsed diagnostics exposed a second failure where Tab stayed on the summary. Keep all four cases in the [browser walkthrough](../../tests/accessibility-browser.mjs).

Run `npm run build` and `npm run check:i18n`. Use the installed browsers on loopback. Run `node tests/accessibility-browser.mjs`, `node tests/languages-browser.mjs` and `node tests/viewport-browser.mjs` first in Chromium, then with `WEBKIT_BIN` set to the installed Playwright WebKit executable. Run `node tests/gamepad-browser.mjs` in Chromium. Its save inspection sends a synthetic page-hide event. Sample a released pad before a fresh movement so the result does not depend on frame timing.

The focused walkthrough exercises an English 1280 × 800 desktop and a Czech 1024 × 768 touch layout at default settings. It uses a local availability response and a solo world. The separate language test uses disposable loopback accounts. Both browser engines passed these routes and viewport recovery on the production build. WebKit replays viewport changes. The controller check uses synthetic Gamepad API input.

Still check VoiceOver, TalkBack, hardware keyboards, a real controller, narrow-screen titles and thumb reach on physical devices. Inspect a map away from a free waystone with a Passage scroll in the bag, then inspect a victory summary in both languages. These last two text paths have catalog checks only. The browser cases provide targeted coverage of controls and focus. They cannot establish general accessibility conformance.
