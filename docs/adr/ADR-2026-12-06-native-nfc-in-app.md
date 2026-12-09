# ADR-2026-12-06: Read Kash Cards with native NFC in the Android app

- **Status:** Accepted
- **Approved by:** owner, in conversation, 2026-12-06: option C.

## Context

Greg linked a card in the Android app (`com.worldstreetgold.kash`) and got "Turn on NFC" with NFC on and Chrome allowing the site. The app is a Capacitor 9.1.0 shell: `capacitor.config.ts` points `server.url` at the live site, so it runs the web build inside Android System WebView.

- Card reads use Web NFC (`NDEFReader`, `lib/card-tap.ts`). Web NFC is a Chrome feature. WebView does not support it, so in the app the read is refused, whatever Chrome's site settings say. The Chrome permissions in Greg's screenshot do not apply to the app.
- The app has no NFC permission in `AndroidManifest.xml` and no NFC plugin in `package.json`.
- The card holds one NDEF URL record (`/c/<gen>?p=<32 hex>&c=<16 hex>`); `parseTap` already reads it. A tap works once.
- Web deploys reach the app without a rebuild; native code does not. Any fix needs a new APK, installed once by every app user.

## Options

### A. Tell app users to link and pay in Chrome

No code. People switch apps for every tap, and Take payment (business till) cannot run in the app at all.

### B. Third-party Capacitor NFC plugin

For example `@capawesome-team/capacitor-nfc` or `@exxili/capacitor-nfc`. Adds a package and its native code we do not control. The Capawesome one needs a paid sponsor licence; smaller ones are lightly maintained.

### C. A small native plugin of our own

About 60 lines in `android/app/src/main/java/com/worldstreetgold/kash/KashNfcPlugin.java`: `NfcAdapter.enableReaderMode` for one NDEF read, return the URL record, plus `isEnabled()` to tell "NFC off" apart. Registered in `MainActivity`. In the web code, `readTap` uses the plugin when `Capacitor.isNativePlatform()` and Web NFC otherwise, behind the same `CardTap` and `TapRefused` shapes. No new package (`@capacitor/core` is already there).

## Decision

C. The read is one record from one card type, so our own plugin is small and keeps card data inside code we own.

## Consequences

- Linking cards and Take payment work in the app, and "Turn on NFC" in the app is only shown when NFC is really off (with a button to its settings).
- Needs a new APK build, signed with the existing key, and every app user must update once. Until they do, the app keeps failing.
- Adds `android.permission.NFC` and `<uses-feature android:name="android.hardware.nfc" android:required="false" />` so phones without NFC can still install.
- Some Java to maintain. No packages added or removed.
- Web NFC stays for Chrome on Android; nothing is removed.

## In plain English

The app is a window onto the website, and that window can't use the phone's NFC. We add a small piece of phone code that reads the card and hands only the card's one-time code to the website. No card details are stored, and money moves the same way it does now. Everyone with the app has to install the update once.

## Verification

- Unit tests for `readTap` choosing the plugin or Web NFC, and for each refusal.
- Build the APK, install on an Android phone, link a card with NFC on, and see "Turn on NFC" with NFC off. Run a Take payment tap.
- Chrome on Android still links cards as before.
