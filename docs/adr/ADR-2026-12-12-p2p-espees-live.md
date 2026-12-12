# ADR-2026-12-12: P2P market live on Espees

- **Status:** Approved (Option A)
- **Approved by:** Tomiwa Raphae, 2026-12-12

## Context

The app's P2P screens (`features/p2p`) run on mock data. `features/p2p/api/live.ts` returns "not connected" for every call. Backend plan D7 says P2P goes live by mapping the existing Espees market and showing Kash beside it.

What already exists:

- **Backend market** in `worldstreet-crypto-backend/src/p2p`: ads, trades, escrow, chat, disputes, expiry, payouts, Mongo store and tests. Routes live at `/v1/p2p/*` and use their own wallet-signature session (`P2P_SESSION_SECRET`).
- **Espees client** in `src/p2p/espees.ts`. It matches the Espees developer docs (read on 2026-12-12 at developers.espees.org/admin/documentation) call for call:
  - Merchant API, money in: `POST https://api.espees.org/v2/payment/product` returns `payment_ref`; the payer goes to `https://payment.espees.org/pay/<payment_ref>`; `POST /v2/payment/confirm/` returns `APPROVED`, `DECLINE`, `PENDING` or `NOT FOUND`.
  - Vending API, money out: `POST /agents/vending/createtoken` (vending wallet, PIN, unique 16 character hash, single use) then `POST /v2/vending/vend` (`user_wallet`, `amount_in_espees`).
  - Auth on every call: `x-api-key` header.
- **The market is off** because `runtime.ts` needs `P2P_ENABLED`, `P2P_SESSION_SECRET`, `ESPEES_API_KEY`, `ESPEES_MERCHANT_WALLET` and `ESPEES_VENDING_PIN`.
- **Espees developer console** (signed in as the Kash account): an API key exists on the Api Key page. The Tests page lists a test vending agent, test merchant and test user account. Dashboard shows 0 transactions.
- **Old copy**: `app/wallet/P2P.jsx` and `lib/p2p.js` are the earlier Intertrain wallet's P2P client against `/v1/p2p/*`.

How a trade works on the backend today:

1. A seller locks Espees by paying an Espees payment link. The Espees land in our merchant wallet.
2. The buyer pays naira by bank transfer straight to the seller and marks it paid.
3. The seller confirms the naira arrived and releases. We vend the Espees from our vending wallet to the buyer's Espees wallet.
4. Unpaid trades expire and the Espees go back to the seller. Disputes go to an admin. A vend with no clear answer is never retried by itself; it waits for a person.

Gaps between the app and the backend:

| App expects (`features/p2p/api/schema.ts`)                                              | Backend has                                                                                            |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Kash session (`/kash/auth/*`)                                                           | Separate P2P session (`/p2p/auth/*`)                                                                   |
| Amounts in Kash base units                                                              | Espees in hundredths (cents)                                                                           |
| Orders: `awaiting-payment`, `paid`, `payment-sent`, `completed`, `disputed`, `canceled` | Trades: `awaiting_escrow`, `awaiting_payment`, `paid`, `disputed`, `released`, `cancelled`, `refunded` |
| Merchant: completion rate, positive rate, release and pay minutes, online, reviews      | Profile: completed, cancelled, disputes lost                                                           |
| Ratings after a trade                                                                   | None                                                                                                   |
| Phoenix MFB only                                                                        | Any Nigerian bank from `/p2p/banks`                                                                    |
| No step for a seller to lock funds                                                      | Seller must pay an Espees link first                                                                   |
| Buyer receives into Kash                                                                | Buyer receives into their own Espees wallet address                                                    |

## Options

### A. Espees market as it is, under the Kash session (recommended)

Add `/kash/p2p/*` routes that call the existing `src/p2p/service.ts` with the Kash session's address. The app trades Espees for naira. Espees never become a Kash balance: sellers pay from their Espees app, buyers receive in their Espees app. The app shows naira first, Espees second.

- Cost: one backend route file and mapping, a few service fields, app schema and screen changes, Espees merchant and vending accounts.
- Gives: the market that is already built and tested, with the escrow Espees designed.

### B. Trade Kash, escrow in the Kash ledger

Drop Espees from P2P. Lock Kash in the Kash ledger and release it to the buyer's Kash balance.

- Cost: a new escrow service; the existing market is thrown away.
- Gives: a single balance. It is not an Espees integration, so it does not meet this request.

### C. Espees in, Kash out

Seller locks Espees by payment link; buyer gets Kash credited.

- Cost: Kash must buy the Espees at a rate and carry the risk. Mixes P2P with top-up.
- Gives: buyers need no Espees wallet. Too much new money logic for this step.

## Decision

Option A, in these phases. Each phase ends with `npm run check` green and the 360 px checks.

**Phase 0: accounts and keys (people, not code)**

