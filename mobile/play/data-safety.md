# Dark Dance · Google Play review worksheet

Internal draft for `tech.inspaired.darkdance`. This source review covers the Android client and the 0.10.0 game it loads. Recheck the live service, service providers and final bundle before submitting any declarations.

## What crosses the device boundary

Google’s [Data safety instructions](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) include the game served through the developer-controlled WebView. Answer **yes** to collection. Evaluate the categories below for the whole app, including optional multiplayer.

| Feature | Observed behavior | Data safety review |
| --- | --- | --- |
| Launch and solo | The Android app loads the game over HTTPS from `relax.inspaired.tech`. The start screen fetches realm status. Solo progress, preferences and the last public mage name stay in WebView local storage. | Internet access is required even for solo. Exclude data that only stays on the device. |
| Public accounts | The client sends a mage name and password over WSS. The server persists the name, player ID, salt and password verifier. Other players see the mage name. | Review **User IDs** and **Name** for account management and app functionality. Include authentication handling in the privacy policy. |
| Online play | Server checkpoints hold characters, progress, equipment, clans, friend requests, blocks, listings and recent sales. Participants receive game state. | Review **Other actions** for gameplay, **Contacts** for the in-game social graph and **Other user-generated content** for clan names. No address book permission is requested. |
| World and clan chat | The server relays messages to eligible players. Game checkpoints omit chat. Clients retain up to 150 messages in memory. | Include **Other in-app messages** for app functionality. Confirm the full handling path before marking any processing ephemeral. |
| Private parties | The device remembers a party code and return token. The optional JSON backup carries both. Restore sends the parsed credentials. The host stores a token digest, party invitation and roster. | Review identifiers and account management. Treat exported credentials as private. |
| Abuse prevention | The server uses IP addresses for connection and registration limits in memory. | Check hosting and proxy logs, retention, recipients, security purposes and any location inference before completing the form. |

Source anchors include [Android networking and file selection](../android/GameActivity.java), [game storage](../../src/main.js), [chat UI](../../src/community.js), [account logic](../../src/citizens.js), [room traffic](../../src/rooms.js) and [persistent saves](../../src/party-store.js).

## Before submission

- [ ] Confirm provider roles, logging, backups, retention periods and transport security. Review each data type for purpose, required or optional status and third-party sharing. Revisit these answers if reports retain chat evidence.
- [ ] Publish a public, accessible [privacy policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en) identifying the operator, contact channel, data uses, recipients, safeguards, retention and deletion. Link it in Play Console and in the game. Test on Android because the current WebView restricts navigation to the game URL.
- [ ] Implement [account and data deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) from inside the app and through a public web request path usable without the app. Test ownership verification, linked social and marketplace records, private-party identities, backups and any disclosed exceptions. Signing out leaves server saves intact.
- [ ] Follow the [user-generated content policy](https://support.google.com/googleplay/android-developer/answer/9876937?hl=en). Require acceptance of conduct rules before users publish names or messages. Add in-app reporting of players and content, assign moderation responsibility and test enforcement. Public chat already supports blocking and rate limits. Check names and private-party interactions separately.
- [ ] Provide dedicated [reviewer sign-in details](https://support.google.com/googleplay/android-developer/answer/15748846?hl=en) and English instructions for restricted multiplayer features in App access. Keep credentials out of the repository and release files. Complete [audience and content rating declarations](https://support.google.com/googleplay/android-developer/answer/9859455?hl=en) covering combat and player interactions.
