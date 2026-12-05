# Naira balance and bill payments — plan

Written 2026-12-01 from the code in this repo, `worldstreet-crypto-backend` and `intertrain/chain`.

Goal: in the Kash wallet, a person sees **how much naira they hold** and **spends it on airtime, data, electricity and cable TV** without leaving the wallet.

---

## 1. Where we start from (what already exists)

| Piece               | What it does today                                                                                                              | Where                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Buy with naira      | One-time Flutterwave virtual account → Flutterwave confirms → K-ESP minted through the node's **naira lane** (`naira_wsk_mint`) | `app/wallet/BuyNaira.jsx`, `lib/kesp.js`, backend `src/kesp/naira/*` |
| Sell for naira      | Wallet burns K-ESP (`WithdrawMna`) to a provider's Arbitrum address → Onswitch/Centiiv pays a Nigerian bank                     | `app/wallet/Sell.jsx`, backend `src/kesp/sell.ts`                    |
| Flutterwave client  | Rates, virtual accounts, payment verification. **No bills methods yet.**                                                        | backend `src/kesp/flutterwave/FlutterwaveClient.ts`                  |
| Wallet-key sign-in  | Challenge/signature sessions (no password)                                                                                      | `lib/p2p.js`, backend `src/p2p/auth.ts`                              |
| Transfers with memo | `wallet.transfer(to, amount, { memo })`                                                                                         | `vendor/sdk/wallet.js:38`                                            |
| Activity log        | On-device list of what the app did                                                                                              | `lib/activity.js`                                                    |

Nothing for bills exists in any of the repos. The chain can **mint** on the naira lane but has **no naira-lane burn**.

Key fact: naira paid in by buyers already sits in WorldStreet's **Flutterwave NGN balance** as the backing for naira-lane K-ESP. Flutterwave's Bills API pays billers **out of that same balance**. So a bill payment never needs to cross a bridge or touch USDC: the user hands back K-ESP, Flutterwave pays the biller in naira.

---

## 2. The model: what "naira held" means

### Recommended: K-ESP shown in naira (non-custodial)

- The wallet keeps holding K-ESP on Intertrain (keys stay on the device, as today).
- The balance card gets a **₦ view**: `balance × spend rate`, e.g. **₦1,548,000** with "≈ 1,000 K-ESP · 1 K-ESP = ₦1,548". A ₦ / $ toggle remembers the choice.
- Paying a bill = sending the exact K-ESP for that bill (at a locked rate) to the WorldStreet bills treasury; the backend then pays the biller in naira.
- No new accounts, no custody of user naira, no new licence. Works on the chain as it is.

### Alternative (not recommended now): a real naira sub-account

A per-user NGN ledger on the backend (deposit by bank transfer, stays as naira, spent from the ledger). It means holding customer naira (custody, KYC per user, reconciliation, CBN e-money/PSSP questions) and a second balance that can drift from the chain. Revisit only if users ask to avoid any dollar exposure.

**Decision needed from you:** confirm the recommended model.

---

## 3. Provider

**Primary: Flutterwave Bills API** (v3). Already integrated, already funded with NGN, Nigerian billers supported.
Flow per their docs: list categories → billers → items/products → **validate customer** (meter, smartcard; not needed for airtime/data) → create payment with our own reference → verify status.

**Fallback adapter: VTpass** (airtime, data, electricity DisCos, DStv/GOtv/Startimes; sandbox + live). Built behind the same `BillRail` port so we can switch per category if Flutterwave has a biller outage, the same way the sell side switches between Onswitch and Centiiv.

Before building: confirm in the Flutterwave dashboard that Bills is enabled on the live account, which endpoint naming the account uses (older `bill-categories`/`bills` vs newer `billers/{code}/products` + orders), and the commission per biller.

---

## 4. How one payment works

