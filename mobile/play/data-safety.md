# Dark Dance · Google Play review worksheet

Internal draft for `tech.inspaired.darkdance`. This source review covers the Android client and the 0.30.0 game it loads. Recheck the live service, service providers and final bundle before submitting any declarations.

## What crosses the device boundary

Google’s [Data safety instructions](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) include the game served through the developer-controlled WebView. Answer **yes** to collection. Evaluate the categories below for the whole app, including optional multiplayer.

| Feature | Observed behavior | Data safety review |
| --- | --- | --- |
| Launch and solo | The Android app loads the game over HTTPS from `relax.inspaired.tech`. The start screen fetches realm status. Solo progress, guide choices, language and graphics preferences and the last public account name stay in WebView local storage. | Internet access is required even for solo. Exclude data that only stays on the device. |
| Public accounts | The client sends a mage name and password over WSS. The server persists a login name, up to four mage names, one account ID, salt and password verifier. Other players see the mage name. | Review **User IDs** and **Name** for account management and app functionality. Include authentication handling in the privacy policy. |
| Online play | Server checkpoints hold characters, progress, equipment, clans, friend requests, blocks, listings and recent sales. Participants receive game state. | Review **Other actions** for gameplay, **Contacts** for the in-game social graph and **Other user-generated content** for clan names. No address book permission is requested. |
| World and clan chat | The server relays messages to eligible players. Clients and active server sessions keep up to 150 recent messages in memory. A report can save a delivered message for review. | Include **Other in-app messages** for app functionality. Account for retained reports when evaluating processing. |
| Reports and restrictions | The host stores a report ID, player IDs, time, reason and optional selected message. Cases expire after 30 days or earlier upon resolution or account deletion. Mutes and suspensions are separate. | Review moderation access, content, identifiers, retention and handling of appeals. |
| Private parties | The device remembers a party code and return token. The optional JSON backup carries both. Restore sends the parsed credentials. The host stores a token digest, party invitation and roster. | Review identifiers and account management. Treat exported credentials as private. |
| Abuse prevention | The server uses IP addresses for connection and registration limits in memory. | Check hosting and proxy logs, retention, recipients, security purposes and any location inference before completing the form. |

Source anchors include [Android networking and file selection](../android/GameActivity.java), [game storage](../../src/main.js), [chat UI](../../src/client/community.js), [account logic](../../src/server/citizens.js), [room traffic](../../src/rooms.js) and [persistent saves](../../src/server/party-store.js).

## Before submission

- [ ] Confirm provider roles, logging, backups, retention periods and transport security. Review each data type for purpose, required or optional status and third-party sharing. Reconcile host backups with the live deletion and moderation workflow.
- [ ] Verify the [in-game notice](https://relax.inspaired.tech/dark-dance/?privacy=1) and complete the public, accessible [privacy policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en) identifying the operator, contact channel, data uses, recipients, safeguards, retention and deletion. Link it in Play Console and in the game. Test on Android because the current WebView restricts navigation to the game URL.
- [ ] Retest [account and data deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) from Settings → Privacy & safety and the [web deletion page](https://relax.inspaired.tech/dark-dance/?delete=1) on physical devices. Test ownership verification, linked social and marketplace records, private-party identities, backups and any disclosed exceptions. Signing out leaves server saves intact.
- [ ] Follow the [user-generated content policy](https://support.google.com/googleplay/android-developer/answer/9876937?hl=en). Test rules acceptance, name and chat filtering, public player and message reporting and blocking. Assign a reviewer to monitor the [owner queue](../../src/server/MODERATION.md) and handle appeals. Review private-party interactions separately.
- [ ] Provide dedicated [reviewer sign-in details](https://support.google.com/googleplay/android-developer/answer/15748846?hl=en) and English instructions for restricted multiplayer features in App access. Keep credentials out of the repository and release files. Complete [audience and content rating declarations](https://support.google.com/googleplay/android-developer/answer/9859455?hl=en) covering combat and player interactions.
