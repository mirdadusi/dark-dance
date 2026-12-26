# Velthrain · Google Play review worksheet

Internal draft for `tech.inspaired.velthrain`. Android 0.32.0 (3200) loads an independently versioned game. For the 0.37.2 web candidate, compare the [policy](../../public/privacy.html) with the hosted game and server, including optional diagnostic uploads and the expiry of moderation reports. Recheck current declarations, provider arrangements and the final bundle before any submission. This worksheet records local review and historical decisions.

## Optional developer reports

[Google’s Data safety instructions](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) cover closed tests and code delivered in the developer-controlled WebView. A local preview alone stays on the device. A report that a player explicitly sends to the game operator counts as collection. The [User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en) also covers the in-app notice, purpose, retention and deletion.

On 23 December 2026 Play Console marked the updated disclosure as published. It covers optional Diagnostics for Analytics and adds Analytics to optional Other actions for gameplay mode and duration. Existing App interactions already included Analytics.

Before enabling `VELTHRAIN_DIAGNOSTICS=1` on any deployment, reconcile the current form in **Play Console → App content → Data safety** with the whole app. The following entries describe this feature only. Preserve existing declarations. Confirm changes with the account owner and ensure the published disclosure covers collection before switching on the intake.

| Question | Proposed answer for this feature |
|---|---|
| Data type | App info and performance → Diagnostics. Includes frame rate, graphics workload, menu timings, loading and gaps between world updates. |
| Collected | Yes when uploads are offered. Every report requires the player's affirmative choice. |
| Shared | No under the confirmed arrangement that the host processes data solely for the operator. Reassess if the provider uses it independently. |
| Ephemeral processing | No. Reports persist privately for up to 14 days with earlier capacity eviction. |
| Choice | Optional. A player can access the entire game without sending a report. |
| Purpose | Analytics, for diagnosing faults and improving performance. No advertising or profiling. |
| Related categories | Recheck App activity and the analytics purpose for play mode and duration in the app-wide form. The fixed categories accept no free text. The payload includes no crash log, stack trace, device identifier, account identifier or chat. Evaluate standard access logs separately. |

Use the [diagnostics guide](../../vault/guide/diagnostic-reports.md) to verify consent, the public policy in both languages and deletion by receipt. Retain the report directory outside backups. A submission goes to the operator. It does not submit feedback to Google or enroll a tester.

## Player resources

Miroslav Dusek operates the official service. Privacy requests go to [mirda.dusi@gmail.com](mailto:mirda.dusi@gmail.com).