```
Wallet                          Backend (bills)                         Intertrain            Flutterwave
  │ GET /bills/catalog ───────────▶ curated billers + items (cached 1h)
  │ POST /bills/validate ─────────▶ meter/smartcard → name, address ─────────────────────────▶ validate
  │ POST /bills/orders ───────────▶ lock rate, amountMicro, payTo, memo "bill:<id>", TTL 10 min
  │ transfer K-ESP (memo) ───────────────────────────────────────────▶ finalized
  │ POST /bills/orders/:id/paid {txHash}
  │                                worker: verify tx (from, to, amount, memo, finalized, unused)
  │                                create bill payment, reference = orderId ──────────────────▶ pay biller
  │                                poll status / fetch token ◀────────────────────────────────── success
  │ GET /bills/orders/:id ◀─────── delivered + token / receipt
```

### Rules that matter (same discipline as the naira buy side)

1. **A chain transfer is only accepted once:** unique index on `txHash`; it must be finalized, from the order's address, to the treasury, exactly `amountMicro`, memo `bill:<orderId>`. The wallet's `/paid` call is a hint; the worker also scans the treasury's incoming transfers, so closing the app mid-way still completes.
2. **The biller is paid at most once:** Flutterwave reference = `orderId`. On any timeout or unknown answer, look the reference up **before** retrying; never fire a second create.
3. **Rate locked at order creation**, valid for the TTL. A transfer that lands after expiry is refunded, not spent.
4. **Refunds are automatic only when the failure is certain** (Flutterwave says failed/reversed). Anything ambiguous → `review` with an alert; nothing is retried blindly.
5. **Tokens are kept:** electricity tokens and units are stored on the order and shown on the receipt; the receipt can be reopened from Activity.

### Order states

`quoted → awaiting_transfer → received → paying → delivered`
side paths: `awaiting_transfer → expired` · `received/paying → failed → refunding → refunded` · any → `review`

Every transition is compare-and-set in Mongo (as in `NairaStore.transition`), so the worker is safe to run twice.

---

## 5. Backend work (`worldstreet-crypto-backend`)

New module `src/bills/`, built like `src/kesp/naira/` (pure core + ports, tested in memory):

| File                                   | Purpose                                                                                                                                                                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.ts`                              | Quote, create, accept transfer, pay, refund, state machine. No I/O.                                                                                                                                                                            |
| `catalog.ts`                           | Curated list: airtime + data for MTN, Airtel, Glo, 9mobile; prepaid + postpaid for IKEDC, EKEDC, AEDC, IBEDC, PHED, KEDCO, EEDC, JED, KAEDCO, BEDC; DStv, GOtv, StarTimes. Everything else hidden. Cached 1h, with our own labels and min/max. |
| `flutterwave/billRail.ts`              | `BillRail` adapter: `billers()`, `items()`, `validate()`, `pay({ reference })`, `status(reference)`. Adds bills methods to `FlutterwaveClient`.                                                                                                |
| `vtpass/billRail.ts`                   | Same port, second provider (phase 5).                                                                                                                                                                                                          |
| `chainPort.ts`                         | Read a transfer by hash, list incoming treasury transfers, send a refund from the treasury key.                                                                                                                                                |
| `mongoStore.ts`, `models/BillOrder.ts` | Orders; unique indexes on `orderId`, `txHash`, provider reference. Full phone/meter numbers stored (needed for support), never logged.                                                                                                         |
| `runtime.ts`                           | Wires env; returns `null` (bills off) unless every secret is set — same pattern as `getNairaRuntime()`.                                                                                                                                        |
| `workers/billsWorker.ts`               | Every few seconds: pick up received transfers, pay, poll, refund, expire. Daily reconcile against Flutterwave bill history.                                                                                                                    |
| `api/routes/bills.ts`                  | Routes below, rate-limited like `kesp.ts`.                                                                                                                                                                                                     |

### Routes

| Method | Path                     | Notes                                                                                                                            |
| ------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/bills/config`          | `enabled`, per-category on/off, `spendRateNgnPerKesp`, limits                                                                    |
| GET    | `/bills/catalog`         | categories → billers → items (plans with prices for data/cable)                                                                  |
| POST   | `/bills/validate`        | `{ billerCode, itemCode, customer }` → `{ name, address?, minAmount? }`                                                          |
| POST   | `/bills/orders`          | `{ category, billerCode, itemCode, customer, amountNgn, wskAddress }` → `{ orderId, amountMicro, payTo, memo, expiresAt, rate }` |
| POST   | `/bills/orders/:id/paid` | `{ txHash }` — hint only                                                                                                         |
| GET    | `/bills/orders/:id`      | state, token, units, receipt fields                                                                                              |
| GET    | `/bills/me`              | history for a signed-in wallet (reuses the P2P wallet-signature session)                                                         |

