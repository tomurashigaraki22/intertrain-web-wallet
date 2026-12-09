# Kash backend plan

Written 2026-12-05, revised the same day with the product decisions in section 14. Sources read: this repo on `feat/web-redesign` (with `main` merged up to `f93838e`), `worldstreet-crypto-backend` `main` (up to `f8a32eb`), `intertrain-wallet-mobile` `main` (up to `354fe71`), the docs in `docs/`, and the live production API at `crypto-backend.worldstreetgold.com/v1`.

Status: draft for review. Nothing here is built yet unless section 2 says so. Per AGENTS.md section 2, each phase that moves money gets its own ADR before work starts.

Goal: every screen in [flows.md](flows.md) that is not marked Coming soon runs on real money, through one backend, with the same rules for every payment: a locked quote, one approval, money moved at most once, an honest status, and a receipt.

---

## 1. Money, units and rates

**1 Kash = 1 US dollar.** Kash (K-ESP on Intertrain) is the dollar. A Kash amount _is_ a dollar amount: 831.24 Kash is $831.24, and the Kash card shows it as $831.24 (D2). The Spend card shows its money in naira (section 3).

- **Kash amounts** are `bigint` micro-dollars: 1 Kash = $1 = `1_000_000n`. The web app (`KASH_UNIT = 1_000_000n`) and the backend (`pricing.ts`, `MICRO`) already use this.
- **Naira amounts** are `bigint` kobo: ₦1 = `100n`.
- **The only rate is the dollar rate: naira per $1.** There is no separate "Kash price". Every conversion between naira and Kash is a USD/NGN conversion.

| Rate          | Meaning                                           | Live value, 2026-12-05 | Where it comes from                                          |
| ------------- | ------------------------------------------------- | ---------------------- | ------------------------------------------------------------ |
| Market rate   | What Onswitch charges per $1 of USDC delivered    | ₦1,462.92 per $1       | Onswitch quote (`marketRateNgnPerUsd`)                       |
| Buy rate      | What a person pays per $1 of Kash                 | ₦1,562.92 per $1       | Market rate + `KESP_MARKUP_NGN` (₦100)                       |
| Sell rate     | What a person gets per $1 of Kash sold            | ₦1,448.14 per $1       | Onswitch offramp quote                                       |
| Spend rate    | What $1 in Spend buys in naira (bills, transfers) | ₦1,448.14 per $1       | The sell rate: one rate for everything Spend pays (3.3)      |
| Display rates | NGN, KES, GHS, ZAR, GBP, EUR, CAD per $1          | FX feed                | Shown under the dollar figure only; never used to move money |

Conversions, integer only, always rounding against WorldStreet's loss:

```
kash_micro = kobo * 1_000_000 / buy_rate_kobo_per_usd          (round down: buyer never gets more than paid for)
kobo       = kash_micro * sell_rate_kobo_per_usd / 1_000_000   (round down: payout never exceeds what was sold)
kash_owed  = kobo * 1_000_000 / spend_rate_kobo_per_usd        (round up: a bill never costs less Kash than it should)
```

On the wire a rate is sent as `ngnPerUsd`, a decimal string with two places (`"1562.92"`), the way the backend already returns it, and parsed to `bigint` kobo-per-dollar for arithmetic.

**Frontend change this forces:** the schemas describe rates as "kobo per 1 Kash" (`payments` `Quote.rate`, `deposits` `OnrampQuote.rate`, `p2p` `Offer.rate`) and `balances.rates` lists USD as one rate among many. They become `ngnPerUsd`, USD leaves the `rates` map (it is the unit, not a rate), `KASH_VALUE_CURRENCIES` and `formatKash` show `$` first, and the mocks' `NGN_PER_KASH` constants become `NGN_PER_USD`. The numbers do not change, only what they mean and how they are named and shown.

---

## 2. What exists today

### 2.1 Production, checked live on 2026-12-05

| Endpoint                         | Answer                                                                          | Meaning                                       |
| -------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------- |
| `GET /kesp/config`               | buy `enabled: true`, ₦1,500 to ₦500,000; sell `enabled: true`, 2 to 2,000 K-ESP | **Buy and sell are live**                     |
| `GET /kesp/quote?amountNgn=5000` | market ₦1,462.92, rate ₦1,562.92, 3.19914 K-ESP                                 | Quotes work                                   |
| `GET /kesp/sell/config`          | `enabled: true`, `bankList: "onswitch"`                                         | **Sell to any bank through Onswitch is live** |
| `GET /kesp/sell/quote?amount=10` | ₦14,481.43 for $10, rate ₦1,448.14, fee ₦0                                      | Sell quotes work                              |
| `GET /bills/config`              | `enabled: false`                                                                | **Bills code is deployed but switched off**   |
| `GET /bills/catalog`             | `BILLS_UNAVAILABLE`                                                             | Same                                          |

**Why bills is off.** `src/bills/runtime.ts:233` turns bills on only when all three are set: `BILLS_ENABLED=true`, `FLUTTERWAVE_SECRET_KEY` and `BILLS_TREASURY_SECRET`. VTpass is added only if `VTPASS_API_KEY`, `VTPASS_SECRET_KEY`, `VTPASS_PUBLIC_KEY` and `BILLS_VTPASS_CONTACT_PHONE` are all set. From outside we can't tell which of these is missing; the server env will say. Bills also reports `enabled: false` when the provider float is under `BILLS_FLOAT_FLOOR_NGN` (₦50,000), so an empty Flutterwave balance has the same effect. Section 5.6 has the go-live steps.

The buy-to-sell gap is about ₦115 per $1 (₦1,562.92 vs ₦1,448.14, roughly 7.9 %). That is the round-trip cost a person sees if they add money and cash out the same day. Worth knowing when the fee numbers are reviewed.

### 2.2 Backend `worldstreet-crypto-backend`, branch `main`

The work was merged: `489346c` **Bills** and `f8a32eb` **Fiat ramp on Onswitch only** are both on `main`.

