# ADR-2026-12-06: Saved cards for add money

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-06 (in chat: "option b")
- **Changes:** ADR-2026-12-06-add-money-card-details ("No card is saved")

## Context

Add money by card asks for the card number, expiry and CVV on every payment. The owner wants people to save a card and pick it next time.

What exists today (read 2026-12-06):

- The app sends the card to our backend once per payment. Nothing is stored on the phone or the server.
- For each payment the backend creates a new Flutterwave customer (`kesp+card-<id>@…`), a new payment method from the encrypted card, and a charge (`src/kesp/flutterwave/flutterwaveV4Cards.ts`). The person then gives the PIN, the OTP or the bank's 3D Secure page.
- Nigerian cards (mostly Verve and naira Mastercard) ask for a PIN and an OTP on nearly every payment.

What Flutterwave documents (checked 2026-12-06):

- The v4 API lists "create", "list" and "retrieve" payment methods. The reference pages for reusing one in a later charge did not load, so it is **not confirmed** that v4 charges a saved `payment_method_id` again, or what it asks for (CVV, PIN, OTP).
- In v3, a saved card is a token tied to the first charge's email, valid for one year, Visa and Mastercard only (not Verve). By default every later charge goes through 3D Secure. Charging without the person present needs Flutterwave's approval.
- Nothing documents deleting a saved card at Flutterwave.

## Options

### A. Save the card at Flutterwave and keep only its id

- **Customer:** each person gets one Flutterwave customer, kept on our side, instead of a new one per payment.
- **What we store:** after a payment **succeeds**, and only if the person ticked "Save this card", the backend keeps the Flutterwave `payment_method_id` with the brand, last 4 digits and expiry.
- **What we never store:** the card number, CVV or PIN, on the phone or on the server.
- **Paying with a saved card:** the backend charges the saved `payment_method_id`. The PIN, OTP or 3D Secure page is still asked every time, as now.
- **Removing a card:** forgets the id on our side. Flutterwave keeps its copy but we never use it again.
- **Risk:** the v4 reuse behaviour above is unconfirmed. Before release we confirm it with Flutterwave support, or with one ₦100 test payment on the owner's own card, made by the owner. If v4 needs the CVV again, the app asks for the CVV only.

### B. Save the card on the phone

- **What we store:** the card number and expiry, encrypted on the phone with the wallet's key. Never the CVV.
- **Paying with a saved card:** the person picks the card and types only the CVV. The backend is unchanged.
- **Gives:** works for every card, including Verve, with no Flutterwave dependency.
- **Costs:** full card numbers sit in our app's storage, which puts the app's storage in PCI scope. A phone that is lost or wiped loses the saved cards.

## Decision

**B: save the card on the phone.**

**What is stored:**

- The card number and expiry, encrypted with AES-GCM under a key the browser creates and keeps in IndexedDB as non-extractable, so no script can read the key out.
- The brand and last 4 digits sit next to the encrypted part, so the picker can list cards without decrypting them.
- Never the CVV or the PIN.

**Flow:**

1. **Card step:** shows saved cards ("Verve •••• 8797 · 09/28") and **Use a new card**.
2. **New card:** has **Save this card for next time**, on by default.
3. **Saving:** the card is saved only once the payment shows the card was charged (buying, delivered or review). A declined card is never saved. A payment that goes to the bank's 3D Secure page reloads the app, so that card is not saved that time.
4. **Paying:** a saved card asks only for its CVV, then the PIN, OTP or 3D Secure step as now.
5. **Removing:** each card has a remove button with a confirm.
6. **Limits:** at most 5 cards. Saving the same number again replaces it, and expired cards are dropped.
7. **Removing the wallet:** deletes the saved cards and their key.

The backend is unchanged: the card still goes to it once per payment, as today.

## Consequences

- People type a card once. Repeat top-ups take one tap, the CVV, and the bank's PIN or OTP.
- Card numbers rest on the person's own phone, encrypted. The app's storage is in PCI scope; WorldStreet holds PCI DSS (ADR-2026-12-06-add-money-card-details).
- A wiped phone, a cleared browser or a removed wallet loses the saved cards.
- New in the app:
  - `features/deposits/lib/saved-cards.ts`, the encrypted store.
  - `lib/device-data.ts`, which removing a wallet uses to wipe them.
  - The picker and the save switch in the card step.
- No packages added or removed.

## In plain English

When someone pays and leaves "save" on, the phone keeps the card number and expiry, locked with a key that never leaves the browser. Next time they tap the card, type the 3 digits on the back, and approve with their bank as usual. The CVV and PIN are never kept. Removing the card, or the wallet, deletes it.

## Verification

- **Store tests:**
  - What is written to storage holds no card number in plain text and no CVV.
  - Cards read back as saved.
  - At most 5 cards, same number replaces, expired cards dropped.
  - Removing a card works.
  - Wiping clears everything.
- **Flow tests:**
  - A charged payment saves the card, and a declined one does not.
  - A saved card pays with its CVV only.
  - Removing a card asks first.
- **On screen:** at 360 px, the card step with and without saved cards.