### Config / secrets

`BILLS_ENABLED`, `BILLS_TREASURY_ADDRESS`, `BILLS_TREASURY_KEY` (hot key, small float of K-ESP for refunds only), `BILLS_MARKUP_NGN`, `BILLS_ORDER_TTL_MINUTES` (10), `BILLS_MIN_NGN` (50), per-category max (airtime/data ₦50,000, electricity ₦300,000, cable ₦100,000), per-address daily cap (₦500,000), `BILLS_FLOAT_ALERT_NGN`. Flutterwave keys reused.

### Money and supply accounting

- **Spend rate** = Flutterwave USD/NGN rate − `BILLS_MARKUP_NGN` (same spread logic as `pricing.ts`). Biller commissions (airtime/data typically 1–4%) are extra margin.
- **Float:** the Flutterwave NGN balance must cover bills. The worker checks it; below the alert level it alerts, below the hard floor `/bills/config` turns bills off so no one pays K-ESP for a bill we can't settle.
- **Supply:** K-ESP received in the treasury is backed by naira that has now left. Until the chain has a naira-lane burn, the treasury must **hold** it (never resell); phase 6 adds `naira_wsk_burn` to the node (mirror of `naira_wsk_mint`, operator-token gated, idempotent operation id from the order) so the naira-lane supply shrinks exactly when naira leaves.

---

## 6. Wallet work (this repo)

### 6a. Naira balance (ships first, small)

- `lib/bills.js` — client like `lib/kesp.js` (`getConfig`, `getCatalog`, `validate`, `createOrder`, `markPaid`, `getOrder`, `history`).
- `app/wallet/page.jsx` balance card: ₦ / $ toggle (persisted in `localStorage`). In ₦ mode: big figure `₦1,548,000`, sub-line `1,000 K-ESP · 1 K-ESP = ₦1,548`. Rate from `/bills/config`, refreshed with the balance; if unavailable, fall back to $ and say so.
- Holdings row for K-ESP shows the ₦ value too.

### 6b. Pay bills

- New action button **Pay** on the balance card, and a **Bills** entry in `NAV` (sidebar + mobile tab bar).
- `app/wallet/Bills.jsx` — sheet/screen in the existing design system:
  1. **Category grid:** Airtime · Data · Electricity · Cable TV.
  2. **Form per category**
     - Airtime: phone, network (suggested from prefix but always changeable — numbers are ported), amount chips ₦100/200/500/1,000/2,000.
     - Data: phone, network, plan list from catalog (name, validity, ₦).
     - Electricity: DisCo, prepaid/postpaid, meter number → validates and shows the customer name and address before anything can be paid; amount.
     - Cable: provider, smartcard/IUC → name and current bouquet; plan list.
  3. **Review:** what, for whom (validated name), ₦ amount, K-ESP to be sent, network fee, rate lock countdown.
  4. **Pay:** signs one transfer with memo, posts `/paid`, follows the order (same polling style as `BuyNaira.jsx`, survives close/reopen via `localStorage` like `kesp-order`).
  5. **Receipt:** success tick, electricity **token in large digits with Copy**, units, reference; Share. Failure → "Refunded to your wallet" or "We're checking this one" with the order id.