- [Privacy policy in English](https://relax.inspaired.tech/velthrain/privacy.html) and [Czech](https://relax.inspaired.tech/velthrain/privacy.html#cs) share one [standalone HTML file](../../public/privacy.html). Both versions work without sign-in, scripts or graphics support.
- [Account deletion](https://relax.inspaired.tech/velthrain/?delete=1) requires the original mage name, current password and explicit confirmation. The in-game path is **Settings → Privacy & safety → Delete public account**. Private-party saves, exported files and local solo data have separate removal instructions in the policy.

## What crosses the device boundary

Google’s [Data safety instructions](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) include the game served through the developer-controlled WebView. Answer **yes** to collection. Evaluate the categories below for the whole app, including optional multiplayer.

| Feature | Observed behavior | Data safety review |
| --- | --- | --- |
| Launch and solo | The Android app loads the game over HTTPS from `relax.inspaired.tech`. The start screen fetches realm status. Solo progress, guide choices, language and graphics preferences and the last public account name stay in WebView local storage. | Internet access is required even for solo. Exclude data that only stays on the device. |
| Public accounts | The client sends a mage name and password over WSS. The server persists a login name, up to four mage names, one account ID, salt and password verifier. Other players see the mage name. | Review **User IDs** and **Name** for account management and app functionality. Include authentication handling in the privacy policy. |
| Optional account recovery | Players can request a one-time code while signed out. The host shows each new code once over WSS and saves only its digest. Resetting the password replaces both credentials. Players can copy the code to their clipboard. | Review account management and security purposes. Check replacement, failure and device storage with [the recovery browser test](../../tests/recovery-browser.mjs). No email is needed for recovery. |
| Online play | Server checkpoints hold characters, progress, equipment, clans, friend requests, blocks, listings and recent sales. Participants receive game state. | Review **Other actions** for gameplay, **Contacts** for the in-game social graph and **Other user-generated content** for clan names. No address book permission is requested. |
| World and clan chat | The server relays messages to eligible players. Clients and active server sessions keep up to 150 recent messages in memory. A report can save a delivered message for review. | Include **Other in-app messages** for app functionality. Account for retained reports when evaluating processing. |
| Reports and restrictions | The host stores a report ID, player IDs, time, reason and optional selected message. Cases expire after 30 days or earlier upon resolution or account deletion. Mutes and suspensions are separate. | Review moderation access, content, identifiers, retention and handling of appeals. |
| Private parties | The device remembers a party code and return token. The optional JSON backup carries both. Restore sends the parsed credentials. The host stores a token digest, party invitation and roster. | Review identifiers and account management. Treat exported credentials as private. |
| Hosting and abuse prevention | The server uses IP addresses in memory for connection and registration limits. Caddy access logs include IP, time, URL and browser or app information. URLs can contain party codes. The log rolls at 20 MB with up to five rotated files. | Include retained network data in the assessment even for solo launches. Review identifiers, service operation and security purposes, recipients and any use for location inference. Size-based rotation gives no fixed number of days. |
| Deletion and backups | A successful [deletion](../../src/server/account-deletion.js) removes the live account, every slot, social links, clan membership, listings, recent sales and reports involving the account. Restricted upgrade and rollback backups can retain earlier data. | Confirm who can access backups, when they are removed, how restored records are reconciled and how requests for separately hosted party data are handled. |
| Support email | A player can email the operator separately. The operator and mail providers process the sender address and correspondence. | Verify provider arrangements and retention. Keep correspondence separate from in-game registration and credential recovery. |

Source anchors include [Android networking and file selection](../android/GameActivity.java), [game storage](../../src/main.js), [chat UI](../../src/client/community.js), [account logic](../../src/server/citizens.js), [room traffic](../../src/rooms.js) and [persistent saves](../../src/server/party-store.js).

## Before submission

- [ ] Confirm provider roles, logging, backups, retention periods and transport security. Review each data type for purpose, required or optional status and third-party sharing. Reconcile host backups with the live deletion and moderation workflow.
- [ ] Follow [Google Play’s User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en). Check the deployed public policy without a login from outside the app. Link it in Play Console and verify that the [in-game notice](https://relax.inspaired.tech/velthrain/?privacy=1) opens both language versions in the external browser from the Android WebView. Test switching back to the app, the browser return link, the visible contact address and the deletion form.
- [ ] Retest [account and data deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) from Settings → Privacy & safety and the [web deletion page](https://relax.inspaired.tech/velthrain/?delete=1) on physical devices. Test ownership verification, linked social and marketplace records, private-party identities, backups and any disclosed exceptions. Signing out leaves server saves intact.
- [ ] Follow the [user-generated content policy](https://support.google.com/googleplay/android-developer/answer/9876937?hl=en). Test rules acceptance, name and chat filtering, public player and message reporting and blocking. Assign a reviewer to monitor the [owner queue](../../src/server/MODERATION.md) and handle appeals. Review private-party interactions separately.
- [ ] Provide dedicated [reviewer sign-in details](https://support.google.com/googleplay/android-developer/answer/15748846?hl=en) and English instructions for restricted multiplayer features in App access. Keep credentials out of the repository and release files. Complete [audience and content rating declarations](https://support.google.com/googleplay/android-developer/answer/9859455?hl=en) covering combat and player interactions.
