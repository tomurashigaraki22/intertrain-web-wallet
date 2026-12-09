# ADR-2026-12-06: Kash Card on Freedom

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-06

## Context

The Kash Card screens are built but run on mock data. Freedom runs the card platform, documented at `https://live.freedomnetwork.xyz/llms.txt`. Kash is registered with them as a wallet partner (integrator `aa0492e3-…`). Freedom already uses our server wallet API, which is a separate integration covered by ADR-2026-12-05-freedom-server-wallets.

Facts from their guide:

- **Production only.** There is no sandbox; test with small amounts.
- **Physical NFC cards only.** There are no virtual cards, card numbers, expiry dates or CVVs, only an 8-digit `display_number`. A person links a card by tapping it on their phone, which reads `p` and `c` from the card, and choosing a PIN.
- **Accounts:**
  - One cardholder per person, created with `POST /v1/cardholders {external_ref}`.
  - The balance is shared by all of a person's cards.
  - Limits are per payment and per day, in UTC.
- **Money in:** each cardholder has a permanent Intertrain address, `GET /v1/cardholders/{id}/funding`. WSK sent there is credited less 0.001 WSK.
- **Money out:** `POST /v1/cardholders/{id}/withdrawals` to any outside `wsk1…` address. This needs the PIN.
- **The PIN:**
  - It is sealed in the browser (X25519, HKDF-SHA256, AES-128-GCM) against Freedom's public key, with a different AAD per action. Neither our server nor Freedom's API ever sees it in clear text.
  - It is set with a cardholder token (`ct_`, 10 minutes) that our server asks for.
- **Auth:** the secret key `sk_live_…` is for servers only. Every POST carries `Idempotency-Key`.
- **Events:** Freedom posts events to a URL we register, signed `Signature: t=…,v1=HMAC-SHA256(whsec, t + "." + body)`, at least once.
  - `card.activated`, `card.frozen`, `card.retired`
  - `deposit.credited`
  - `withdrawal.sent`, `withdrawal.confirmed`, `withdrawal.failed`
  - `payment.approved`
  - `pin.locked`
- **Church side:** churches take card payments on Freedom's own terminals, with a 1% merchant fee. Any linked card works at any merchant on the platform.

## Options

### A. Our backend talks to Freedom, the phone only seals the PIN and reads the card

- Our backend holds the secret key, creates the cardholder, and stores the mapping from our account to Freedom's cardholder ID.
- It hands the app short-lived `ct_` tokens, and receives and records events.
- The app seals the PIN and reads the card tap, and calls our backend for everything else.

### B. The app talks to Freedom directly with `ct_` tokens

Fewer backend routes, but card state, events and history would live only at Freedom, and Activity couldn't show card payments next to everything else.

## Decision

Option A.

- **Backend** (`src/cards/`)
  - `FREEDOM_CARD_SECRET_KEY` and `FREEDOM_CARD_WEBHOOK_SECRET` in env. The owner enters both by hand; no agent types them.
  - `freedomCardClient`: Bearer auth, an `Idempotency-Key` on every POST, and errors read by `error.code`.
  - A cardholder is created on first use, with `external_ref` set to the Kash address.
  - Kash API routes:
    - `GET /kash/card`: cards, balance and limits.
    - `POST /kash/card/token`: a `ct_` token for sealing the PIN.
    - `POST /kash/card/link`, `/freeze`, `/unfreeze`, `/retire`, `PUT /kash/card/limits`.
    - `GET /kash/card/funding`: the top-up address.
    - `POST /kash/card/withdraw`.
    - `GET /kash/card/payments`.
  - `POST /v1/partners/freedom/card-events` receives Freedom's events. It checks the signature and timestamp, drops repeats by event ID, records each one, and turns them into Kash notifications and Activity rows.
  - A one-off script, run on the server with the env key, registers that URL with Freedom. The `whsec_` it prints once goes into env by the owner's hand.
- **App** (`features/cards`)
  - The card screens are reshaped to what Freedom offers:
    - one shared card balance;
    - a list of linked tap cards, each showing its display number;
    - freeze and retire;
    - per-payment and daily limits.
  - Virtual cards, card numbers, CVV, expiry, the online/ATM switches and "order a card" are removed. Freedom has no virtual cards.
  - **Top up card:** a normal Kash send from the Kash pocket to the cardholder's funding address, approved with the PIN. The screen says "Card" and never shows the address.
  - The card is topped up from Kash only, never from Spend. Spend is naira on our ledger and the card holds WSK on chain (owner's choice, 2026-12-06).
  - **Move to Kash:** a withdrawal to the person's own Kash address, with the card PIN sealed in the app.
  - **Link a card:** on Android Chrome, Web NFC reads the tap, then the person picks a 4 to 6 digit PIN, sealed in the app. On iPhone, Safari can't read NFC, so the screen says to link from an Android phone for now.
  - PIN sealing uses `@noble/curves` and `@noble/hashes`, pinned, because WebCrypto's X25519 isn't on every phone we support. They are added in the change that first uses them.
- **Limits on our side:** none beyond Freedom's. KYC follows the guide's rule that only verified people get cardholders; how we verify is an open question.

## Consequences

- Card payments, top-ups and withdrawals show in Kash Activity.
- iPhone users can use a card that is already linked, but can't link a new one yet.
- New packages: `@noble/curves` and `@noble/hashes`.
- Overlap with scan to pay: a church can take offerings by card tap on Freedom's terminals, or by tag scan in Kash. Both can live side by side.

## In plain English

The Kash Card is a physical card you tap. You link it once by tapping it on an Android phone and choosing a PIN. To put money on it, Kash sends from your Kash balance to your card balance, which Freedom holds. To take money off, you enter your card PIN and it comes back to Kash. Freedom tells our server about every tap and top-up, and you see them in Activity. The PIN is locked up on your phone before it leaves, so neither we nor Freedom's servers can read it. Freedom holds the card balance, not us.

## Verification

- Backend tests:
  - signature check (valid, tampered, stale);
  - repeated events recorded once;
  - client idempotency keys;
  - cardholder created once per account;
  - each route against a fake Freedom.
- The PIN seal matches the test vector in Freedom's guide.
- Checked at 360 px: no card, link (Android, iPhone notice), card home, top up, move to Kash, freeze, limits, errors.
- Live, with small amounts: link one card, top up ₦1,500 of WSK, make one ₦100 payment at a terminal, move the rest back.

## Open

- How we verify people (KYC) before creating a cardholder.
- Whether we charge anything on top-ups. Freedom takes 0.001 WSK per deposit.
- Whether to build a native wrapper later so iPhones can link cards.
