# Velthrain · Google Play preparation

**Local candidate only.** Android 0.31.0 (3100) loads the shared web game. No upload key, Play Console app, testing track or release is created by the build. The developer account owner handles identity and device verification directly with Google.

## Signing a free test build on macOS

Use the [bundle instructions](../README.md#google-play-candidate) to build the unsigned candidate with the reviewed bundletool. Set `JAVA_HOME` to JDK 17. On a Mac where the upload key has already been created, run the following command from the project root.

```sh
python3 tools/sign-play-macos.py
```

The [signing helper](../../tools/sign-play-macos.py) checks the source, signs the bundle with the dedicated upload key, verifies it against the keystore and runs bundletool validation. In Play Console, choose the verified `Velthrain-<build>-upload.aab` from `mobile-builds`. Leave the debug APK, unsigned bundle and all private signing material out of the submission.

For a **new app only**, an owner who has no existing upload key can add `--create-key` once. The helper creates `upload.p12` and a public certificate in `~/Library/Application Support/Velthrain/Play`. The password is in the login Keychain under service `tech.inspaired.velthrain.play-upload`, account `velthrain-upload`. Make a secure backup of the keystore and recovery material separately. When changing machines, restore the original key and Keychain entry. Use Play Console's upload key reset process if the key is lost. Never create an unrelated replacement and attempt to upload it as an update.

## While verification is pending

- [ ] Follow the prompts on the [Play Console home page](https://play.google.com/console/). Google may ask the account owner to use the Play Console app on a [non-rooted phone running Android 10 or later](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en).
- [ ] Check that the public operator and contact in the [listing](listing.md) match the developer profile. Confirm who will handle data requests and abuse reports. Keep credentials, tester addresses and identity documents outside the repository.
- [ ] Review the [store copy and artwork](listing.md) and [Data safety worksheet](data-safety.md). The web game is part of the Android experience. Keep the final disclosures and in-app controls consistent with the hosted version.
- [ ] Recruit a few testers beyond the required 12 to allow for dropouts. Collect feedback privately. Use Play Console for invitations and tester addresses.

## Prepare an internal test

1. Confirm the application ID `tech.inspaired.velthrain` and [developer verification status](https://developer.android.com/developer-verification) in Play Console. Google treats [package names as permanent](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en). Create Velthrain as a free role-playing game. Confirm the default language, target audience and countries. This build targets Android 16, meeting the [API 36 target for new mobile games](https://developer.android.com/google/play/requirements/target-sdk).
2. Follow the [build instructions](../README.md#google-play-candidate). Rebuild after any change to the client or notices. Increase the Android version code for each subsequent upload.
3. Enroll in [Play App Signing](https://developer.android.com/studio/publish/app-signing) and keep the upload keystore and recovery material outside the checkout with a private backup. The owner should generate or select a dedicated upload key using the Android Studio signing tools. Never use the debug key, the smoke-test key or a password in a command argument.
4. Sign locally with the matching upload key. The following commands run from the project root and require the owner to supply their keystore path and alias via the shell environment. The JDK prompts for the password. Use a new output name if a signed file already exists.

```sh
src=mobile-builds/Velthrain-unsigned.aab
out=mobile-builds/Velthrain-3100-upload.aab
test ! -e "$out" &&
  jarsigner -keystore "$UPLOAD_KEYSTORE" -signedjar "$out" "$src" "$UPLOAD_ALIAS" &&
  jarsigner -verify -strict -keystore "$UPLOAD_KEYSTORE" "$out" "$UPLOAD_ALIAS" &&
  java -jar "$BUNDLETOOL_JAR" validate --bundle="$out"
```

5. Upload only the verified upload bundle to the [internal track](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en). Install through Play on a real phone. Use a separate device or profile for testing if an existing development APK has local saves. Removing that APK can erase solo progress and party keys.
6. On a real device, check the following before inviting a wider group.

| Test | Pass condition |
| --- | --- |
| First launch and network loss | Game opens, reconnection works after lost connectivity and the loading screen clears. |
| Landscape, portrait and keyboard | Controls stay clear of cutouts and the keyboard. Back closes the current panel without losing the session. |
| Combat and travel | Rotate beside a building, enter the cathedral, cast at a boss and travel through a waystone. Check frame pacing, heat and readability. |
| Save and resume | Solo survives force-close and relaunch. The same online character can sign in through the browser after leaving the phone session. |
| Party and account controls | Export and restore a private party on a test account. Check friend-only and disabled chat, blocking, both reporting routes and deletion with a disposable public account. |
| Privacy and recovery | In both languages open the privacy policy in a browser and return to the same session. Check the email composer without sending. On a disposable signed-out account create a recovery code, reset the password and confirm the used code fails. Keep codes out of screenshots. |
| Device feedback and gamepads | Apply graphics and sound settings, disable haptics, reconnect a standard controller, and verify movement, spells and menu navigation. |
| Release review | Check Play’s pre-launch report, WebGL support, stability, permissions and screenshots against the Play-delivered version. |

## Closed test and production

Before closed testing, complete the applicable Play declarations, in-app policy controls, privacy and deletion web pages, review access, store listing and rating questionnaire. Verify the moderation workflow and address any Console warnings.

For a new personal account, [Google requires at least 12 testers opted in continuously for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). Internal testing does not count. Testers moving over from the internal track should leave it and join the closed test via its opt-in link. Use the Play Console dashboard to confirm eligibility.

Ask testers to try different devices, return over multiple sessions and share concrete feedback. Record the device model, Android and WebView versions, build, steps, result, impact, fix and retest outcome. Avoid collecting unnecessary personal information. Apply for production access when eligible and summarize real engagement, feedback and resulting fixes. Production access and release review are separate steps.

### Invitation draft

> Would you like to help test Velthrain on Android? Join the closed test through [opt-in link] with the Google account invited to the test. Install the game through Google Play, stay opted in for at least 14 continuous days and try it across several sessions. Please test camera movement near buildings, combat, saving and multiplayer. Send issues to [feedback channel] with your device model and what happened. Please leave out passwords and private game keys.
