# ADR-2026-12-06: Add money by typing card details each time

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-06 (in chat: "do it with option 2", "We have every license we need. Just build")
- **Supersedes:** ADR-2026-12-06-add-money-by-card (option A, saved cards through Flutterwave's page)

## Context

The owner chose option B from the earlier ADR: card fields in our own design, no Flutterwave page. The person types the amount, taps **Continue to card details**, and enters the card for that payment. No card is saved. The owner confirms WorldStreet holds the PCI DSS certification that Flutterwave requires before it turns on direct card charges.

Everything else in the earlier ADR stands:

- Card money goes into Spend.
- Kash is bought with card money through Onswitch from the Flutterwave float.
- Bank transfer shows Phoenix Bank, Coming soon.
- Kash from another wallet is unchanged.

## Decision

**Flow:**

1. Amount, with a choice of Spend or Kash.
2. **Continue to card details:** card number, expiry and CVV.
3. Then the step Flutterwave asks for:
   - the card PIN;
   - the OTP the bank sends;
   - or the bank's 3D Secure page. Its redirect returns to `/add-money/?deposit=<id>`.
4. A status screen that follows the deposit until the money lands.

**Card data in the app:**

- Card number, expiry, CVV and PIN live only in the screen's state.
- They go to our backend over TLS, once. The CVV is cleared when it is sent, and the rest when the card screen closes; a failed send keeps the number so it can be fixed.
- They never go into storage, logs, URLs, query caches or analytics.
- The backend encrypts the payload with the Flutterwave encryption key and never stores it.
- The app checks the number with Luhn and the expiry before sending.

**App contract (`features/deposits/api`, mock first):**

- `getCardQuote(kobo) → { kobo, fee, total }`, for both pockets
- `startCardCharge({ pocket, quote, card }) → CardStep`
- `submitCardPin(depositId, pin) → CardStep`
- `submitCardOtp(depositId, otp) → CardStep`
- `getCardDeposit(depositId) → CardDeposit`

`CardStep` is one of:

- `pin`
- `otp` (with the bank's message)
- `redirect` (with a URL)
- `done` (with the deposit)

**Planned backend routes:**

- `GET /kash/deposits/card/quote`
- `POST /kash/deposits/card`
- `POST /kash/deposits/card/:id/pin`
- `POST /kash/deposits/card/:id/otp`
- `GET /kash/deposits/card/:id`

## Consequences

- **Better:** the whole payment happens in our design, and there is nothing saved to manage or remove.
- **Worse:**
  - The person types the card every time.
  - Our backend handles raw card data, which puts it in PCI scope.
  - Cards that ask for an address (AVS, mostly foreign cards) are refused with a clear message for now.
- **Card fee (decided 2026-12-06 by Tomiwa Raphae):** 1.5% on top of the amount, paid by the person, no cap. The whole typed amount lands; the card is charged amount plus fee.
- **Still open from the earlier ADR:** card limits, and the hold before card-funded Kash can leave.
- **Removed:** the bank-transfer amount and account steps in Add money, with their hooks, mock and tests.
- **Packages:** none.

## Amendment, 2026-12-06: card charges move to Flutterwave v4

Approved by Tomiwa Raphae on 2026-12-06 ("build it"), after v3 answered "Merchant is not enabled for Rave v3" on the live account.

- Only card charges use v4. Bills, bank payouts and Spend deposits stay on v3 with the v3 secret key.
- v4 signs in with a Client ID and Client Secret for a 10-minute token. Card fields are encrypted with AES-256-GCM under the v4 encryption key.
- The card goes to Flutterwave once, as a saved payment method on the charge. The PIN and OTP go to that charge, so the backend no longer holds the card in memory between steps.
- The v3 direct card charge code and `FLUTTERWAVE_ENCRYPTION_KEY` are removed. New settings: `FLUTTERWAVE_V4_CLIENT_ID`, `FLUTTERWAVE_V4_CLIENT_SECRET`, `FLUTTERWAVE_V4_ENCRYPTION_KEY`.
- The app's routes and screens do not change.

## In plain English

You type how much you want to add and tap Continue. You type your card details, then your card PIN or the code your bank texts you. The money goes into Spend, or we use it to buy Kash for you. We never keep your card details.

## Verification

- Mock covers PIN then OTP, the 3D Secure return, a decline, and the error scenario.
- Each card screen is checked at 360 px.
- With Flutterwave test cards against the backend: PIN and OTP, 3D Secure, decline, and one credit per deposit.
