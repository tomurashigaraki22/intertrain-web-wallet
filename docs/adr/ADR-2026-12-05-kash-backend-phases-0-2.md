# ADR-2026-12-05: Kash backend, phases 0 to 2

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-05 (approved in chat)

## Context

The web app is mock-only except the vault. [backend-plan.md](../backend-plan.md) (sections 4 to 13) sets out the backend, and its decisions D1 to D12 were answered in conversation on 2026-12-05. Phases 0 to 2 are the first ones that move real money: switching bills on, a new `/v1/kash` API in `worldstreet-crypto-backend`, and wiring this app's `live.ts` files to it.

That repo is on branch `fix/onswitch-only`, clean, and `main` is at `f8a32eb`. Production `GET /bills/config` returns `enabled: false`, and buy and sell are live.

## Options

### A. Wire the web app straight to the existing `/v1/kesp` and `/v1/bills` routes

Little server work. But there are no sessions, profiles, Spend link, fees, ledger or activity. Bank transfers would have to call Onswitch from the browser's point of view. Each feature would invent its own state handling.

### B. A `src/kash` facade in the backend, built in the order of the plan

New routes under `/v1/kash/*`, built on `src/kesp`, `src/bills` and `src/crosschain`. The existing routes stay unchanged for the mobile app. More work up front, but it gives one engine, one ledger and one fee schedule.

## Decision

Option B, in three phases, each a separate branch and pull request in the backend, and a separate change in this repo.

**Phase 0: bills on (config, plus one code change)**

- Code: remove `flutterwave` from `BUY_PROVIDERS` in `src/kesp/providers.ts`, and from the env default and admin switch, so a buy can only route to a USDC rail (Onswitch, Centiiv). The naira lane code stays for orders already open, and is removed in phase 4.
- Ops, done by a person with server access, not by an agent:
  - set `BILLS_ENABLED`, `FLUTTERWAVE_SECRET_KEY` and `BILLS_TREASURY_SECRET`
  - keep `BILLS_BURN_ENABLED=false`
  - fund the Flutterwave float above ₦50,000
  - run the ₦100 airtime and ₦1,000 token smoke tests
  - ask Onswitch about the sell minimum.

**Phase 1: foundation, read side, buy**

- Backend `src/kash`:
  - **Sessions:** wallet-signature challenge and verify, generalised from `src/p2p/auth.ts`.
  - **Profiles and usernames:** the name service is moved into Mongo, with the same signed-claim message, and the SQLite data is imported once.
  - **Spend link:** signed by the Spend key, accepted once.
  - **Rates and balances:** rates in dollars (`ngnPerUsd`), and both balances read from the chain.
  - **Activity and config:** an activity feed, and `GET /kash/config` with the fee schedule and which features are on.
  - **Naira buy:** a wrapper with the Kash or Spend pocket choice.
  - All new collections from plan section 7 that these need.
- This app:
  - `api/http.ts`: one client with session token, idempotency key, readable errors, and decimal strings converted to `bigint`.
  - Vault: sign-in and the Spend link.
  - Live `account`, `balances`, `deposits`, `send` (recents) and `activity`.
  - Kash shown in dollars and Spend in naira, Move between pockets, and the deposit order created before the bank account is shown.

**Phase 2: engine, bills, transfers**

- Backend:
  - **Engine:** `src/bills/core.ts` generalised into `src/kash/engine`, with quote, order, funded, paying, then delivered, failed or review. A refund happens only when the failure is certain.
  - **Ledger:** double-entry, amounts as `bigint` strings, written in the same Mongo transaction as the state change.
  - **Fees:** the schedule in plan section 6.1.
  - **Bills:** bills (plus internet) as the first leg.
  - **Bank transfers:** bank transfers and cash out over the Onswitch sell system (signed `WithdrawMna`) as the second leg, with `quoteForNgn` and the fee transfer.
  - **Recipients, and the hourly bills redemption job.**
- This app: live `payments`, `bills` and `transfers`; the processing screen has the vault sign the funding operation, then follows the order.

**Rules for the agent doing the work**

- Every money path starts with failing tests: duplicate requests, a wrong amount, sender or destination, a provider timeout followed by success, a certain failure, an ambiguous failure, and a balanced ledger. These run in memory against sandboxes, never against production.
- No production deploy, env change, real payment or merge to `main` by the agent. A person does those.
- The backend work follows that repo's own rules and branches. Nothing is committed in either repo until asked.

## Consequences

- Better: one approval model, one engine, one ledger and one fee schedule; Spend becomes real; restore loads the server profile.
- Worse: a large amount of new server code that holds money; more workers to run; the name service moves; bridge risk grows with volume (multisig and audit are phase 4).
- Removed: `flutterwave` as a buy provider (phase 0). The web mocks' old fees (1 % to add money, 0.3 Kash wallet send) are replaced by the schedule. Packages: none planned. Any that turns out to be needed is pinned and named in its pull request.

## In plain English

We are building the server that Kash talks to. First we switch bills on with settings only, and make sure buying Kash with naira always goes through dollars (USDC). Then the server learns who you are from your wallet's signature (no passwords), keeps your name and username, and shows both your balances. Last, it pays bills and sends naira to bank accounts. Each payment is something your phone signs only after your PIN, and the server only accepts the exact payment that matches the order. Every naira and dollar is written into a ledger that must always balance. A refund happens only when we are sure the payment failed; anything unclear goes to a person.

## Verification

- Phase 0: a real ₦100 airtime and a ₦1,000 token are delivered, and a buy can't be routed to the naira lane (test plus admin check).
- Phase 1: a real ₦5,000 buy from the new web app lands and shows in Activity, and a restore with an old Intertrain phrase opens the same wallet and profile.
- Phase 2: the live smoke list in plan section 12 passes from the web app.
- Every phase: the backend tests and this repo's `npm run check` pass, and each screen is checked at 360 px in loading, empty, error and success states.