1. Confirm with Espees that the Kash developer account has **merchant status** (money in) and **liquidity partner / vending agent status** (money out). Ask for both if not.
2. Ask Espees: is there a sandbox base URL for the test accounts on the Tests page, or do they run on `api.espees.org`? Is there a webhook for payments, or is polling `confirm` the only way? What are the fees and the vend limits?
3. Decide one wallet or two. If escrow lands in the merchant wallet but payouts leave the vending wallet, someone must move Espees between them. One wallet for both is simpler if Espees allows it.
4. Put `ESPEES_API_KEY`, `ESPEES_MERCHANT_WALLET`, `ESPEES_VENDING_WALLET`, `ESPEES_VENDING_PIN`, `P2P_SESSION_SECRET` and `P2P_ENABLED` in the backend's secret store. Never in this repo or any `NEXT_PUBLIC_` value.
5. Set `ESPEES_RETURN_URL` to a Kash page (`/p2p/return`) on web and the app's deep link on Android.

**Phase 1: backend `/kash/p2p/*` (worldstreet-crypto-backend, own ADR there if its rules ask)**

1. Routes under the Kash session: `GET offers?side=`, `GET orders`, `GET orders/:id`, `POST orders`, `POST orders/:id/{paid,release,cancel,dispute,message,rate}`, `POST orders/:id/deposit`, `POST orders/:id/pay-link`, `GET/PUT me` (bank and Espees wallet), and the same for ads if merchants post from Kash.
2. Map trades to the app's order shape. Amounts as integer strings of Espees cents. Add a naira figure for every amount.
3. Add the merchant stats the screens show, worked out from finished trades: completion rate, average release and pay minutes, last seen. Add trade ratings (good or bad, one per party per trade) and serve the positive rate from them.
4. Tests first for the mapping, the rating rule and the session check. Turn `/v1/p2p/*` off for Kash addresses or keep it for the old wallet; decide below.

**Phase 2: app (this repo)**

1. `features/p2p/api/schema.ts`: rename `kash` amounts to `espees` (bigint cents), add statuses `awaiting-escrow` and `refunded`, add `payUrl`, add `espeesWallet` and `bank` to the person's profile.
2. `features/p2p/api/live.ts`: real calls through `apiCall`, each parsed with zod. Red tests for the parsing first.
3. Mock: same new states so mock and live behave alike.
4. Screens:
   - Set up: Espees wallet address (pasted or scanned from the Espees app) and payout bank, asked once before the first trade.
   - Selling: a "Lock Espees" step that opens the Espees payment page (Capacitor Browser on Android, new tab on web), then checks the deposit on return and on an interval until confirmed or expired, with a new link when one expires or is declined.
   - Buying: show the seller's bank, "I've paid", then "Espees on the way" until released.
   - Every state has loading, empty and error screens. Naira is the main figure; Espees appear as the second line, not a ticker headline.
5. Remove the money parts of the mock that no longer match (Kash release approval). Release needs no key signature because the Espees are held by Kash, not in the person's wallet.

**Phase 3: test money, then go live**

1. Run full trades with the Espees test accounts: lock, pay, release; expire; cancel; dispute won by each side; late and wrong-amount payment refunded; vend with no answer goes to review.
2. Small real trades on production with a capped `P2P_MAX_AD_ESP` and `P2P_MAX_NGN`, then raise the caps.
3. Admin: check the dispute and review screens in the backend admin work against live data.

**Decisions this ADR asks a person to make**

- P2P bank: any Nigerian bank (backend today) or Phoenix MFB only (app today). Naira moves person to person here, not through Kash, so any bank is the natural fit.
- Old wallet: delete `app/wallet/P2P.jsx` and `lib/p2p.js` once Kash P2P is live, or keep the old wallet's market running.
- Fees: free at launch, or a spread or fee taken from the escrow.

## Consequences

- Better: P2P goes live on code that already handles escrow, expiry, disputes and payouts with tests.
- Better: Kash never holds anyone's Espees as a balance; it only holds them in escrow for the length of a trade.
- Worse: people need the Espees app and their Espees wallet address to trade.
- Worse: Kash holds Espees in escrow and must keep the vending wallet funded; a stuck vend needs a person.
- Costs: Espees merchant and vending agent status, a vending PIN kept as a secret, polling the confirm API until Espees offers a webhook.
- Removed: Kash release approval in the P2P mock; later, the old wallet's P2P client if that is the decision.
- Packages: none expected. `@capacitor/browser` only if the payment page must open in-app on Android, added in the change that uses it.

## In plain English

Two people trade Espees for naira. The seller first pays their Espees to Kash through the normal Espees payment page, so Kash holds them safely. The buyer sends naira from their bank to the seller's bank. When the seller sees the naira and taps release, Kash sends the Espees on to the buyer's Espees wallet. If the buyer never pays, the seller gets their Espees back. If they disagree, a Kash staff member looks at the evidence and decides. Kash never touches the naira, and never keeps anyone's Espees after the trade ends.

## Verification

- Backend tests for the mapping, ratings and session pass, along with the existing `p2p.test.ts`.
- App tests for live parsing pass; `npm run check` passes.
- A full test trade with the Espees test accounts shows: payment `APPROVED` on confirm, the Espees arrive in the buyer's test wallet, the dashboard on developers.espees.org counts the transactions.
- Each failure path in Phase 3 step 1 ends in the right state with the Espees where they should be.
- Screens checked at 360 px in loading, empty, error and success.
