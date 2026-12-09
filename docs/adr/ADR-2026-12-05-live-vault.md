# ADR-2026-12-05: The live vault, two pockets, and restoring an account

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-05 (approved in chat)

## Context

"I already have an account" works only on mocks. In live mode `features/vault/api/live.ts` rejects every recovery phrase (`isValidPhrase` returns false) and `restoreWallet` is not connected, so nobody can restore. The mock also restores a made-up profile whatever the phrase, never asks an old Intertrain user for their name, and goes straight to Home when a valid phrase opens an empty wallet.

The backend plan ([backend-plan.md](../backend-plan.md), section 3) makes Spend a second self-custody address from the same phrase. The vault is where both keys live, so it has to derive both.

## Options

### A. Keep the old Intertrain storage

Reuse `lib/chain.js` and wallet-core's `seal` (pure-JS PBKDF2, 210,000 rounds, password-based). It was built for a typed password, not a 4-digit PIN, it blocks the page for seconds per unlock, and it knows nothing about Spend.

### B. A new live vault in `features/vault`, sealed with the PIN

Derive both keys from the phrase on the device, seal the phrase with a key stretched from the PIN using WebCrypto (PBKDF2-SHA256, 600,000 rounds, AES-GCM-256), keep it in this browser's storage, and hold the phrase in memory only while unlocked.

## Decision

Option B.

- **Keys:** BIP-39 seed, SLIP-0010 ed25519. Kash is `44'/9999'/0'/0'/0'`, the path the Intertrain wallet already uses, so old phrases open the same Kash address. Spend is `44'/9999'/0'/0'/1'`. Derivation lives in `api/chain.ts`, the one file allowed to use the Intertrain SDK; it returns keys to the vault and keeps nothing.
- **New wallets** get a 12-word phrase. Restore accepts 12 or 24 words.
- **Storage:** one record in `localStorage` (`kash.vault.v1`): both addresses, first name, username, backup and PIN-attempt state, and the sealed phrase. No key or phrase is ever stored unsealed, logged or sent.
- **PIN:** a wrong PIN fails to unseal. Five wrong tries lock it for a minute, the same rule as the mock.
- **Restore:** phrase → look the wallet up (the username registry by address, and the chain balance and history of both addresses) → if the wallet is empty, say so and offer to check the words → "What should we call you?" with the username filled in and fixed when the registry already has one → passkey → PIN → set up. A wallet with no username claims the chosen one with a signature from the Kash key.
- **Usernames** follow the registry's rule (`server/name_service.py`): 3 to 20 characters, a to z, 0 to 9 and underscore, starting with a letter. The old rule allowed dots, which the registry refuses.
- **Passkeys** are not part of this change. In live mode turning one on says passkeys are coming and the person continues with their PIN. Passkey unlock (WebAuthn PRF) is a separate ADR.
- **Spend link:** the backend's link endpoint does not exist yet. The vault stores the Spend address now and signs the link when the endpoint lands.

## Consequences

- Restore works in live mode, with the person's real username, both pockets, and an honest message for an empty wallet.
- A 4-digit PIN has 10,000 values. Anyone who copies this browser's storage can try them all offline; 600,000 rounds makes that take hours, not seconds, but it does not make it impossible. The passkey ADR is what closes this, by sealing with a key the passkey holds.
- Usernames with dots can no longer be chosen. None can exist in the registry, so nothing is lost.
- The username registry has no CORS headers, so the app must be served from the same site as `/api/names`, as the old web wallet is. `NEXT_PUBLIC_NAMES_API` points elsewhere for other hosts once the registry allows them.
- No packages added: `@scure/bip39`, `@noble/hashes` and `@noble/ed25519` are already dependencies.

## In plain English

Your 12 or 24 words are the key to your money. When you type them on a new phone, Kash works out your two pockets from them (the same Kash wallet you had in Intertrain, plus your Spend pocket), finds your username if you had one, and warns you if the words opened an empty wallet so a typo doesn't fool you. Your words are then locked on this phone with your 4-digit PIN and never leave it. Face or fingerprint unlock comes in a later update.

## Verification

- Tests: a known phrase gives the known Intertrain address at index 0 and a stable Spend address at index 1; seal and unseal with the right and wrong PIN; restore, unlock, wrong PIN count and lockout, change PIN, forget; restore finds a registered username and claims a new one; an empty wallet is reported as empty.
- In the browser at 360 px, light and dark: restore with a valid phrase, an invalid phrase, an empty wallet, a wallet with a username and one without.
