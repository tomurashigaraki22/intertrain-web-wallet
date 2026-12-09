# Next steps: Kash Wallet and the Kash backend

Handoff written 2026-12-06. It says what is done, what is half done and what is left, in the order to do it.

## 0. Read this first

- Two repos, both on this Mac:
  - App: `/Users/owner/Desktop/intertrain-wallet` (Next 16 static export). Read `AGENTS.md`, `docs/architecture.md`, `docs/standards.md`, `docs/design.md` and `worldstreet/DESIGN.md` before any change.
  - Backend: `/Users/owner/Desktop/worldstreet-crypto-backend` (Express, Mongo, vitest).
- ADRs that govern this work, all in `intertrain-wallet/docs/adr/`:
  - `ADR-2026-12-06-spend-naira-ledger.md`: **Accepted.** Spend is a naira ledger; phases 1 to 4.
  - `ADR-2026-12-06-kash-card-on-freedom.md`: **Accepted** 2026-12-06. The Kash Card on Freedom's card API.
  - `ADR-2026-12-06-offering-qr.md`: superseded by the Spend ADR; delete it with the offering code (section 6).
- Rules the owner holds to:
  - Commit and push only when the owner asks. Branch `staging`. No AI author, co-author or "Generated with" line anywhere.
  - Anything new and non-trivial needs an ADR the owner approves first. Never approve your own.
  - Bug fix: failing test first, then the fix, then the whole suite.
  - No silent `catch`, no fake data when a live call fails, no weakening tests.
  - Comments: few, why not what, 1 to 3 lines, no em dashes.
  - Replace means remove: delete what a change supersedes in the same change.
  - Money is `bigint` in base units (kobo, or micro K-ESP).
  - **Secrets:** never type a live key, secret or token into a file, a command or the server. The owner adds them by hand. Give them a command such as `ssh -t dashboard-server 'read -rsp "Value: " v; echo; ...'` that writes it without you seeing it.
  - The app must read as a web2 money app: no addresses, chains or tickers as the main content. Check every screen at 360 px with loading, empty, error and success.
- **Nothing is committed in either repo.** A lot of the backend is still untracked (`src/kash/`, `src/spend/`, `src/partners/`, `src/api/routes/kash.ts`, the models). The live server runs code that was rsynced from the local folder, so the local folder is the source of truth. Ask the owner whether to commit before starting big new work.

## 1. Servers and deploys

- SSH alias `dashboard-server`.
- **Backend:**
  - Release folder: `/root/worldstreet-crypto-backend-release-20261205-kash` (its `.env` is the live config).
  - Mongo: container `worldstreet-crypto-mongodb`, a standalone server with no replica set, so **no multi-document transactions**. The Spend ledger is designed around that.
  - Deploy code: rsync the backend into the release folder (`COPYFILE_DISABLE=1`, no `._` files, keep root ownership), then:
    ```bash
    docker compose -p worldstreet-crypto-backend -f docker-compose.yml -f docker-compose.production.yml up -d --no-deps --build crypto-backend
    ```
    For an env-only change, use `--force-recreate` instead of `--build`.
  - Before a deploy, back up the release (`tar czf /root/release-<name>-<date>.tgz ...`), the env (`cp .env .env.before-<name>-<date>`) and the image (`docker tag ... rollback-<date>-<name>`).
  - Afterwards check `docker logs --since 2m worldstreet-crypto-backend` and the env inside the container with `docker exec ... printenv NAME`.
  - Public API: `https://crypto-backend.worldstreetgold.com/v1`.
- **App:**
  - Build: `NEXT_PUBLIC_DATA_SOURCE=live NEXT_PUBLIC_KASH_API=https://crypto-backend.worldstreetgold.com/v1 npm run build`
  - Publish: tar `out/` with `COPYFILE_DISABLE=1`, back up `/var/www/intertrain-worldstreetgold` with cp, then rsync `--delete` into it.
  - Afterwards put `out/` back with `git checkout -- out && git clean -fd out`.
