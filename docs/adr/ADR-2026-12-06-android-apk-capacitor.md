# ADR-2026-12-06: Android APK with Capacitor

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-06 ("Do number 5")

## Context

The owner wants an Android app without rebuilding in Expo. The app is already a static export in `out/`.

## Decision

Wrap the static export with Capacitor 9.1.0 (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, exact pins).

- `capacitor.config.ts` opens the live site, `https://intertrain.worldstreetgold.com`, so every web deploy reaches the APK without a rebuild (owner's choice, 2026-12-06). The backend already allows that origin.
- `android/` is the generated native project. Camera permission is added for scan to pay.
- `npm run android:sync` updates the native project. `npm run android:apk` also builds a debug APK.

## Consequences

- Building needs JDK 21 and the Android SDK on the machine.
- The app needs a connection to open; it shows the live site, not a copy inside the APK.
- Passkeys may not work inside the Android web view; the PIN unlock does.
- A store release needs a signing key, kept by the owner, never in the repo.
