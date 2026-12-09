# ADR-2026-12-05: Server wallets API for Freedom

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-05 (approved in chat)

## Context

Freedom is a separate card platform. We are not building Freedom into Kash, and we don't handle its cards, funding or settlement; all of that is on Freedom's side.

What Freedom needs from us is an API to create Intertrain wallets for its users **on the server**, so Freedom's app never signs anything. We hold the keys, so we custody the money in those wallets. Freedom tells us what to do with them through the API.

What the code has today:

- The backend already signs Intertrain transfers with server-held ed25519 keys: `nodeTreasury` in `src/bills/runtime.ts`, used by the bills treasury (`BILLS_TREASURY_SECRET`) and the Kash fee treasury (`KASH_FEE_TREASURY_SECRET`). Each is one 32-byte seed in the server `.env`.
- Kash wallets are self-custody: keys live only on the phone (`features/vault`), and the backend never signs for a Kash user. This doesn't change.
- `src/kash/limits.ts` has daily limits and an off switch. `src/kash/reconcile.ts` and the review queue compare records with the chain.
- There is no partner (machine-to-machine) auth in the backend. Kash routes use a session signed by the user's wallet key.

This holds keys for other people's money, so it needs approval before any code.

## Options

### How wallet keys are kept

**A. Derived from one master secret.** Each wallet's key is worked out from one master secret and the wallet's number. No wallet key is ever stored. One secret to protect and back up.

**B. A random key per wallet, stored encrypted in Mongo.** No single master, but every key sits in the database, and a database leak plus the encryption key exposes them all. Backups must include every key.

### Who can move money out of a wallet

**A. Freedom, through the API.** A signed API call from Freedom is enough to send from any of its wallets. Simple for Freedom, but a stolen shared secret can move money from every wallet, up to the daily limit.

**B. Freedom plus the user.** Every send also needs a one-time code from the user. Safer, but it puts a step back in Freedom's frontend, which is what they want to avoid.

## Decision

Recommendations, for the approver to confirm or change:

1. **Keys: option A, derived from one master secret.**
2. **Sends: option A, Freedom through the API,** guarded by request signing, an IP allowlist and the daily limit.
3. **Daily limit:** $100k a day out of all Freedom wallets together, with an off switch.
4. **KYC:** Freedom does KYC on its users before asking us for a wallet. The contract with Freedom says so.
5. **Asset:** the wallets hold the main WSK token (Kash).

### Backend shape

A new area, `src/partners/`, with:

- **API for Freedom** under `/v1/partners/freedom/*`:
  - `POST /wallets`: create a wallet for Freedom's user id. Returns the Intertrain address. The same user id always gets the same wallet.
  - `GET /wallets/:userId`: address and balance.
  - `GET /wallets/:userId/activity`: money in and out.
  - `POST /wallets/:userId/sends`: send Kash to an Intertrain address. Returns the transfer hash.
  - `POST /wallets/:userId/freeze` and `/unfreeze`.
  - A webhook to Freedom when money lands in a wallet or a send confirms.
- **Shared secret (owner, 2026-12-05):** Kash and Freedom share one secret, `FREEDOM_SHARED_SECRET`, held in each server's env and never sent in a request. Freedom signs every call to us with it (HMAC-SHA256 over the timestamp, method, path and body), and we sign every webhook to Freedom the same way, so each side can check a call came from the other. It is never the Kash session secret.
- **Tracking:** every call carries a request ID and Freedom's user ID. We log both and send them back in the response and in webhooks, so both sides can follow one request or one user across the two platforms.
- **Other guards:** requests older than 5 minutes are refused, so a captured request can't be replayed. IP allowlist. An idempotency key on every write, so a retried send never pays twice.
- **Signer:** each wallet's key is `HMAC-SHA512(PARTNER_WALLET_SECRET, "freedom/v1/" + walletIndex)`, first 32 bytes as the ed25519 seed. Only the index is stored. The signer is the only code that sees the secret or a derived key, and it only signs a send that passed auth, limits and the freeze check. The secret starts in the server `.env` like the treasury seeds, and moves to a KMS before wallet balances pass an agreed total.
- **Limits:** $100k a day across Freedom, a largest single send, and an off switch, in the `src/kash/limits.ts` settings.
- **Reconcile:** each wallet's sends in our records against the chain, daily. A mismatch freezes the wallet and goes to the review queue.

## Consequences

- Freedom can create wallets and send from them without its users signing.
- We custody the money in those wallets. Key security, limits, monitoring and reconcile carry legal weight under our licence.
- Whoever holds the shared secret and gets past the IP allowlist can move up to $100k a day. Both sides keep it on the server only, and rotating it means both sides changing it at the same time.
- One master secret controls every Freedom wallet. Losing it loses all of them; leaking it exposes all of them. Before launch it needs an offline backup held by two people and a rotation plan (new secret, move every wallet's money to its new address).
- Each wallet pays its own network fee when it sends.
- Kash wallets stay self-custody and are untouched. There is no link between a Kash wallet and a Freedom wallet; money moves between them as a normal send to an Intertrain address (owner, 2026-12-05).
- No new packages: `@noble/curves` and `node:crypto` are already used for the treasury keys.

## In plain English

Freedom is a separate app. When Freedom signs up a user, it asks our server to open an Intertrain wallet for them. Our server holds that wallet's key, so the user and Freedom's app never sign anything; we hold the money for them, under our licence.

When Freedom wants to move money out of a user's wallet, it calls our server with a signed request, and our server sends it. Freedom can't move more than $100k a day in total, and we can freeze a wallet or switch the whole thing off.

All these wallets come from one master secret on our server. That is the most important thing to protect: it must be backed up offline by two people, and moved into a secure key vault before balances grow.

## Verification

- Tests for the API: a bad or replayed signature, a wrong IP, a reused idempotency key, a second create for the same user id, a send over the balance or the daily limit, a send from a frozen wallet.
- Tests for the signer: the same index always gives the same address, different indexes never collide, and nothing signs without passing the checks.
- Daily reconcile shows no mismatch after a test run of create, receive, send and freeze.
- A live run with small amounts on a test wallet before Freedom gets production keys.

## Still open

1. The largest single send: not set yet (owner, 2026-12-05). Until it is, only the $100k daily limit applies.
2. The wallet balance total that triggers the move to a KMS.