| Area                      | What it does                                                                                                                                                                                                                                                                           | Where                                                                                         | Used by Kash                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **Buy K-ESP, USDC rail**  | Quote; order with a one-time bank account; Onswitch delivers USDC on Arbitrum to the forwarding wallet; the backend deposits it into the bridge; the relayer mints K-ESP to the buyer's Intertrain address. Centiiv is a second USDC rail (via Dextopus when not on Arbitrum).         | `src/kesp/railOrder.ts`, `service.ts`, `orderState.ts`, `pricing.ts`, `onswitch/`, `centiiv/` | **Yes, the only buy path**                                    |
| Buy K-ESP, naira lane     | Flutterwave virtual account, then `naira_wsk_mint` on the node. No USDC.                                                                                                                                                                                                               | `src/kesp/naira/`                                                                             | **No** (5.2)                                                  |
| Provider switch           | Admin picks the buy and sell provider at runtime.                                                                                                                                                                                                                                      | `src/kesp/providers.ts`                                                                       | Yes, buy limited to USDC rails                                |
| **Sell K-ESP for naira**  | Bank verification (Onswitch bank list), quote, order; the wallet burns K-ESP (`WithdrawMna`) with Onswitch's Arbitrum deposit address as payout; the bridge releases that exact USDC; Onswitch pays the bank.                                                                          | `src/kesp/sell.ts`, `sellRuntime.ts`                                                          | **Yes: cash out and bank transfers** (5.4, 5.5)               |
| **Bills**                 | Catalog, customer check, order with locked rate, K-ESP transfer to the bills treasury with memo `bill:<id>`, worker pays Flutterwave or VTpass, token kept, refund only on a certain failure, `review` otherwise, float floor and alert, daily cap, optional burn. 616 lines of tests. | `src/bills/`, `models/BillOrder.ts`, `api/routes/bills.ts`                                    | **Yes** (5.6)                                                 |
| P2P market                | Ads and trades in Espees, escrow in the Espees merchant wallet, wallet-signature sign-in.                                                                                                                                                                                              | `src/p2p/`                                                                                    | Later (5.9)                                                   |
| Wallet-signature sessions | Challenge, ed25519 signature from the Intertrain key, HMAC session token naming the address.                                                                                                                                                                                           | `src/p2p/auth.ts`                                                                             | Yes, shared (4.2)                                             |
| Dextopus                  | Cross-chain conversion into Arbitrum USDC and out of it.                                                                                                                                                                                                                               | `src/crosschain/`, `src/kesp/usdcSettlement.ts`                                               | Yes (5.3, 5.7)                                                |
| Fiat ramp (`/fiat/*`)     | Clerk-authenticated buy and sell for the WorldStreet app.                                                                                                                                                                                                                              | `src/fiat-ramp/`                                                                              | **No.** Kash has no Clerk sign-in, so none of it is used here |

Not in the backend: an activity feed or notifications for Kash, a support desk, an internet-bills category, username search, a "receive exactly ₦X" sell quote.

### 2.3 Mobile wallet: how it buys K-ESP with naira

`intertrain-wallet-mobile/src/app/buy.tsx`, against `/v1/kesp`:

1. The person types a naira amount (presets ₦5,000 to ₦50,000; the client hardcodes a ₦1,500 minimum). Opened from a bill that is short, it starts at the shortfall.
2. After 450 ms without typing: `GET /kesp/quote?amountNgn=` → `{ amountNgn, amountKesp, sellRateNgnPerKesp }`, shown as "You receive" and "Rate".
3. **Continue**: `POST /kesp/orders { amountNgn, address }` → `{ orderId, quote, paymentInstructions, expiresAt }`. No sign-in: the order id is the receipt.
4. "Transfer exactly ₦X" with the bank rows from `paymentInstructions` (account number, bank, account name), tap to copy, and a countdown.
5. Polls `GET /kesp/orders/:id` every 5 s: `awaiting_payment` → `paid` → `delivering` → `delivered`; side ends `expired`, `underpaid`, `needs_review`.
6. "Close, it will still arrive": the backend worker finishes the order on its own.

The new web app does the same (5.2), through the USDC rail only.

### 2.4 The "I already have an account" flow, reviewed

Path: Welcome step 3 → **I already have an account** → `/restore` → recovery phrase → passkey → PIN → "Finding your wallet, Locking it with your PIN, Getting your balances" → Home. Back from the phrase step returns to Welcome step 3.

What is right:

- The phrase step accepts 12 or 24 words, normalises case and punctuation, checks the BIP-39 checksum, and says how many words were typed. Old Intertrain phrases are invited ("Your old phrase works here too").
- `vendor/wallet-core` derives the key with BIP-39 → path `44'/9999'/0'/0'/0'`, the same as the current Intertrain wallet, so the same phrase opens the same address. That stays the Kash address; the Spend address is the next index, `44'/9999'/0'/0'/1'` (3.1).
- Welcome only shows when the phone has no wallet; a phone with one goes to the lock screen. That matches the ADR.

Gaps to fix before it can go live:

1. **Live mode can't restore at all.** `features/vault/api/live.ts` has `isValidPhrase = () => false`, so every phrase is rejected in live mode, and `restoreWallet` is `notConnected`. The live vault needs the real check and restore: derive both keys (Kash at index 0, Spend at index 1) with `vendor/wallet-core`, encrypt them with a key from the passkey PRF or the PIN, store on the device, and sign the Spend link (3.4).
2. **The profile is invented.** The mock restores a fixed profile (`RESTORED_PROFILE`, "Ada" / `adaobi`) whatever the phrase. Live: after deriving the address, sign in (4.2) and load the profile with `GET /kash/me`, which finds the username through the registry's reverse lookup.
3. **No step for a wallet without a Kash profile.** Someone coming from the old Intertrain wallet has an address and maybe a username, but no first name, and maybe no username. Restore needs a "What should we call you?" step (reuse `name-step.tsx`, with the username prefilled when the registry has one) when `/kash/me` finds nothing.
4. **Backup state.** The mock marks a restored wallet as backed up. That is right (they just typed the phrase), and live should do the same.
5. **Wrong phrase that is still valid.** A valid phrase for an empty wallet restores an empty wallet. After restore, if neither address has a balance or history and there is no username, say so: "This phrase opened an empty wallet. If you expected money here, check the words." with Try again. Today it goes straight to Home.

Backend needs for this flow: the session challenge, `GET /kash/me`, and reverse username lookup (4.2, 5.1).

---

## 3. The money model: two balances, Kash and Spend

### 3.1 The two pockets

| Pocket    | What it is                                    | Shown as                         | Where it lives                                       | Custody                          |
| --------- | --------------------------------------------- | -------------------------------- | ---------------------------------------------------- | -------------------------------- |
| **Kash**  | Dollars to hold, send and receive             | Dollars: **$831.24**             | The wallet's main address, path `44'/9999'/0'/0'/0'` | Self-custody, keys on the device |
| **Spend** | Money set aside for daily spending in Nigeria | Naira: **₦76,027.35** (≈ $52.50) | A second address from the same phrase, `…/0'/0'/1'`  | Self-custody, keys on the device |

Both pockets hold K-ESP. Spend is not a WorldStreet account: it is a second address in the person's own wallet, derived from the same recovery phrase, so restoring the phrase restores both pockets. WorldStreet holds no customer money for either.

