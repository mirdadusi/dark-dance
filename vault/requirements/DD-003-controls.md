---
id: DD-003
type: requirement
project: '[[vault/projects/velthrain]]'
area: Realm
status: active
---

# Responsive controls

Each control sample can issue a spell or menu command. Gentle steering can reuse the previous direction within the 300 ms server lease. A stopped stick must stop the mage immediately. A quiet player still receives world events.

## Acceptance criteria

```gherkin
Scenario: Stop and cast between movement renewals
  Given a mage running north
  When the stick drifts, stops and a spell is tapped
  Then the channel sends the stop and spell immediately and coalesces the drift

Scenario: An iPad browser magnifies the page during movement
  Given a tablet using a 1366 by 1024 game surface
  When the browser zooms to twice the size and pans away from the stick
  Then both thumb areas fit and a tap in the middle still aims at the middle

Scenario: A suspended tablet tab returns to a different visible area
  Given a tablet tab zoomed to twice its normal size
  When the browser pans while hidden and announces visibility alone
  Then the controls and the first aim use the returned area before the next frame
```

A browser scale change during play must release obsolete movement and held spells. Restore the complete play surface within the visible area without reducing the 3D drawing buffer. Game pinches still change camera distance. Changing orientation, returning to the tab or restoring the camera from the game menu must keep the touch layout, camera mode, character and session. Leave normal text entry and panel scrolling available.

On page hide, clear held input even if focus loss never arrives. Ignore gameplay presses while hidden. When the document becomes visible, use its current measurements immediately, including when a solo pause menu is open. Lifting a finger left on the stick must not dismiss the pause menu or activate a menu button. A fresh tap can resume play.

Open Settings from the title or pause menu by keyboard. Focus must enter the dialog and stay there through Tab and Shift+Tab, even at the ends. Hidden controls, collapsed report contents and the world behind the menu must be unreachable. Return from diagnostics to its button in Settings, then to the original Settings button where available. If a button has disappeared, focus the dialog. Preserve the existing rules for leaving a menu, including mandatory decisions after death or victory.

Space and Enter activate a focused HUD button. Movement with WASD or arrows releases button focus so the next Space can cast Blink. Pointer clicks must also leave gameplay shortcuts available. On touch devices the close control in the gateway, pause, Settings and diagnostics must measure at least 44 × 44 CSS pixels. Title sound must expose its on/off state to assistive technology.

## Decisions

[Keyboard, touch and menu focus](../design/menu-focus.md)

[Browser zoom and control recovery](../design/play-viewport.md)

[Design record](../design/ADR-001-realm.md)

## Implementation

[Menu focus](../../src/client/menu-focus.js) · [Touch targets](../../src/client/styles/panels.css)

[Visible area](../../src/client/play-viewport.js) · [Touch controls](../../src/client/controls.js) · [World and menu placement](../../src/client/styles/base.css) · [Camera reset](../../src/render/view.js)

[src/net/control-channel.js](../../src/net/control-channel.js) · [src/main.js](../../src/main.js) · [src/rooms.js](../../src/rooms.js)

## Verification

[Browser walkthrough for keyboard and touch](../../tests/accessibility-browser.mjs) · [Scope and limitations](../design/menu-focus.md#checking-this-change)

On 26 December 2026 the player who reported losing the movement stick after browser zoom confirmed the problem had disappeared on iPad Pro. Keep the [viewport regression](../../tests/viewport-browser.mjs) in future checks.

[Viewport steps](../../tests/viewport-steps.js) · [Geometry and events](../../tests/play-viewport.test.js) · [Tablet browser regression](../../tests/viewport-browser.mjs) · [0.34.5 results](../evidence/viewport-0345.md)

[Executable example](../../tests/behaviour.test.js) · [tests/traffic.test.js](../../tests/traffic.test.js) · [tests/gamepad-browser.mjs](../../tests/gamepad-browser.mjs)

[Iron Vigil test record](../evidence/iron-vigil.md)
