# ADR-2026-12-05: Kash backend, phases 3 and 4

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-05 (approved in chat, recommended choices)

## Context

Phases 0 to 2 are built in both repos, uncommitted, and none of it is live yet (see [the phases 0 to 2 ADR](ADR-2026-12-05-kash-backend-phases-0-2.md)). [backend-plan.md](../backend-plan.md) section 13 sets out the next two phases:

- **Phase 3:** sending to people and to wallets, stablecoin deposits, notifications and push, and support with the reply desk.
- **Phase 4:** daily reconcile, a review queue in admin, alerts, limits, the bridge multisig and audit, moving the mobile app to `/kash`, and retiring the legacy web screens.

What the code shows today:

- `src/lib/dextopus.ts` has `dxQuote`, `dxStatus` and `dxOrigins`. A Dextopus deposit address belongs to **one quote**: it is opened for a fixed amount and expires. There is no standing address per person. Plan section 5.3 assumed there was.
- There is no web-push or Expo push package in the backend. The `Device` model exists.
- `src/kesp/reconcile.ts` and `workers/kespWorker.ts` already exist for the buy side.
- The phase 2 code still has open gaps: the bills redemption job, the bills screens wired to live, and the pocket choice in Add money.

## Options

### Stablecoin deposits

**A. Amount first.** The person types an amount, then gets a Dextopus address that is valid for this deposit only. It works with Dextopus as it is. A transfer from an exchange has to match the amount and arrive before the address expires. The app's deposit screen changes from "here is your address" to "how much, then send to this address by HH:MM", the same pattern as naira Add money.

**B. Standing addresses.** We hold one EVM and one Tron address per person and sweep what arrives through Dextopus. It is the most familiar for exchange users. But it means new server hot keys per person, sweeping, gas top-ups, and a key-custody design. It needs its own ADR and a security review.

### Push notifications

**A. In-app notifications only for now.** Store `KashNotification`, show the list and the unread count, and leave push out. No new package.

**B. Add web push now.** Adds `web-push`, VAPID keys in env, a service worker in the static export, and a permission prompt.

## Decision

Asked of the approver, recommendation in bold:

1. Stablecoin deposits: **option A, amount first**. Option B gets its own ADR later.
2. Push: **option A, in-app only**, with web push in a later change.
3. The bridge multisig and contract audit are ops and security work, not code here. Phase 4 writes the runbook only.
4. Moving the mobile app to `/kash` and retiring the legacy web screens are done in their own repos and are out of scope. This ADR keeps the old `/kesp` and `/bills` routes working.

Build order, each as a stacked backend branch and a frontend change, the same way as phases 0 to 2:

- **Phase 3 backend (`feat/kash-phase-3`):**
  - `/kash/people/:username`, `/kash/recents`, and a sent-transfer hint.
  - Wallet send: quote, order, status. The fee is a second signed transfer, like bank transfers, and the address is checked for its network before any order opens.
  - Crypto deposits per option A.
  - `KashActivity` read model with a chain watcher in `workers/kashWorker.ts`. Notifications.
  - Support chat, tickets and call backs, plus the reply desk at `/support-desk/<SUPPORT_DESK_PATH>/`. The desk is reply-only, numbers are masked, it is rate limited, it logs replies and it is `noindex`.
- **Phase 3 frontend:** live modules for send (recents, wallet quote and order), deposits (crypto), notifications and support. Add the pocket choice to Add money.
- **Phase 4 backend (`feat/kash-phase-4`):**
  - Daily reconcile: ledger against provider orders against chain.
  - Admin review queue: list, retry only after a requery shows nothing exists, refund, mark delivered. All audit logged.
  - Alerts to the existing webhook.
  - Daily limits per address and `GET /kash/limits`.
  - Kill switch per kind.
  - The bills redemption job.
  - Runbooks.
- **Phase 4 frontend:** the limits sheet reads `/kash/limits`. A "not available right now" state when a kind is switched off.

## Consequences

- Every screen the plan lists, except P2P and the coming-soon ones, has a live module.
- Crypto deposits ask for an amount first. That is less familiar than a fixed address, and it is a product change to the deposit screen.
- No push yet, so money-in is only seen when the app is opened.
- No new packages under these choices.
- The worker is a new long-running process to deploy and watch.

## In plain English

People can send Kash to a username, or out to a crypto wallet. Sending to a wallet works like bank transfers: the fee is paid first and checked before anything is sent. To add crypto, the person says how much, then gets an address that works for that one deposit for a limited time, because that is what our conversion partner offers. A support team can answer chats from a private page that can reply but can never move money. Every day a job checks our records against the providers and the chain, and anything that doesn't match goes to a queue where an admin decides. Daily limits and an off switch per feature stop a problem from growing.

## Verification

- In-memory tests for each new core:
  - a duplicate request
  - a wrong sender, amount, memo or payout address
  - one operation used for two orders
  - an expired quote
  - a conversion that fails or is refunded, which goes to review
  - the worker run twice at once
  - reconcile finding a difference
  - limits at the boundary
  - the desk refusing a stale path and never showing a full number
- Frontend tests for each live module. The full suites in both repos. Each new screen checked at 360 px in mock mode for loading, empty, error and success.
- Plan section 13's live "done when" needs real funds and a person: a send to an Arbitrum USDC address, a Base USDT deposit, and a chat answered from the desk.

## Deploy

Not done by an agent. The repo rules forbid production deploys, env changes and merges to `main` by AI tools. After review, a person:

1. Commits and merges the phase branches.
2. Sets the env values from both phase runbooks.
3. Deploys the backend and the worker.
4. Builds the app with `NEXT_PUBLIC_KASH_API` and deploys it.
5. Runs the live smoke list in plan section 12.

## Amendment, 2026-12-05: permanent deposit addresses

Decision 1 rested on a wrong premise. `src/crosschain/service.ts` already has `getOrCreateDestination`, which keeps one permanent Dextopus address per owner, chain, token and target. Deposits use it: each person gets a standing address per network and token, converted to Arbitrum USDC at the forwarding wallet and minted as Kash. That matches plan decision D4, and the app's existing "here is your address" screen stays as it is. Option A was not built.

What changes: a deposit is matched by its Dextopus deposit id, not by an amount and a deadline. Deposits under `KASH_DEPOSIT_MIN_KESP`, and any that fail to convert, go to review instead of credit. Same chain and asset (USDC on Arbitrum) through Dextopus was not tested before release.

Approved by the project owner on 2026-12-05: Dextopus stays, behind a fixed address on each supported chain. Released the same day.