| Action                                                   | From           | To                                        |
| -------------------------------------------------------- | -------------- | ----------------------------------------- |
| Add money (naira or stablecoin)                          | outside        | Kash (default) or Spend, the person picks |
| Receive from a Kash user                                 | another person | Kash                                      |
| Send to a username or a crypto wallet                    | Kash           | outside                                   |
| **Move to Spend** (the flows' "Cash out")                | Kash           | Spend                                     |
| **Move to Kash**                                         | Spend          | Kash                                      |
| Bank transfer, cash out to my bank, airtime, data, bills | Spend          | outside                                   |

Moves between the pockets are ordinary Intertrain transfers between the person's own two addresses: free, signed on the device, settled in seconds, and shown in Activity as "Moved $50 to Spend".

### 3.2 Why a second address and not a naira account

A real naira balance needs a bank to hold it. Phoenix has no API yet (D5), and WorldStreet holding customer naira itself brings custody, per-person KYC and CBN licensing. A second address gives the two-balance experience now, with every decision already made still true: buying stays on the USDC rail, bank transfers stay on the Onswitch sell system, and every payment stays a transaction the person signs.

The trade-off, said plainly: Spend's naira figure follows the dollar rate. ₦76,027 today is $52.50, and if the naira weakens, the same $52.50 shows as more naira. The Spend card says so in one line ("Held in dollars, shown in naira at today's rate"). For people saving against a weak naira this is a benefit, not a cost.

When a bank with an API is signed, Spend can become a real naira account (the engine's `spend_debit` leg, 4.4) without changing any screen.

### 3.3 One rate for everything Spend pays

The Spend figure must be what the money actually buys, so every Spend outflow uses the same rate: the **spend rate = the Onswitch sell rate** (₦1,448.14 per $1 today).

- Bank transfers and cash out to a bank already sell through Onswitch at that rate.
- Bills move to it as well. Today `BILLS_MARKUP_NGN` prices bills at market minus a markup, a different number again. Since the bills treasury redeems its Kash through the same Onswitch sell (6.4), pricing bills at the sell rate makes them cost exactly what they cost us; the bills margin is the biller's commission. Set `BILLS_MARKUP_NGN` so the bills rate equals the sell rate, or replace it with a "use sell rate" setting.
- Balance shown = `spend_micro × spend_rate / 1_000_000`, rounded down.

So when Spend shows ₦76,027, a ₦76,027 transfer (plus its fee) or ₦76,027 of airtime is exactly what it can pay.

### 3.4 Keys and sign-in

- The vault derives and holds both keys. Nothing else in the app sees either.
- The person signs in with the Kash key (4.2). Once, at create or restore, the vault also signs a **link** message with the Spend key (`kash-spend-link/v1\n<kashAddress>\n<spendAddress>\n<timestamp>`). The server stores the pair, so it can show the Spend balance and accept Spend-funded orders only from that address.
- Existing Intertrain wallets restored into Kash get a Spend address automatically (index 1 of the same phrase) and start with ₦0 in Spend.

### 3.5 D1, restated

One payment engine, funding legs by pocket:

- **`kash_transfer`**: signed operations from the Kash address (sends to people and wallets, card funding later).
- **`spend_transfer`**: signed operations from the Spend address (bills, bank transfers, cash out to a bank).
- **`spend_debit`**: reserved for a future custodial naira account; not built.

---

## 4. Backend shape

### 4.1 One backend, one facade module

Everything goes into `worldstreet-crypto-backend`, which already has the providers, chain ports, workers, Mongo and the deploy. New module `src/kash/`, routes under `/v1/kash/*`, reusing `src/kesp`, `src/bills` and `src/crosschain`. The existing `/v1/kesp/*` and `/v1/bills/*` routes stay unchanged because the mobile app and the legacy web screens use them.

```
src/kash/
  auth/          wallet-signature sessions (moved out of src/p2p/auth.ts, shared)
  intents/       signed payment intents: verify, replay protection
  engine/        the payment-order state machine for every outgoing payment (4.4)
  ledger/        double-entry journal for fees, floats and treasuries (4.5)
  fees/          one fee schedule (section 6)
  rates/         dollar rate, buy, sell and spend rates, display rates
  profiles/      names, avatars, usernames, recents, saved recipients
  balances/      Kash and Spend, both from the chain
  activity/      one feed from every module's orders plus chain transfers
  notifications/ in-app list, web push, Expo push
  deposits/      naira buy over the USDC rail, stablecoin deposit addresses
  send/          username directory, wallet sends through Dextopus
  transfers/     bank transfers over the Onswitch sell system
  support/       chat, tickets, call backs, and the reply desk
api/routes/kash/*.ts
workers/kashWorker.ts
```

Each module follows the existing pattern: a pure `core.ts` with ports, a `runtime.ts` that returns `null` (feature off) unless every secret is set, a Mongo store with compare-and-set transitions, and in-memory tests.

### 4.2 Identity: the wallet is the account

No passwords, no phone sign-up, no Clerk.

- **Session:** `POST /kash/auth/challenge { address }` → `{ challenge }`; the vault signs it; `POST /kash/auth/verify { address, publicKey, signature }` → `{ token, expiresAt }`. This is `src/p2p/auth.ts`, generalised. 7 days, refreshed on use, revocable per device.
- **Profile:** first name, last name, avatar seed, username, keyed by the Kash address, with the linked Spend address (3.4). No email or phone.
- **Spend link:** `POST /kash/me/spend-link { spendAddress, spendPublicKey, timestamp, signature }`, signed with the Spend key, accepted once per Kash address (re-linking the same address is a no-op).
- **Username:** move `server/name_service.py` into the backend (`src/kash/profiles/names.ts`, Mongo, unique index), keep its signed-claim message (`intertrain-username/v1\n<name>\n<address>\n<timestamp>`) so existing claims stay valid, import the SQLite data once, and add prefix search for Send.

### 4.3 Server-side approval: every money move is signed

The app's passkey or PIN approval happens on the device. Under D1's launch leg, every payment is already a chain operation the vault signs after approval: an Intertrain transfer (bills, sends to people) or a `WithdrawMna` burn (bank transfers, cash out, wallet sends). The chain signature is the server's proof.

The order itself is tied to that signature: the server only accepts a funding transaction whose amount, destination and memo or payout address match the order exactly, from the right pocket's address (Kash or the linked Spend address, by kind), and never used before. For actions with no chain operation (saving a recipient, changing a profile) the session is enough. When `spend_debit` arrives, it adds a signed intent (`kash-intent/v1`, address, kind, quote id, amount, recipient hash, nonce, expiry) checked the same way.

### 4.4 The payment engine

The client already has one pipeline (details → amount → review → approve → processing → receipt). The server mirrors it:

```
quote ──▶ order (rate locked) ──▶ funded ──▶ paying ──▶ delivered
              │                     │           │
              └─▶ expired           │           ├─▶ failed ──▶ refunding ──▶ refunded
                                    └───────────┴─▶ review (a person looks)
```

- **Quote:** `POST /kash/quotes { kind, amount, recipient }` → `{ quoteId, fee, total, debitKash, ngnPerUsd, expiresAt }`. The review screen locks it for 30 s and re-quotes.
- **Order:** `POST /kash/payments { quoteId, … }` → the funding instruction, always naming which pocket signs it: for bills `{ payTo, amountMicro, memo }`; for bank transfers `{ payout, amountMicro }` for the `WithdrawMna`. The order holds the rate for its funding window (10 minutes), longer than the 30-second review lock, because a chain operation takes time to finalise.
- **Funded:** the worker sees the exact chain operation.
- **Paying:** the provider call, with our order id as its reference. Before treating any error as final, look the reference up. Never send a second create.
- **Delivered, failed, review:** as `src/bills/core.ts` does today. Refunds only when the failure is certain.

The engine is `src/bills/core.ts`, generalised: its state machine, compare-and-set store, chain port and review handling move to `src/kash/engine`, and bills becomes the first provider leg. Bank transfers are the second (they wrap `src/kesp/sell.ts`). Bills keeps its own routes.

### 4.5 The ledger

A double-entry journal (`LedgerTx` with balanced `LedgerLine`s), append-only, amounts as strings of `bigint`, used from day one because fees, floats and refunds need an audit trail:

| Account                 | Meaning                                   |
| ----------------------- | ----------------------------------------- |
| `float:flutterwave:ngn` | Naira at Flutterwave that pays bills      |
| `float:vtpass:ngn`      | Naira at VTpass                           |
| `treasury:bills:kash`   | Kash received for bills, not yet redeemed |
| `treasury:fees:kash`    | Kash fees received                        |
| `inflight:onswitch:usd` | Burned Kash whose USDC is with Onswitch   |
| `revenue:fees:<kind>`   | Fees earned                               |
| `revenue:spread:<kind>` | Rate markup earned                        |
| `user:<address>:spend`  | Reserved for `spend_debit`                |

Every engine transition that moves money writes its journal transaction in the same Mongo transaction as the state change. A daily job checks floats against provider balances and treasuries against the chain.

---

## 5. Features

Endpoints are under `/v1`. Each feature lists what the app calls, the endpoints, how the money moves, what exists, and what's missing.

### 5.1 Accounts, profile, usernames, restore

App: `features/account` (`getAccount`, `updateProfile`), `features/vault` (`checkUsername`, and the restore gaps in 2.4).

| Method | Path                      | Notes                                                         |
| ------ | ------------------------- | ------------------------------------------------------------- |
| POST   | `/kash/auth/challenge`    | 4.2                                                           |
| POST   | `/kash/auth/verify`       | 4.2                                                           |
| POST   | `/kash/auth/logout`       | Revokes this device's session                                 |
| GET    | `/kash/names/check/:name` | `{ isAvailable, suggestions[] }`                              |
| POST   | `/kash/names/claim`       | Signed claim                                                  |
| POST   | `/kash/me/spend-link`     | Links the Spend address, signed with the Spend key (3.4)      |
| GET    | `/kash/me`                | Profile, or `404` when this address has none (restore step 3) |
| PUT    | `/kash/me`                | Create or update the profile                                  |

Create: both keys on the device → sign in → link Spend → claim username → save profile. Restore: both keys on the device → sign in → link Spend (no-op if already linked) → `GET /kash/me` → profile found, Home; not found, the name step.

The account schema has `tier`. With verification Coming soon (D10), every person is tier 0 and limits are flat (5.12).

### 5.2 Add money with naira: USDC rail only

App: `features/deposits` (`getOnrampQuote`, `reportBankTransfer`, `getDepositAccount`).

**Rule: buying Kash with naira always goes through the USDC rail.** Naira goes to Onswitch, Onswitch delivers USDC on Arbitrum to the forwarding wallet, the forwarding wallet deposits it into the bridge, the relayer mints Kash. Every Kash bought is backed by USDC in the bridge.

Backend changes for this rule:

1. Remove `flutterwave` from the buy providers the switch accepts (`BUY_PROVIDERS` in `src/kesp/providers.ts`, `KESP_BUY_PROVIDER` in env), so no admin can route a buy to the naira lane. Centiiv stays as the second USDC rail.
2. Leave `src/kesp/naira/` in place but unreachable from any buy route until it is deleted (AGENTS.md section 6 in the backend's own rules applies there).

Flow (D3: one-time account per order):

1. Amount in naira → `GET /kash/deposits/naira/quote?kobo=` → `{ kobo, fee, kash, ngnPerUsd, expiresAt }` (wraps `/kesp/quote`). Shown as "You get $3.19" with the rate "₦1,562.92 = $1" and the fee (6.2).
2. **Continue** → `POST /kash/deposits/naira/orders { kobo }` (the session gives the address) → `{ orderId, account { accountNumber, accountName, bankName }, kobo, kash, expiresAt }`. The server pulls the bank rows out of the provider's `paymentInstructions`, so neither app parses provider shapes again.
3. Account screen: transfer exactly this amount before the countdown ends. "I've sent it" only moves the app to the pending screen.
4. `GET /kash/deposits/naira/orders/:id` → `pending | credited | expired | underpaid | review`. Activity shows it as pending from step 2.

**Which pocket it lands in.** The order takes `pocket: "kash" | "spend"` and uses that pocket's address as the mint destination. Add money opens on Kash; "Add naira to Spend" (from the Spend card, or from a bill or transfer that is short) opens on Spend with the shortfall filled in. Same USDC rail, same rate, the Kash simply lands at the other address. In Spend it shows as naira at the spend rate, so the person sees "You paid ₦5,000, Spend shows ₦4,632": the buy-to-sell gap from 2.1 is visible at once. The quote screen states it before they pay.

**Frontend change this forces:** the app shows the account before the order exists (`getDepositAccount` first). It becomes: quote → create order → show the account the order returned. `getDepositAccount` is removed.

Rules kept from `src/kesp`: credit only after the provider confirms, Kash rounds down, delivery at most once, money after expiry goes to review.

Min and max come from `/kesp/config` (live: ₦1,500 to ₦500,000), never hardcoded in either app.

### 5.3 Add money with stablecoins (D4: Dextopus-managed)

App: `getDepositAddress(token, network)` → `{ address, minimum, confirmations }` for USDT and USDC on Base, Arbitrum, Polygon, Ethereum and Tron.

- Each person gets a Dextopus deposit address per network and token. Dextopus converts what arrives into USDC on Arbitrum at the forwarding wallet, then the existing bridge forward and mint run (`settleFromSwap` already does this for Centiiv).
- Arbitrum USDC can skip Dextopus and use the bridge directly when the address is a contract deposit the app makes; a transfer from an exchange uses the Dextopus address like the rest.

| Method | Path                                            |
| ------ | ----------------------------------------------- |
| GET    | `/kash/deposits/crypto/address?token=&network=` |
| GET    | `/kash/deposits/crypto`                         |

Below the minimum: shown as "too small to add" in Activity and held for support; never lost silently. A failed conversion goes to review.

### 5.4 Moving between Kash and Spend, and cash out to my bank

**Move to Spend** (the flows' "Cash out", `kind: "cash_out"`) and **Move to Kash**: amount → review ("$50 to Spend, shows as ₦72,407") → approve → the vault signs a transfer between the person's own two addresses. Free. No backend order: the chain watcher records it in Activity as an internal move. `features/balances` `moveBalance` becomes this (it already exists in the app as a mock).

**Cash out to my bank**: from Spend, the same flow as 5.5 with the person's own account as the recipient.

### 5.5 Transfer to a Nigerian bank account

App: `features/transfers` (`getBanks`, `getRecipients`, `resolveAccount`, `saveRecipient`), payments `kind: "transfer"`.

**How it works: it is a signed sale of the Spend pocket's Kash through the Onswitch sell system, and the person sees an ordinary bank transfer from Spend.** They pick a bank, enter the account number, see the account holder's name, type the naira amount, approve with their passkey or PIN, and see "Sent ₦20,000 to Chidi Okafor, GTBank". Under it:

```
App                         Backend (kash/transfers)              Intertrain + bridge        Onswitch
 │ GET /kash/banks ─────────▶ Onswitch bank list (cached 1 h)
 │ POST /kash/banks/resolve ▶ verify account ─────────────────────────────────────────────▶ name
 │ POST /kash/quotes ───────▶ "receive exactly ₦20,000": USDC needed, fee, ngnPerUsd, 30 s lock
 │ approve (passkey or PIN)
 │ POST /kash/payments ─────▶ open the offramp ──────────────────────────────────────────▶ deposit address
 │                            ◀── { payout, amountMicro, feeMicro, expiresAt }               + exact USDC
 │ vault signs WithdrawMna from Spend (amountMicro, payout) ▶ burn; bridge releases USDC ───▶ deposit address
 │ vault signs fee transfer from Spend (feeMicro, fee:<id>) ▶ fee treasury
 │ POST /kash/payments/:id/funded { operationId }  (a hint; the worker finds it anyway)
 │                            worker follows the offramp ◀───────────────────────────────── paid to the bank
 │ GET /kash/payments/:id ──▶ processing → delivered (bank reference on the receipt)
```

Details that matter:

- **Exact naira for the recipient.** `src/kesp/sell.ts` quotes from a Kash amount (`quote(amountUsdc)` → `receiveNgn`). A transfer is typed in naira, so add `quoteForNgn(kobo)`: Kash needed = `ceil(kobo × 1,000,000 / sell rate)`, then re-quote that Kash amount and step up by one micro until `receiveNgn ≥ kobo`. The recipient gets at least what was typed, at most a few kobo more.
- **The exact-amount rule stays.** Onswitch needs the exact USDC on Arbitrum, and the bridge releases exactly what is burned, so the burn must match `amountMicro` to the micro-unit. `sell.ts` already refuses anything else.
- **The fee** (₦10, ₦25 or ₦50 by amount, section 6) can't be inside the burn without breaking that rule. It is a second, ordinary Intertrain transfer to `treasury:fees` with memo `fee:<orderId>`, signed in the same approval. The engine treats the order as funded only when both have landed. If the burn lands and the fee doesn't within the window, the transfer still goes out and the fee is written off and logged: the person's money must not be stuck over a ₦10 fee.
- **Limits from the rail.** Live sell limits are 2 to 2,000 K-ESP, so the smallest transfer is about ₦2,900 and the largest about ₦2.9 million at today's rate. Transfers under the minimum need Onswitch to lower it, or a different rail. Ask Onswitch (open item, 14).
- **Banks (D5).** No Phoenix API yet, so the bank list is Onswitch's, which covers Nigerian banks generally. The app's "Phoenix only" restriction is lifted until Phoenix has an API; then this becomes a product call.
- **Saved recipients** live on the server so they follow the person to a new phone: `GET` / `POST` / `DELETE /kash/recipients`.

States the person sees: Sending → Sent (with the bank's reference), or Failed with "Your ₦20,000 is back in Spend" when Onswitch refunds, or "We're checking this one" with the reference when it goes to review.

### 5.6 Bills: airtime, data, electricity, cable TV, internet

App: `features/bills` (`getRecentNumbers`, `getDataPlans`), payments `kind: airtime | data | electricity | cable | internet`.

**Status:** code merged and deployed; switched off in production (2.1).

**To switch it on:**

1. Set `FLUTTERWAVE_SECRET_KEY` (the live key, Bills enabled on the Flutterwave account) and `BILLS_TREASURY_SECRET` (a new Intertrain key used only for bills), then `BILLS_ENABLED=true`.
2. Fund the Flutterwave NGN balance above `BILLS_FLOAT_ALERT_NGN` (₦500,000), and VTpass if it is used. Under the USDC-only rule there is no naira-lane money sitting at Flutterwave any more, so the float is funded by selling USDC (6.4).
3. Optional second provider: the four VTpass settings, then `npm run bills:check -- --provider vtpass` against the sandbox.
4. Keep `BILLS_BURN_ENABLED=false` (see below).
5. Live smoke with low caps: ₦100 MTN airtime, the smallest data plan, a ₦1,000 prepaid token, one GOtv renewal, and one forced failure to watch the refund.

**Burn must stay off.** The burn address made sense for naira-lane Kash, which was backed by naira that left with the bill. Kash bought over the USDC rail is backed by USDC in the bridge. Sending it to the burn address leaves that USDC locked in the bridge forever: WorldStreet would lose a dollar per Kash. Instead, the bills treasury **redeems** what it collects: a `WithdrawMna` burn through the bridge releases the USDC, which is sold through Onswitch into the naira account that funds Flutterwave and VTpass. That one job (6.4) both removes the Kash from circulation and refills the float.

**Gaps to close:**

1. **Internet** (Smile, Spectranet, ipNX): add `internet` to `BILL_CATEGORIES` and the catalog. VTpass carries Smile and Spectranet; confirm ipNX.
2. **Routes the new app uses:** `/kash/payments` with a bills kind calls the bills core; `/kash/bills/catalog` returns the app's shapes (data plans with `kobo`, `validity`, `days`, `isPopular`; billers keyed by the `BRANDS` ids such as `mtn`, `ikedc`, `dstv`).
3. **Recent numbers:** `GET /kash/bills/recents` from the person's delivered orders (`/bills/me` already lists them by session).
4. **Network detection** from the number's prefix, on the server so app and server agree; the person can always change it.
5. **Receipt:** electricity token and units in `PaymentResult.extra`.
6. **Paid from Spend, shown in naira:** the review says "₦2,000 airtime, from Spend". The order's funding transfer comes from the linked Spend address.
7. **Bills rate:** price bills at the spend rate (3.3), so a bill costs exactly what Spend shows.

### 5.7 Send

**To a Kash user (username).** An ordinary Intertrain transfer from Kash to the other person's Kash address, signed on the device, free. Money received from people always lands in Kash. Backend: `GET /kash/people?query=` (prefix search over usernames and names, at most 8, only people who chose to be findable), `GET /kash/people/:username` (the address), `GET /kash/recents`. After the transfer the app posts `{ txHash }` as a hint so the receiver's notification goes out at once; the chain watcher finds it anyway.

**To a crypto wallet (Dextopus).** App: `getWalletQuote(token, network)` → `{ perKash, networkCost, minutes }`. The vault burns Kash (`WithdrawMna`) with payout to a Dextopus deposit address opened for this order; the bridge releases USDC on Arbitrum; Dextopus converts and delivers to the recipient's address on their network.

| Method | Path                           | Notes                                                                        |
| ------ | ------------------------------ | ---------------------------------------------------------------------------- |
| GET    | `/kash/send/wallet/quote`      | token, network, amount in dollars → they receive, network cost, minutes, fee |
| POST   | `/kash/send/wallet/orders`     | recipient address → `{ orderId, payout, amountMicro, feeMicro, expiresAt }`  |
| GET    | `/kash/send/wallet/orders/:id` | status, with the destination chain's tx hash                                 |

Fee as a second signed transfer, like bank transfers. Address checked for the network before anything opens; a failed or refunded conversion goes to review.

### 5.8 Activity and notifications

App: `features/activity`, `features/notifications`.

- **Activity:** one read model, `KashActivity`, written by every module when an order changes state, plus a chain watcher for transfers to and from both of each person's addresses. A transfer between someone's own Kash and Spend shows once, as a move (`direction: "internal"`), not as money out and money in. Rows in the `activitySchema` shape, with the dollar amount (`kash`) first and the naira amount (`kobo`) for naira flows. Paged, filtered (all, in, out, bills), searchable.
- **Notifications:** money in, payment done or failed, new device sign-in, with an `href` into the app. Web push (VAPID) for the web app and Expo push for mobile (the `Device` model exists). The unread count goes in `/kash/me`.

| Method | Path                                |
| ------ | ----------------------------------- |
| GET    | `/kash/activity?cursor=&filter=&q=` |
| GET    | `/kash/activity/:id`                |
| GET    | `/kash/notifications`               |
| POST   | `/kash/notifications/:id/read`      |
| POST   | `/kash/notifications/read-all`      |
| POST   | `/kash/devices`                     |

### 5.9 P2P market: later (D7 decided)

Not in the first phases. When it comes: `/kash/p2p/*` maps the existing Espees market (`src/p2p`: ads, trades, Espees escrow, chat, disputes) to the app's schema, and every Espees figure is shown with its Kash (dollar) value beside it. The app's P2P screens keep their mock until then.

### 5.10 Support (D9: our own desk)

App: `features/support`: chat (en, pcm, yo, ha, ig, fr), tickets (`KSH-00000`), call backs, receipt references (`KSH…`).

Customer side, under the person's session:

| Method | Path                     |
| ------ | ------------------------ |
| GET    | `/kash/support/chat`     |
| POST   | `/kash/support/chat`     |
| GET    | `/kash/support/tickets`  |
| POST   | `/kash/support/tickets`  |
| GET    | `/kash/support/callback` |
| POST   | `/kash/support/callback` |
| DELETE | `/kash/support/callback` |

**Reply desk, as decided: no login, on a random route.** A small page served by the backend at `/support-desk/<secret>/`, where `<secret>` is a long random value from env (`SUPPORT_DESK_PATH`, at least 32 random characters). It lists open chats, tickets and call backs, shows each conversation with the person's references resolved to their orders (state history, amounts, provider references), and posts replies that appear in the person's chat.

A secret URL is a password that shows up in browser history, screenshots and shared links. Whoever has it can read customer conversations and reply as Kash. To keep that acceptable:

- Rotate `SUPPORT_DESK_PATH` from env at any time; the old path stops working at once.
- No phone numbers, account numbers or meter numbers in full on the desk: masked except the last 4 digits.
- The desk can reply and close; it cannot refund, retry or change any order. Money actions stay in the authenticated admin API.
- `noindex`, no links to it from anywhere, its own rate limit, and every reply logged with time and IP.
- Optional allowlist of office IPs (`SUPPORT_DESK_IPS`) when the team works from fixed addresses.

Upgrade path when the team grows: put the same desk behind the existing admin sign-in.

### 5.11 Coming soon

These screens show **Coming soon** in the app and get no backend work in this plan:

| Feature            | Decision | What the app shows                                                    |
| ------------------ | -------- | --------------------------------------------------------------------- |
| Kash Card          | D8       | The Cards tab shows the card art with "Coming soon"; no ordering flow |
| Send abroad        | D6       | Coming-soon screen (already the case per flows.md)                    |
| Verification tiers | D10      | Limits sheet shows the flat limits only; no "verify to raise" step    |

flows.md and the money-movement ADR say no coming-soon screens on paths that have a screen. These decisions override that for the features above; flows.md is updated in the same change.

### 5.12 Limits

With verification Coming soon, limits are flat, per address, daily (midnight Lagos), set in `KashSetting`: bank transfers, bills, sending Kash to wallets. `GET /kash/limits` returns used and remaining per kind for the limits sheet. Bills already enforces `BILLS_DAILY_CAP_NGN`; the transfer limit sits under Onswitch's own.

---

## 6. Fees (D11 and D12 decided)

### 6.1 The schedule

Kash fees are in dollars, naira fees in naira.

| What                         | Fee                                                                | How it is charged                                    |
| ---------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------- |
| Add money, naira             | The ₦100-per-$1 markup on the buy rate, shown as a fee             | In the rate                                          |
| Add money, stablecoin        | Network and Dextopus conversion cost passed through; no Kash fee   | Taken from what arrives                              |
| Send to a username           | Free                                                               |                                                      |
| Move between Kash and Spend  | Free                                                               |                                                      |
| Send to a crypto wallet      | 0.5 %, min $0.30, max $100, plus network cost                      | Second signed transfer to the fee treasury           |
| Cash out to my bank          | Same tiers as a bank transfer                                      | Second signed transfer from Spend                    |
| Bank transfer                | ₦10 up to ₦5,000; ₦25 up to ₦50,000; ₦50 above                     | Second signed transfer from Spend, at the spend rate |
| Airtime, data                | ₦0; margin from the biller commission                              | None                                                 |
| Electricity, cable, internet | ₦0 at launch; margin from the biller commission                    | None                                                 |
| P2P, Card, Send abroad       | Coming soon or later; ₦0 when they launch, revisited after a month |                                                      |

### 6.2 One place to set them, honest display

- `src/kash/fees/schedule.ts`: per kind, a rule of `flat`, `bps` with `min` and `max`, or `tiers`, in the amount's own unit. Overrides in `KashSetting`, every change audit-logged.
- `GET /kash/config` returns the schedule so the app shows what the server charges. The mocks keep a copy for mock mode only, matched by a test.
- Every quote returns `fee` explicitly. For margins inside a rate (naira buy, bills), `fee` is what the person pays minus what they'd get at the market rate, so review shows "Fee ₦312" instead of hiding it in the rate.
- Fees go to `revenue:fees:<kind>`, spreads to `revenue:spread:<kind>`, in the same journal transaction as the payment.
- A refund returns the fee, unless the person's own mistake caused the failure and the provider kept the money.

### 6.3 What changes from today

The web mocks charge 1 % (min ₦100, max ₦2,000) to add money and a flat 0.3 Kash to send to a wallet; the backend charges a ₦100 markup and the WorldStreet app 0.5 % capped at $100. The schedule above replaces all of them, and the mocks are updated to match it.

### 6.4 Treasury: keeping the naira float funded

Under the USDC-only rule, naira for bills comes from selling USDC:

1. The bills treasury collects Kash from bill orders (5.6).
2. An hourly job (above a minimum batch) redeems it: `WithdrawMna` burn through the bridge, the released USDC to an Onswitch offramp, naira paid into the account that tops up Flutterwave and VTpass.
3. Ledger: `treasury:bills:kash` → `inflight:onswitch:usd` → `float:flutterwave:ngn`. With bills priced at the sell rate (3.3) the redemption roughly breaks even; the bills margin is the biller commission, booked to `revenue:fees:bills` when the provider reports it. Any rate drift between order and redemption goes to `revenue:spread:bills`, positive or negative.
4. Float alerts as today; a human tops up from WorldStreet's own funds if redemptions lag.

---

## 7. Data model (new collections)

| Collection                                              | Key fields and indexes                                                                                                                         |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `KashProfile`                                           | `address` (unique), `spendAddress` (unique), names, `username` (unique, lowercase), `avatarSeed`, `findable`                                   |
| `KashSession`                                           | `tokenHash` (unique), `address`, `deviceId`, `expiresAt` (TTL), `revokedAt`                                                                    |
| `KashQuote`                                             | `quoteId` (unique), `address`, `kind`, request hash, `fee`, `total`, `debitKash`, `ngnPerUsd`, `expiresAt` (TTL)                               |
| `KashPayment`                                           | `orderId` (unique), `address`, `kind`, `state`, funding operation ids (unique, sparse), `providerReference` (unique per provider), `history[]` |
| `LedgerTx`, `LedgerLine`                                | `txId` (unique), `orderId`, `account`, `amount` (string bigint), `unit`; index on `account, at`                                                |
| `KashRecipient`                                         | `address`, `kind` (bank, phone, meter, smartcard), fields, `nickname`; unique on `address + kind + account`                                    |
| `KashActivity`                                          | `address`, `at`, `kind`, `status`, `sourceId` (unique)                                                                                         |
| `KashNotification`                                      | `address`, `at`, `isRead`, `href`                                                                                                              |
| `KashDevice`                                            | `address`, push endpoint or Expo token, platform, last seen                                                                                    |
| `KashDepositAddress`                                    | `address`, `network`, `token`, `depositAddress` (unique), Dextopus id                                                                          |
| `KashTicket`, `KashChat`, `KashCallback`, `KashDeskLog` | support records and desk replies                                                                                                               |
| `KashSetting`                                           | fee overrides, kill switches per kind, limits                                                                                                  |

Reused: `KespOrder`, `KespSellOrder`, `BillOrder`, `KespSetting`, `Device`. Phone, meter and account numbers are stored (support needs them), encrypted at field level, masked everywhere they are shown except the order detail, and never logged.

---

## 8. Workers, reconciliation, review

One process, `workers/kashWorker.ts`, next to `kespWorker`, with a lock per job:

| Job                | Every | Does                                                                                                        |
| ------------------ | ----- | ----------------------------------------------------------------------------------------------------------- |
| Chain watcher      | 5 s   | Transfers and burns funding orders; transfers to, from and between each person's two addresses for Activity |
| Engine tick        | 5 s   | Funded → paying, polls providers, completes, refunds, expires                                               |
| Deposit watcher    | 15 s  | Stablecoin deposits: confirmations, conversion, forward, mint                                               |
| Provider requery   | 1 min | Anything in `paying` or `refunding` past its window: ask the provider by reference                          |
| Float and treasury | 5 min | Flutterwave, VTpass, treasury balances against alert and floor; auto-off below floor                        |
| Bills redemption   | 1 h   | 6.4                                                                                                         |
| Daily reconcile    | daily | Ledger vs provider statements vs chain; any difference opens a review item                                  |

**Review queue:** orders in `review` or `needs_review`, reconcile differences and unmatched webhooks land in one admin queue with the full history, the provider's raw answers and the chain operation. Actions: retry the provider leg (only after a requery shows nothing exists), refund, mark delivered with a note. Audit-logged, and a second admin for amounts over a threshold.

---

## 9. Security

- **Keys:** the wallet key never reaches the server. Server hot keys (bills treasury, fee treasury, forwarding wallet) each hold a small float, one per purpose, read once into the signer, never logged.
- **Every money move is a chain operation the vault signed** (4.3), matched exactly to its order, each operation id used once.
- **Idempotency:** `Idempotency-Key` on every creating POST, responses kept 24 h.
- **Webhooks:** signature checked, stored once by event id, treated as a hint and confirmed by requery before money moves.
- **Rate limits** per IP and per address on every route, tighter on name checks, quotes and orders.
- **Kill switch per kind** in `KashSetting`.
- **Bridge:** every Kash is now USDC-backed through it. Move ownership to a multisig, split the relayer key, and audit the contract before volume grows (open in arbitrum-lane.md).
- **Support desk:** section 5.10.
- **CORS:** the Kash web origins and the mobile app only.

---

## 10. Operations and admin

- **Config:** each module returns `null` unless fully configured; `GET /kash/config` tells the app which features are on, and the app shows a plain "not available right now" state for the rest.
- **Admin API (authenticated):** provider switches (buy limited to USDC rails), fee schedule, limits, kill switches, review queue, order search by reference, phone, meter, account or address, ledger and float views.
- **Alerts** (to the `BILLS_ALERT_WEBHOOK_URL` channel): float low, treasury low, review item opened, provider error rate, reconcile difference, worker stalled.
- **Runbooks** in the backend's `docs/runbooks/`: provider outage, float top-up, stuck order, manual refund, key rotation, desk URL rotation.

---

## 11. Wiring the web app

One HTTP client in `api/http.ts` (base URL from `config/env.ts`, session token, idempotency key, readable errors, decimal strings to `bigint`). Then each `live.ts` is filled in and parsed with its schema.

| Feature       | `live.ts` function                                             | Endpoint                                              | Phase |
| ------------- | -------------------------------------------------------------- | ----------------------------------------------------- | ----- |
| vault         | `checkUsername`, `restoreWallet`, `isValidPhrase`              | `/kash/names/check`, `/kash/me`; derivation on device | 1     |
| account       | `getAccount`, `updateProfile`                                  | `/kash/me`                                            | 1     |
| balances      | `getBalances`                                                  | `/kash/balances`                                      | 1     |
| deposits      | `getOnrampQuote`, create order, order status                   | `/kash/deposits/naira/*`                              | 1     |
| send          | `getRecents`, `findPeople`                                     | `/kash/recents`, `/kash/people`                       | 1     |
| activity      | `getActivity`, `getActivityItem`                               | `/kash/activity*`                                     | 1     |
| payments      | `getQuote`, `pay`                                              | `/kash/quotes`, `/kash/payments`                      | 2     |
| bills         | `getRecentNumbers`, `getDataPlans`                             | `/kash/bills/*`                                       | 2     |
| transfers     | `getBanks`, `resolveAccount`, `getRecipients`, `saveRecipient` | `/kash/banks*`, `/kash/recipients`                    | 2     |
| deposits      | `getDepositAddress`                                            | `/kash/deposits/crypto/address`                       | 3     |
| send          | `getWalletQuote`                                               | `/kash/send/wallet/*`                                 | 3     |
| notifications | all                                                            | `/kash/notifications*`                                | 3     |
| support       | all                                                            | `/kash/support/*`                                     | 3     |
| p2p           | all                                                            | `/kash/p2p/*`                                         | later |

Frontend changes the backend forces, each a separate small change in this repo:

1. Rates become dollar rates (`ngnPerUsd`), balances show in dollars (section 1, D2).
2. Two balances: Kash in dollars, Spend in naira at the spend rate with the "held in dollars" line; Move to Spend and Move to Kash; Add money asks which pocket; bills, airtime, data and transfers pay from Spend; cash out to my bank (section 3, 5.4).
3. Vault: derive and keep two keys, sign the Spend link. Restore: live derivation, profile from the server, name step when there is none, empty-wallet notice (2.4).
4. Deposits: order before account (5.2).
5. Payments: `pay` returns a funding instruction; the processing screen has the vault sign the transfer or `WithdrawMna` (plus the fee transfer), then follows the order.
6. Transfers: bank list from the server, no Phoenix-only restriction (5.5).
7. Cards, Send abroad, verification: Coming soon (5.11), flows.md updated.

---

## 12. Testing

- **Core, in memory, per module:** happy path; duplicate requests; one operation for two orders; wrong amount, sender, destination, memo or payout address; funding after expiry; burn landed without the fee; provider timeout then success (no double pay); certain failure (refund once); ambiguous (review); worker run twice at once; ledger always balances.
- **Rates:** exact `bigint` tests for each conversion in section 1, including the rounding direction, and for `quoteForNgn` (recipient never gets less than typed).
- **Contract:** every `/kash/*` response parses with this repo's zod schemas, run in the backend's CI.
- **Sandboxes:** Onswitch, Flutterwave, VTpass, Dextopus, against Intertrain testnet.
- **Live smoke, low caps:** ₦5,000 buy; ₦100 airtime; smallest data plan; ₦1,000 prepaid token; one cable renewal; one move of $5 to Spend and back; one ₦3,000 bank transfer to another person from Spend; one forced failure to watch the refund.
- **Web app:** each feature on `NEXT_PUBLIC_DATA_SOURCE=live` against staging at 360 px: success, empty, error, slow. Restore with an old 24-word Intertrain phrase (same Kash address, a new empty Spend), a fresh 12-word phrase (both addresses back with their money), and a valid phrase for an empty wallet.
- **Keys:** derivation tests that index 0 is the old Intertrain address and index 1 is stable; the server refuses a Spend link signed by the wrong key and a Spend order funded from any address but the linked one.

---

## 13. Phases

| #     | Phase                                                | Contents                                                                                                                                                                                                                                                                                                                                                   | Done when                                                                                                                         |
| ----- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Switch bills on                                      | Env for bills (5.6), fund the float, bills treasury key, `BILLS_BURN_ENABLED=false`, live smoke on the mobile app and legacy web screen. Remove `flutterwave` from the buy providers. Ask Onswitch about the sell minimum.                                                                                                                                 | A real ₦100 airtime and a ₦1,000 token delivered; buy can't route to the naira lane                                               |
| 1     | Foundation, read side, buy                           | `src/kash` skeleton, sessions, profiles and usernames (migrate the name service), rates in dollars, Spend link, both balances, activity, `/kash/config`, naira buy wrapper with the pocket choice. Web app: `api/http.ts`, live vault with two keys and the restore fixes, Kash in dollars and Spend in naira, Move between pockets, deposits flow change. | A real ₦5,000 buy from the new web app lands and shows in Activity; a restore with an old Intertrain phrase opens the same wallet |
| 2     | Engine, bills, transfers                             | Generalise the bills core into the engine; quotes, ledger, fee schedule; bills (plus internet) through `/kash/payments`; bank transfers and cash out over the Onswitch sell system with `quoteForNgn` and the fee transfer; recipients; bills redemption job                                                                                               | The live smoke list in section 12 passes from the web app                                                                         |
| 3     | Send, deposits, support                              | Username search, wallet sends through Dextopus, Dextopus stablecoin deposit addresses, notifications and push, support API and the reply desk                                                                                                                                                                                                              | A send to an Arbitrum USDC address and a Base USDT deposit both complete; a chat answered from the desk                           |
| 4     | Hardening                                            | Daily reconcile, review queue in admin, alerts, limits, bridge multisig and audit; move the mobile app from `/kesp` and `/bills` to `/kash`; retire the legacy web screens and `lib/kesp.js`, `lib/bills.js`                                                                                                                                               | Two weeks live with no unexplained reconcile difference                                                                           |
| later | P2P, cards, send abroad, verification, naira account | P2P maps the Espees market with Kash shown (D7); the rest stay Coming soon until their decisions open                                                                                                                                                                                                                                                      | Each gets its own ADR                                                                                                             |

Phases 0 to 3 need no new provider contracts. Phase 0 is configuration only.

---

## 14. Decisions

| #   | Decision                     | Answer                                                                                               |
| --- | ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| D1  | What Spend is                | Two balances. Spend is a second self-custody address shown in naira; a bank-held naira account later |
| D2  | Show Kash in dollars         | Yes. 1 Kash = $1                                                                                     |
| D3  | Naira deposit accounts       | One-time account per order                                                                           |
| D4  | Stablecoin deposit addresses | Dextopus-managed                                                                                     |
| D5  | Phoenix only for transfers   | Open: no Phoenix API yet, so transfers use Onswitch's bank list                                      |
| D6  | Send abroad                  | Coming soon                                                                                          |
| D7  | P2P                          | Later; map the Espees market and show Kash beside it                                                 |
| D8  | Card issuer                  | Coming soon                                                                                          |
| D9  | Support desk                 | Our own, replies from a random unguessable route without login (5.10)                                |
| D10 | Verification and tiers       | Coming soon; flat limits                                                                             |
| D11 | Convenience fees             | ₦0 at launch, revisit after a month                                                                  |
| D12 | Fee numbers                  | Section 6.1                                                                                          |
| -   | Buy rail                     | USDC rail only (Onswitch, Centiiv as second); no naira lane                                          |
| -   | Bank transfers               | Onswitch sell system: a signed Kash sale the person sees as a normal transfer                        |
| -   | Fiat ramp with Clerk         | Not used                                                                                             |

Still open:

1. **Onswitch sell minimum.** 2 K-ESP (about ₦2,900) rules out small transfers. Can Onswitch lower it for us?
2. **Which bills env is missing in production.** Someone with server access checks the three settings in 2.1.
3. **Product sign-off on the frontend changes** in section 11 (Kash in dollars, Spend in naira that follows the dollar, Coming soon screens), as an ADR in this repo.

---

## 15. Risks

| Risk                                              | Mitigation                                                                                          |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Paying a biller or bank twice                     | Provider reference = order id; requery before any retry; compare-and-set transitions                |
| Paid on chain, provider fails                     | Refund only on certain failure; ambiguous goes to review with an alert                              |
| Bills float runs out                              | Hourly redemption, alerts, auto-off below the floor                                                 |
| USDC locked by burning bills Kash                 | Burn stays off; the treasury redeems through the bridge instead (6.4)                               |
| Bridge contract or relayer compromise             | Multisig owner, separate relayer key, audit, daily release cap (10,000 USDC)                        |
| Exact-amount mismatch on a sell                   | `sell.ts` already refuses anything but the exact micro amount                                       |
| Small transfers impossible under the sell minimum | Ask Onswitch; until then the app states the minimum before the amount step                          |
| Support desk URL leaks                            | Rotate from env, masked data, no money actions, logged replies, optional IP allowlist               |
| Buy-to-sell spread surprises people               | Show the rate on every quote; the fee review in a month (D11)                                       |
| Spend's naira figure changes with the dollar      | Said on the Spend card; the figure is always what Spend can pay right now (3.3)                     |
| Spend key lost or mixed up                        | Same phrase, fixed index; restore tests; the server only takes Spend orders from the linked address |
| Mock and live drift                               | This repo's zod schemas run in the backend's CI                                                     |
| Mobile app breaks when routes change              | `/kesp` and `/bills` stay until mobile moves; removed after 30 days without traffic                 |