- `npm run check` in the app stops on formatting in the untracked `dashboard-server/` folder, which isn't ours. Run the steps one by one (`lint`, `comments:check`, `typecheck`, `test`, `knip`) and ignore findings under `dashboard-server/`. Better: ask the owner whether that folder can be moved out or ignored.

## 2. Done

- **Bills:** live, including the fixed status check. Receipts wait 15 s, and Activity shows plain Pending and Settled.
- **The ₦500k cap is removed** from adding money, everywhere (backend and app).
- **Offering QR** (now superseded): the `/give/` page, `/give/qr/`, `POST /kash/offerings` and the offering wallet. It is live today but is to be removed (section 6).
- **Styled QR** (`features/deposits/components/qr-code.tsx`) and the shared bank account card (`account-card.tsx`): kept and reused.
- **Freedom server wallets** (ADR-2026-12-05-freedom-server-wallets): live.
  - `FREEDOM_ALLOWED_IPS=152.55.185.189,152.55.184.241,208.77.244.241` (the last added 2026-12-06; env backup `.env.before-freedom-ip3-20261206`).
  - Freedom polls `GET /wallets/pool-live` every 30 s and gets 200.
  - Webhook `https://live.freedomnetwork.xyz/kash/events`.
- **Spend phase 1 (ledger and deposits): built, tested, NOT deployed.**
  - Backend, all in `src/spend/`:
    - `ledger.ts`:
      - Double-entry entries in kobo. The entry id is the idempotency key.
      - The debit runs first and only if the balance stays at or above zero. At most one person is debited per entry.
      - `recoverPending` re-applies entries a crash left half done.
    - `memoryStore.ts`: an in-memory store for tests.
    - `mongoStore.ts` and `src/models/Spend.ts` (collections SpendEntry, SpendBalance, SpendDeposit). Each balance change is one atomic update that records the entry id in `applied`.
    - `deposits.ts`:
      - `createDeposit` opens a one-time Flutterwave account for the typed amount.
      - `confirmDeposit` credits once, only after `verify_by_reference`. A different amount is credited as received and flagged. Non-naira is flagged.
      - Deposits with no payment expire 24 h after the account's expiry.
      - `sweepDeposits` is for the worker.
    - `runtime.ts`: the Flutterwave rail and `runSpendTick`, which runs on the 20 s worker loop in `src/workers/kespWorker.ts`.
    - Env: `SPEND_ENABLED` (default **true**, as the owner asked) and `SPEND_DEPOSIT_MIN_NGN` (default 100). Spend also needs `FLUTTERWAVE_SECRET_KEY`, which is already set.
    - Routes in `src/api/routes/kash.ts`:
      - `GET /kash/spend` returns `{kobo}`.
      - `POST /kash/spend/deposits {amountNgn}`.
      - `GET /kash/spend/deposits/:depositId`.
    - The Flutterwave webhook `POST /kesp/webhooks/flutterwave` also calls `confirmDeposit` for the `tx_ref`.
    - Tests: `ledger.test.ts`, `deposits.test.ts` and `runtime.test.ts`; the whole suite (642) passes and `tsc` is clean.
  - App:
    - Add money's "Into Spend" tab now opens a Spend deposit: no quote, no fee, at least ₦100, and the "Money lands in Spend" wording.
    - "Into Kash" still buys K-ESP through Onswitch.
    - The old Onswitch route into on-chain Spend is removed.
    - The account name is optional; the card leaves that row out if Flutterwave doesn't return one.
    - Files: `features/deposits/api/{schema,live,mock}.ts`, `hooks/use-deposits.ts`, `components/add-money-flow.tsx` and `account-card.tsx`.
    - Tests: `add-money-flow.test.tsx`, `live-crypto.test.ts`, `mock.test.ts`; all 218 app tests pass.
  - **Not verified yet:**
    - `mongoStore.ts` now passes `src/spend/mongoStore.test.ts` on a real standalone mongod (mongodb-memory-server 11.4.0, 2026-12-05): racing debits, repeated ids, new-account upsert, crash recovery.
    - The new Add money screens weren't looked at in a browser at 360 px.
- **Card on Freedom:** the ADR is approved; no code yet (section 5).

