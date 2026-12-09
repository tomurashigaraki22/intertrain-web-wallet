# ADR-2026-12-06: Card top ups chosen in dollars, charged in naira

- **Status:** Accepted
- **Approved by:** owner, in conversation, 2026-12-06: option A, both markups, dollars on both tabs. Revised the same day by the owner: Kash bought must be exactly the dollars chosen, fees on top; Spend shows dollars too.

## Context

Add money by debit card asks "How much naira?" with presets ₦5,000 to ₦200,000 on both tabs (Kash and Spend). The owner wants people to choose dollars, $5, $10, $100, $500, $1k and $5k, while the card is still charged naira.

What exists today (checked live 2026-12-06):

- `GET /kash/deposits/naira/quote?amountNgn=` returns `rateKobo`: the Onswitch market rate plus the ₦100 per $1 markup (`src/kesp/pricing.ts`). Live: ₦1,567.93 per $1.
- `GET /kash/deposits/card/quote?amountNgn=` adds the 1.5% card fee.
- The card is charged, and Kash bought, from a naira amount. Nothing on the backend needs a dollar amount.

Owner's answers: keep both markups (rate + ₦100, then 1.5% card fee); dollars on both tabs.

## Options

### A. Convert in the app with the live rate

The amount pad shows `$` and the dollar presets. The app takes `rateKobo` from the naira quote and turns dollars into naira, rounded up to the whole naira, then uses today's card quote and charge unchanged. No backend change.

### B. A dollar quote on the backend

New endpoint taking `amountUsd`. Same result with a deploy and more tests; the rate still comes from the same quote.

## Decision

A for pricing, plus one backend change the owner asked for: buying $5,000 of Kash must land exactly 5,000 Kash, with every fee added to what the card pays.

- The app sends `kashMicro` (the dollars chosen, in Kash base units) with a Kash card payment.
- The backend stores it on the card deposit and passes it to the Onswitch order as `promisedMicro`, instead of what the naira happens to buy when the order is placed.
- The Kash tab adds a 1% cushion to the naira price. The backend always promises the exact Kash chosen and refuses (`KESP_PRICE_MOVED`) only if that is more than the USDC Onswitch delivers for the naira at the market rate. A refused buy already lands the naira in Spend, so nobody loses money.

## Consequences

- Both tabs ask "How much?" in dollars: $5, $10, $100, $500, $1k, $5k, or any amount typed, minimum $5.
- At the mock rate, $5 on Kash shows "You pay ₦7,960.65 · card fee ₦117.65", "$1 = ₦1,568.53" and "You get 5.00 Kash". Spend shows "You pay ₦7,881.48 · card fee ₦116.48" and "$5.00 lands in Spend as ₦7,765.00".
- The card is charged only the naira shown. The Kash naira carries a 1% cushion so the exact Kash still lands if the rate moves before the buy.
- Spend still holds naira; dollars are only how the amount is picked.
- Gift (give-flow) presets stay in naira. No packages added or removed.

## In plain English

People pick a dollar amount. We convert it to naira at our usual Kash price (Onswitch's rate plus our ₦100 per dollar) and add the 1.5% card fee, show the naira total, and charge the card that naira. Nothing about how money is charged or credited changes.

## Verification

- Unit tests: dollars to naira rounds up, presets are $5 to $5k, the minimum is $5, and the charge uses the naira total.
- At 360 px: loading, quote error, Kash and Spend tabs with a preset and a typed amount.
- A live quote for $5 matches the naira shown.
