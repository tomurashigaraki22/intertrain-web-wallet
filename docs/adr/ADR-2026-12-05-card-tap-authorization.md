# ADR-2026-12-05: Freedom asks Kash to approve each card tap

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-05 (in chat: option B, "handle the route how you think it is")
- **Builds on:** ADR-2026-12-05-freedom-server-wallets (the wallets Freedom creates through our API)
- **Amends:** ADR-2026-12-06-kash-card-on-freedom (a tap is paid from the member's server wallet at Kash)

## Context

Freedom's request: an endpoint they call at each tap with the member's Kash ID, the amount and their payment ID. We debit the member's wallet and answer approve or decline.

How it works, as the owner set it on 2026-12-05:

- Freedom creates every wallet through our server wallets API (`POST /v1/partners/freedom/wallets {userId}`): one for each member, and one for each church or terminal phone that takes taps.
- We hold all of them. We derive each key from `FREEDOM_WALLET_SECRET` and the wallet's number, so our server signs for every one. Nothing is paid to Freedom.
- At a tap, Freedom sends the member's Kash ID, the receiving wallet, the amount and their payment ID. We move the amount from the member's wallet to the receiving wallet.
- A Kash App wallet made on a phone can't take part, because its key never leaves the phone.

## Options

### A. Hold at the tap, settle in batches

Instant answer and fewer fees, but more new code, and Freedom waits minutes for the money.

### B. One on-chain send per tap

The tap runs the existing, tested send path once and maps the result to approve or decline.

## Decision

Option B, chosen by the owner. Split set by the owner on 2026-12-05: the church gets 99%, Freedom gets the rest of the 1% after the network fees.

- `POST /v1/partners/freedom/taps {userId, toAddress | toUserId, paymentId, amount | amountMicro, memo}`, signed and IP-checked like every Freedom call.
  - `userId` is the member's Kash ID: the wallet that pays.
  - `toAddress` is the church's `wallet_address` on Freedom's platform; `toUserId` works too. Either must be a Freedom wallet we hold.
  - `amount` is decimal Kash, as Freedom's own API writes it; `amountMicro` is the same in base units.
- Two sends from the member's wallet in one queue turn, refused before either leaves unless the wallet and the daily limit cover both:
  - 99% of the amount to the church wallet, key `tap:<paymentId>`;
  - the rest, less both network fees, to Freedom's fee wallet (`FREEDOM_FEE_USER_ID`, default `freedom-fees`), key `tap:<paymentId>:fee`.
  - The member pays exactly the amount. A tap whose 1% can't cover both fees declines `amount_too_small`.
- Every decision is HTTP 200:
  - `approve` once the church payment is on chain, with both shares, the network fee and both hashes;
  - `decline` with `unknown_member`, `unknown_receiver`, `insufficient_funds`, `wallet_frozen`, `daily_limit`, `amount_too_small`, `chain_refused` or `taps_off`; nothing moved;
  - `pending` when the chain gave no clear answer on the church payment: the member's wallet freezes and a person checks.
- If Freedom's share fails after the church is paid, the tap stays approved and Freedom gets `send.failed` for the fee key.
- A retried `paymentId` gets the first answer and pays once; the fee share keeps its first amount. The same id with other details is `409 PARTNER_IDEMPOTENCY_REUSED`.
- `GET /v1/partners/freedom/taps/:paymentId` reads a tap.

Code: `src/partners/taps.ts`; `sendAll`, `sendRecord`, `addressOf`, `userIdAt` in `src/partners/wallets.ts`; `walletByAddress` in the partner store; the routes in `src/api/routes/partners.ts`; `FREEDOM_FEE_USER_ID` in env; `docs/partners/freedom-card-taps.md`.

## Consequences

- Little new code; taps reuse the live send path, its limits, freezes, ledger and events.
- All card money stays in wallets we hold. `FREEDOM_WALLET_SECRET` now guards members' and churches' balances alike.
- Each tap is two on-chain sends; their network fees come out of Freedom's 1%, not on top for the member.
- Freedom must handle `pending` at the till.
- No new packages, keys, secrets or settings.

## In plain English

Freedom makes wallets on our server for each member and for each church phone, and we hold all their keys. When a member taps their card on a church phone, Freedom tells us who is paying, which wallet receives, and how much. We move the money from the member's wallet to that wallet and answer yes straight away. If the member can't pay, we answer no and nothing moves. If Freedom asks about the same tap twice, we answer the same way and the member only pays once. If the network doesn't answer clearly, we say "pending", pause the member's wallet, and tell Freedom once a person has checked.

## Verification

- Backend tests (`src/partners/wallets.test.ts`, `src/api/routes/partners.test.ts`): approve into the receiving wallet; one member paying two church wallets; a retry and two at once pay once; each decline reason with nothing sent; a frozen church wallet still receives; paying yourself refused; a declined tap retried after a deposit; chain refused answers the same on retry; pending freezes; a reused id with other details refused; read by payment id and confirm; route answers 200 for both decisions and checks the body.
- Not yet: tap answer time on the live node, and a live tap with small amounts.

## Open

- Freedom's tap timeout versus the time a chain send takes.
- Amounts in micro-Kash, or naira for us to convert.
- How the member puts money into their card wallet from the Kash App and sees it there.