- **Saved recipients:** phone numbers / meters / smartcards with a nickname, on-device (`localStorage`), one tap to repeat; "My number" shortcut.
- **Activity:** new `type: "bill"` rows (icon per category, "Airtime · MTN · 0803•••4521", ₦ amount); tapping reopens the receipt.
- Insufficient balance → inline "Buy with naira" link to the existing `BuyNaira` sheet with the shortfall prefilled.

### 6c. After web

- Same feature in `intertrain-wallet-mobile` (shares `lib/bills.js` logic).
- Rebuild the static export in `out/` and deploy as today.

---

## 7. Phases

| #   | Phase               | Contents                                                                                                                                    | Ships when                                           |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 0   | Setup               | Enable Flutterwave Bills (sandbox + live), confirm endpoints and commissions, fund NGN float, create treasury key, decide limits and markup | You've answered §10                                  |
| 1   | Naira view          | `/bills/config` with spend rate; ₦ / $ toggle on the balance card                                                                           | Backend route + wallet change                        |
| 2   | Bills core          | `src/bills` core, store, Flutterwave rail, chain port, worker, routes; in-memory tests for every state and failure                          | Tests green, sandbox end to end                      |
| 3   | Airtime + data      | Wallet Bills screen for those two, saved recipients, activity, receipt                                                                      | Real ₦100 MTN airtime + small data bundle on mainnet |
| 4   | Electricity + cable | Validation step, tokens on receipt, postpaid, plan lists                                                                                    | Real ₦1,000 prepaid token + one GOtv renewal         |
| 5   | Hardening           | Auto refunds, reconcile job, float alerts and auto-off, daily caps, VTpass fallback, admin view of `review` orders                          | One week live with low caps                          |
| 6   | Clean-up            | `naira_wsk_burn` on the node; mobile app parity; raise caps                                                                                 | Node upgrade approved                                |

---

## 8. Testing

- **Core (vitest, in memory):** happy path per category; duplicate `/paid`; same tx for two orders; wrong amount/recipient/memo; transfer after expiry → refund; Flutterwave timeout then success (no double pay); definite failure → refund once; ambiguous → review; worker run twice concurrently.
- **Sandbox:** Flutterwave test billers end to end against Intertrain testnet or a test treasury.
- **Live smoke (low caps):** ₦100 airtime, smallest data plan, ₦1,000 prepaid electricity, one cable renewal; one forced failure to watch the refund.
- **Wallet:** browser check of every form, close/reopen mid-payment, insufficient balance, offline, rate expiry.

---

## 9. Risks

| Risk                                    | Mitigation                                                                        |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| Float runs out                          | Balance check before paying; alert; auto-off below floor                          |
| Biller delays (esp. electricity tokens) | Long poll window, "token on its way" state, token retrievable later from Activity |
| Paid on chain, biller fails             | Certain failures refunded automatically; ambiguous go to review with alert        |
| Wrong meter/phone                       | Validation shows the name before paying; airtime networks confirmed by the user   |
| Treasury hot key                        | Small float only, refunds only; separate from mint operator token                 |
| Rate moves                              | 10-minute lock, markup covers drift                                               |
| Abuse/fraud                             | Per-address daily cap, rate limits, per-order max                                 |

---

## 10. Decisions needed from you

1. **Naira model:** K-ESP shown in naira (recommended) or a real naira sub-account.
2. **Provider:** Flutterwave primary with VTpass fallback (recommended), or VTpass only.
3. **Pricing:** markup on the spend rate (suggest same as buy side), and whether to add a flat convenience fee on electricity/cable (suggest ₦0 at launch).
4. **Launch scope:** airtime + data first, electricity + cable second (recommended), or all four at once.
5. **Limits:** confirm per-order and daily caps in §5.