## 3. Why the app's Spend balance is wrong, and why phase 2 comes next

- The Spend card on Home (`features/balances`) still shows **on-chain** Spend: `spendMicro` from `GET /kash/balances`, the K-ESP in the phone's second key.
- Bills, bank transfers and cash-out still pay from that on-chain pocket by sending K-ESP to treasuries (`features/payments/api/live.ts` uses `sendFromPocket`; backend `src/kash/payments.ts` and `src/bills/core.ts`).
- Spend deposits credit the **naira ledger**, which nothing in the app shows or spends yet.
- So: **do not publish the app's Add to Spend and do not deploy phase 1 on its own.** Deploy phase 1 and phase 2 together, then publish the app.

## 4. Phase 2: bills, transfers and the Spend balance on the ledger (do this next)

Goal: Spend in the app is the naira ledger. Bills and bank transfers pay from it with no K-ESP and no chain. The Spend card shows the right naira balance.

**First:** test `src/spend/mongoStore.ts` against a real Mongo (a throwaway local `mongo:8` container or mongodb-memory-server, added as a pinned dev dependency with a reason). Cover these:

- concurrent debits never go below zero;
- a repeated entry id is applied once;
- an upsert on a new account works;
- `recoverPending` finishes a half-applied entry.

**Backend**

1. **Balances:** `GET /kash/balances` returns `spendKobo` from the ledger instead of `spendMicro`, or alongside it until phase 4. Agree the contract with the app change in the same release.
2. **Bills from Spend:**
   - A new path in `src/bills/core.ts`. `postEntry` with kind `bill` debits `user:<addr>:spend` and credits `clearing:bills`, keyed `bill:<orderId>`.
   - Then pay Flutterwave from the float as today, skipping the K-ESP transfer, accept, burn and refund-by-K-ESP steps.
   - On failure, post `bill_refund` (the reverse), keyed `bill_refund:<orderId>`.
   - The receipt and Activity stay as they are.
   - The bills treasury (about 0.155 K-ESP left; `bills_treasury_low` alerts) is no longer needed for Spend bills.
