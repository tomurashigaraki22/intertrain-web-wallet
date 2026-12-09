# ADR-2026-12-06: Add money by debit card; bank transfer becomes Phoenix, coming soon

- **Status:** Superseded by ADR-2026-12-06-add-money-card-details (option B chosen instead)
- **Approved by:** Tomiwa Raphae, 2026-12-06 ("Approve option A")
- **Changes:** the funding part of ADR-2026-12-06-spend-naira-ledger (the one-time Flutterwave bank account stops being the main way in)

## Context

The owner's plan (2026-12-06):

- The main way to add money is a debit card. The person links a card once, types an amount, and it is done.
- Card money lands in **Spend** (the naira ledger backed by our Flutterwave balance).
- The person can also **buy Kash with the card**. In the background the backend pays Onswitch from Flutterwave once it has a firm quote, and the Kash is minted as today.
- **Bank transfer** stays on the screen with **Phoenix Bank** under it, tagged **Coming soon**. This is a deliberate exception to "no coming-soon features".
- **Kash from another wallet** stays as it is.

What Flutterwave offers (checked 2026-12-06 in its v3 docs):

- **Tokenization.** After a first successful card charge, the verify response carries `data.card.token`. Later charges go to `POST /v3/tokenized-charges` with that token, the same email, an amount and a `tx_ref`. The person does not type the card again.
- **Direct card charge** (card fields in our own UI, encrypted, sent from our server) needs a **PCI DSS certificate** and Flutterwave turning it on through a relationship manager. The card then needs PIN, OTP, AVS or 3DS steps that we build ourselves.
- **Hosted checkout / inline** (Flutterwave's own card sheet) needs no PCI certificate. It handles PIN, OTP and 3DS, and its successful charge gives the same token.

What exists today: `FlutterwaveClient` with `verif-hash` webhook checks and `verify_by_reference`, the Spend ledger, and the Onswitch buy order with a one-time account (backend-plan 5.2).

## Options

### A. Link through Flutterwave's card sheet, then charge the saved card in our UI

- **Link a card:**
  - The person taps Link card. Flutterwave's sheet opens, limited to cards.
  - It takes a small first charge: either the first top-up, or ₦50 that goes to Spend.
  - The backend verifies the charge and stores the token, the last four digits, the brand, the expiry and the issuer. It never stores the card number.
- **Every top-up after that:** our own screen with the card, an amount and a confirm (passkey or PIN, as for money out). The backend calls the tokenized charge. If the issuer still asks for OTP or 3DS, Flutterwave's sheet opens for that step only.
- **Cost:** the Flutterwave sheet is seen once per card, and on any challenged charge. We hold no card data and need no PCI certificate.

### B. Card fields in our own UI (direct charge)

- Fully our design.
- **Cost:** a PCI DSS certificate first, encrypted card data through our backend, and our own PIN, OTP and 3DS screens. Weeks to months, plus a yearly audit.

## Decision

Option A.

**Into Spend:**

1. The person picks a linked card and types the amount. The fee is shown before confirming.
2. The backend makes a Spend order with a `tx_ref` and calls the tokenized charge.
3. Spend is credited once per `tx_ref`, and only after the `charge.completed` webhook (checked with `verif-hash`) and `verify_by_reference` both agree. The amount credited is what Flutterwave says it charged.

**Into Kash:**

1. The person sees an Onswitch quote ("You get ≈ X Kash", the fee and the rate), as today.
2. The card is charged for the naira amount, with the same checks as for Spend.
3. Once the charge is confirmed, the backend asks Onswitch for a firm buy order and pays its one-time account with a Flutterwave transfer from the float.
4. Onswitch delivers USDC, the bridge takes it, and the relayer mints Kash. This is the USDC rail in backend-plan 5.2, unchanged.
5. If the firm quote is worse than the one shown, the Kash minted follows the firm quote. The screen already says "≈". If the order fails, the naira lands in Spend rather than going back to the card.

**On the Add money screen:**

- **Debit card:** Recommended, the main option.
- **Bank transfer:** a Phoenix Bank row, tagged Coming soon. The Flutterwave one-time account flow comes out of the app (rule 6). The backend endpoint stays for the public give page until that page goes too.
- **Kash from another wallet:** unchanged.

**App contract (in `features/deposits/api`, mock first):**

- `listCards()`
- `startCardLink() → { txRef, checkout }`
- `confirmCardLink(txRef)`
- `removeCard(cardId)`
- `chargeCard({ cardId, kobo, pocket, quote? }) → CardDeposit`, with the states `charging`, `needs_auth`, `delivered`, `failed` and `review`.

## Consequences

- **Better:** adding money takes seconds, needs no trip to a banking app, and has no expiring account number.
- **Fraud and chargebacks:**
  - Card money can be charged back for months.
  - Kash bought by card and sent on chain cannot be pulled back.
  - So we need limits: a lower daily card limit for new cards, a hold before card-funded Kash can leave, and at most 3 cards per account.
  - These are owner decisions (Open items).
- **Fees:** Flutterwave charges a card fee per payment. Today we say "No fee into Spend" for bank transfers. Someone pays the card fee, either the person (shown before confirm) or WorldStreet.
- **Float:** Kash-by-card spends float on Onswitch before Flutterwave settles card money to us (T+1 or later). The float needs headroom, and the ledger needs an `inflight:flutterwave:card` account.
- **Android:** the Flutterwave sheet loads from Flutterwave's domain inside the Capacitor web view. Its redirect has to come back into the app.
- **Removed:** the bank-transfer amount and account steps in `add-money-flow.tsx`, plus their hooks, tests and copy, once card add money is live.
- **Packages:** none planned. We load Flutterwave's inline script from their CDN, or use a redirect, and add no npm package.

## In plain English

You save your debit card once on Flutterwave's secure page, the same way you would on any shop. After that, adding money is: pick the card, type how much, confirm. The money shows up in Spend. If you choose Kash instead, we take the naira from your card and use it to buy Kash for you behind the scenes, then put the Kash in your wallet. We never see or keep your card number, only a token from Flutterwave that lets us charge it when you ask. Bank transfer through Phoenix Bank is shown but marked Coming soon.

## Open items (owner)

1. Card fee: paid by the person or by us?
2. Limits for new cards, and a hold time before card-funded Kash can be sent out.
3. The first link: charge ₦50 into Spend, or use the first top-up?
4. Confirm with Flutterwave:
   - that tokenized charges are turned on for our account;
   - how often Nigerian issuers challenge tokenized charges;
   - card settlement timing.

## Verification

- Mock: link, charge, challenged charge, failure and review all render at 360 px, with loading, empty (no cards) and error states.
- Test mode: Flutterwave test cards cover link, tokenized charge, OTP challenge and decline. A duplicate webhook credits once.
- Kash by card: a test-mode order goes all the way through to minted Kash, with the ledger balanced at each step.
