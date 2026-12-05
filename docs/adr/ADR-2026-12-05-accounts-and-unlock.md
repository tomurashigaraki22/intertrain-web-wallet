# ADR-2026-12-05: Accounts, unlock and recovery

- **Status:** Accepted
- **Approved by:** product lead, in the build conversation, 2026-12-05

## Context

Kash is self-custody: keys and money live only on the person's device, and WorldStreet holds nothing for them. The intro ends with "Get started" and "I already have an account", which need real flows. Nigerian money apps sign people up with a phone number and confirm payments with a PIN, but a phone number does nothing for a self-custody wallet: it cannot unlock or recover it.

## Options

### A. Phone number and SMS code, then a wallet

Familiar, and lets people be found by phone. Costs: personal data we would have to store, SMS fees, and an account system the product does not need. It still cannot recover the wallet.

### B. Username and passkey, phrase offered later

The account is the wallet on the device. A @username is how people find you. A passkey (Face ID or fingerprint) unlocks the app, a 4-digit PIN confirms payments and stands in where passkeys are missing. The recovery phrase is offered as a backup step after sign-up.

### C. Username and password, phrase shown at sign-up

What the current wallet does. Showing 24 words before someone has even seen the app is the strongest "crypto" signal and the biggest drop-off point.

## Decision

Option B.

- Sign-up: first name, @username, passkey, 4-digit PIN, then keys are created on the device.
- No phone or email at sign-up. Providers that need identity (naira deposits and withdrawals) ask inside their own flow.
- The recovery phrase is never shown during sign-up. Home shows "Back up your wallet" until it is done: show the words, then confirm three of them.
- "I already have an account": unlock if this device has the wallet, otherwise restore from a 12 or 24-word phrase. Phrases from the current Intertrain wallet open the same wallet.
- Every launch: splash, then unlock (passkey, or PIN). The app locks after 5 minutes in the background.
- Until the live vault lands, all of this runs on mocks in `features/vault/api/mock.ts`. The mock stores a SHA-256 of the PIN, never the PIN, and holds no real keys.

## Consequences

- Faster sign-up than any bank app, and no personal data held by us.
- Someone who loses their phone before backing up loses their wallet. Home keeps the backup step in view until it is done.
- The live vault must derive the key that encrypts the phrase from the passkey (WebAuthn PRF) or the PIN, and must never send the phrase or keys off the device.

## In plain English

Your wallet lives on your phone, not with us. You open it with your face or fingerprint, and a 4-digit PIN approves payments. We never ask for your phone number. Soon after you sign up, we ask you to write down 12 secret words: they are the only way to get your money back if you lose your phone, so we keep reminding you until you do.

## Verification

- Tests for the mock vault: create, unlock with the right and wrong PIN, lockout after 5 wrong tries, restore with a valid and an invalid phrase, backup confirmation.
- Every screen checked at 360 px in light and dark, including passkey cancelled, username taken, PINs that do not match, wrong PIN and invalid phrase.