3. **Bank transfers and cash-out from Spend:**
   - Debit `user:<addr>:spend`, credit `clearing:transfers`, then send a Flutterwave transfer (`POST /transfers`; check the client in `src/kesp/flutterwave/FlutterwaveClient.ts` and Flutterwave's docs).
   - On failure, post `transfer_refund`.
   - Show the fee, if any, before confirm, using a `revenue:fees` line.
   - The Onswitch sell path stops being used for Spend.
4. **Activity:** `GET /kash/activity` merges Spend ledger entries (deposits, bills, transfers, refunds) with on-chain rows, in naira, Pending or Settled.
5. **Moving between Spend and Kash** (`src/kash/...`, the app's move sheet):
   - Kash to Spend: the phone sends K-ESP to the Kash treasury. When it is seen on chain, post `from_kash`, crediting Spend at the published rate.
   - Spend to Kash: post `to_kash` (debit), then the treasury sends K-ESP. If the send fails, reverse it.
   - Both idempotent, with the existing rate and fee rules.
6. **Daily check:**
   - Every SpendBalance equals the sum of its applied lines.
   - The total of Spend balances is at most the Flutterwave NGN balance (`ngnBalance()`).
   - On a mismatch: alert and pause payouts until a person looks.
7. **Webhook:** ask the owner to set `FLUTTERWAVE_WEBHOOK_HASH` themselves, matching the Flutterwave dashboard. Until then deposits confirm by polling every 20 s.
8. **Flutterwave question** (from the ADR's open list): how a one-time account handles an over- or underpayment or a second transfer. Their docs site returned 404 on 2026-12-06. Ask Flutterwave or test with small amounts. The code credits what was received and flags it.

**Backend progress (2026-12-05, local, not deployed):** items 1 to 3 are written and tested (686 tests pass): `spendKobo` on balances, bills from Spend (`fromSpend` orders, refund back to Spend), bank transfers from Spend through Flutterwave with Flutterwave bank codes. Still to do: 4 to 6, and the daily check must also flag a `bill:<orderId>` ledger entry whose order expired (a crash between taking Spend and marking the order paid).

**Freedom's guide changed (read 2026-12-05):** nothing in Spend changes. The card stays topped up from Kash only. The Freedom items are in section 5 under "Guide update".

**App**

1. `features/balances`:
   - The schema and live API read `spendKobo` as naira.
   - `balance-stack.tsx` shows Spend in naira.
   - The mock matches.
2. `features/payments`, `features/bills/*-flow.tsx`, `features/transfers`, `features/cashout`, `features/remittance`: paying from Spend calls the new backend routes. No `sendFromPocket("spend", ...)`, no PIN-signed chain send for Spend.
   - Still confirm with the PIN, since that is the app's approval step.
   - Kash payments stay on chain.
3. `features/balances/components/move-sheet.tsx`: Kash to Spend and Spend to Kash through the new backend moves.
4. `features/activity`: shows the ledger rows.
5. Remove what this replaces: the Spend key's role in payments (`api/signer.ts` spend paths, used only for payments) and the Spend link flow if nothing else needs it. Leave the vault key itself until phase 4 has moved everyone.
6. Tests for each flow, then a 360 px check of Home, Add to Spend, each bill, bank transfer and cash-out, each with loading, empty, error and success.

**Ship:** deploy the phase 1 and phase 2 backend, then publish the app. Live test with small amounts:

- a ₦1,500 deposit credited once;
- a ₦100 airtime from Spend;
- a ₦200 bank transfer from Spend;
- a failed bill refunded;
- Kash to Spend and back;
- the daily check passes.

## 5. Kash Card on Freedom (ADR approved 2026-12-06)

Follow `docs/adr/ADR-2026-12-06-kash-card-on-freedom.md`. Freedom's guide: `https://live.freedomnetwork.xyz/llms.txt`.

**Key facts:**

- Production only, no sandbox.
- Physical NFC tap cards only: no virtual cards, card numbers, expiry or CVV, only an 8-digit `display_number`.
- One cardholder per person; the balance is shared by all their cards.
- **The card holds WSK on chain.** Top up is a send to the cardholder's funding address, less 0.001 WSK.
- **Top up from Kash only, never from Spend** (owner's choice, 2026-12-06).
- Withdrawals go to a `wsk1` address and need the PIN.
- The PIN is sealed in the browser (X25519, HKDF-SHA256, AES-128-GCM) with a `ct_` token.
- Events are signed `t=…,v1=HMAC-SHA256(whsec, t.body)`.

**Backend** (`src/cards/`):

- `freedomCardClient`: Bearer `FREEDOM_CARD_SECRET_KEY`, an `Idempotency-Key` on every POST, and errors read by `error.code`.
- A cardholder is created on first use with `external_ref` = the Kash address, and the mapping is stored.
- Routes:
  - `GET /kash/card`
  - `POST /kash/card/token`
  - `POST /kash/card/link`, `/freeze`, `/unfreeze`, `/retire`
  - `PUT /kash/card/limits`
  - `GET /kash/card/funding`
  - `POST /kash/card/withdraw`
  - `GET /kash/card/payments`
- `POST /v1/partners/freedom/card-events`:
  - check the signature and timestamp;
  - drop repeats by event id;
  - record each event;
  - turn events into notifications and Activity rows.
- A one-off script, run on the server with the env key, registers that URL with Freedom.

**App** (`features/cards`):

- Reshape the card screens to what Freedom offers: one card balance, linked tap cards with their display numbers, freeze and retire, and per-payment and daily limits.
- Remove virtual cards, card numbers, CVV, expiry, the online/ATM switches and "order a card".
- Top up = a Kash send to the funding address; never show the address.
- Move to Kash = a withdrawal with the PIN sealed in the app.
- Link a card: Web NFC on Android Chrome. On iPhone, say to link from an Android phone for now.
- PIN sealing with `@noble/curves` and `@noble/hashes`, pinned, added in the change that first uses them.

**The owner does these by hand, never the agent:**

1. Add `FREEDOM_CARD_SECRET_KEY` to the server `.env`. Rotate it first: the old one was pasted in chat.
2. After the receiver is deployed, run the registration script. It prints a `whsec_` once; the owner adds it as `FREEDOM_CARD_WEBHOOK_SECRET`.

**Open:** how we verify people before creating cardholders, since Freedom's guide says only verified people.

**Guide update (read 2026-12-05).** What is new and what it means for us:

- **Church split rounding:** Freedom's fee is 1% rounded down, and the church's `net` is the amount minus that fee. `churchShare` now matches it (done, tested).
- **No payouts from Freedom:** Freedom never holds the money. Our tap endpoint sends the church its share straight to the church wallet on each tap, so the guide's "payouts" are only Freedom's record of it (owner, 2026-12-05).
- **Church accounts:** churches now have balances and withdrawals to a fixed `withdrawal_address` (changes take 48 hours), with a 0.001 WSK fee. If the church wallet is one of our server wallets, those withdrawals arrive as partner sends; check the wallet keeps enough for the fee.
- **Card app (add to the card ADR before building):**
  - PIN change (`sealed_old_pin`, `old_pin_required`) and PIN reset (`POST /v1/cardholders/{id}/pin/reset`, server only, after re-verifying the person).
  - Sealing needs AES-128-GCM too: WebCrypto AES-GCM or `@noble/ciphers`, pinned. Test against the guide's fixed test vector.
  - `GET /v1/deposits?cardholder=` for top-up history; `address_evm` on funding (never shown).
  - Withdrawals refuse platform addresses (`invalid_wallet_address`); Move to Kash goes to the person's own Kash address.
  - Use `payment.approved` events (sent to the member's wallet partner) to reconcile each tap we answered against Freedom's record.

## 6. Remove the offering build (superseded)

Delete in one change, in both repos:

- **App:**
  - `app/give/`, `app/give/qr/`;
  - `features/deposits/components/give-flow.tsx`, `give-qr-screen.tsx` and their tests;
  - `createGift` and `markGiftPaid` in `api/live.ts` and `mock.ts`, plus `live-offering.test.ts`;
  - `OfferingGift` and `GiftRequest` in `schema.ts`, `useCreateGift` and `useMarkGiftPaid`, and the exports in `features/deposits/index.ts`;
  - `docs/offering/`, and `docs/adr/ADR-2026-12-06-offering-qr.md`.
- **Keep** `qr-code.tsx` and `account-card.tsx`.
- **Backend:** `src/kash/offerings.ts` and its test, `src/models/Offering.ts`, `mongoOfferingStore`, the two `/kash/offerings` routes, and `OFFERING_WALLET` in env and on the server.
- Do it when phase 3 (tags) ships, so churches always have a way to take offerings. Or earlier if the owner says so.

## 7. Phase 3: tags and scan to pay

Per the Spend ADR:

- **Tags:** 3 to 20 characters `a-z 0-9 - _`, one namespace with usernames; the username is the first tag. A church or business adds more tags with a label and a picture.
- **A Scan tab in the dock:** camera, type a tag, and "My codes" with each tag's styled QR.
- **Paying a tag:** show name, picture and label (never an address), then pick Spend or Kash, the amount and the PIN.
  - Spend: one ledger entry, kind `tag_payment`, instant and free.
  - Kash: an on-chain send to the owner's Kash address, with the tag in the memo.
- Both sides see it in Activity.
- Open: whether a church account needs checking before it shows a "Church" label.

## 8. Phase 4: move existing users

Each phone that still holds on-chain Spend K-ESP is asked once to move it:

1. The phone signs a send to the Kash treasury.
2. The ledger is credited at that moment's rate.
3. Then the Spend key is no longer used.

Afterwards drop `spendMicro` from balances and the leftover Spend-key code.

## 9. Other loose ends

- The bills treasury is low (about 0.155 K-ESP). It matters only until bills run on the ledger.
- Ask the owner whether the untracked `dashboard-server/` folder in the app repo can move, so `npm run check` passes.
- Commit everything when the owner asks (signed, conventional messages, no AI attribution, branch `staging`).
