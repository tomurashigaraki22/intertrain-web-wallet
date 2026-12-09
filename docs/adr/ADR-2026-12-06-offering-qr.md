# ADR-2026-12-06: Offering QR

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-06 (approved in chat, Option A)

## Context

Churchgoers should be able to give an offering by scanning one printed QR code. The code opens a page on intertrain.worldstreetgold.com in the Kash design. The giver types any amount, gets a bank account number for it, and pays from any bank app. They do not need a Kash account.

Decided in chat on 2026-12-06:

- One QR code for now, for one receiver.
- The money ends up in one central Kash wallet. The owner gives its `wsk1` address.
- The giver types the amount first, then gets an account number for exactly that amount.
- Suggested amounts are shown as shortcuts. They never cap what someone can give.
- The page does not wait for the bank to confirm. "I've paid" records the claim in a ledger and shows a checkmark with "We'll receive your offering once it lands".

Add money turns each naira payment into K-ESP on its own (naira to USDC, bridge, mint). That path has a ₦1,500 minimum per payment (`KESP_MIN_NGN`) and a markup on every payment. Its ₦500,000 maximum was removed on 2026-12-06.

## Options

### A. Reuse Add money for every gift

Each gift is its own Add money order, paid out as K-ESP to the central wallet.

- Already built. The only new parts are the gift ledger, two public endpoints and the page.
- The ₦1,500 minimum applies to each gift. There is no maximum: the ₦500,000 cap was removed from Add money on 2026-12-06 at the owner's request.
- Every gift pays the markup and bridge cost.

### B. Collect naira per gift, convert in one batch

Gifts stay as naira in Flutterwave, and a daily batch converts the total and sends it to the central wallet.

- No per-gift limit on our side, and one conversion cost per day.
- A new batch worker, and offerings share the naira float with bills until the batch runs.

## Decision

Option A.

- **Public page** `/give/` (no sign-in).
  - The giver picks a suggested amount or types any amount, and can add a name and a note.
  - They see the account number, bank, account name and amount, with copy buttons, and when the account stops working.
  - "I've paid" records the claim, then shows an animated check and "We'll receive your offering once it lands". There is no waiting for the bank.
- **The QR** encodes `https://intertrain.worldstreetgold.com/give/`. We make one high-resolution PNG to print.
- **Backend**
  - `POST /kash/offerings` (public, rate limited) creates an Add money order to `OFFERING_WALLET` and a row in the offering ledger. It returns the account.
  - `POST /kash/offerings/:giftId/paid` stamps the row with when the giver said they paid.
  - The Add money order carries the gift to its end on its own. The ledger row points at the order, so each gift's real state can be joined to it.
  - `OFFERING_WALLET` is an env value. With it unset, offerings answer "not open right now".
- **Suggested amounts:** ₦2,000, ₦5,000, ₦10,000, ₦20,000, ₦50,000 and ₦100,000, plus free entry.

## Consequences

- Anyone with a Nigerian bank app can give without installing anything.
- Gifts under ₦1,500 are refused with a plain message, until `KESP_MIN_NGN` changes. `KESP_MAX_NGN` is gone, so Add money and Give take any amount above that.
- Each gift costs the Add money markup.
- Add money and Give share one bank account card, moved to `components/patterns`.
- No packages added.

## In plain English

People scan the code, type what they want to give and get a bank account to pay into. That account belongs to the same system that already turns naira into Kash for Add money, except the Kash goes to the church's wallet instead of the giver's. Every gift is written down when it's asked for and again when the giver says they've paid. The giver sees a thank-you straight away. The Kash reaches the church's wallet a few minutes after the bank transfer lands. Nobody's keys are involved: the giver never touches Kash, and the church wallet only receives.

## Verification

- Backend tests cover:
  - creating a gift sends the order to the offering wallet and writes the ledger row;
  - with no wallet set, offerings are refused;
  - "paid" stamps the row once and refuses an unknown gift.
- The `/give/` page is checked at 360 px: amount entry, account shown, thank-you and error.
- A live ₦1,500 gift appears in the ledger, and its Kash lands in the central wallet.

## Open

- Whether the bank side (Flutterwave or Onswitch) caps a single transfer into a per-order account.
