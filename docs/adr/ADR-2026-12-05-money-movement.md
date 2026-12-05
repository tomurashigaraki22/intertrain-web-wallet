# ADR-2026-12-05: How money moves, and how it is approved

- **Status:** Accepted
- **Approved by:** product lead, in conversation, 2026-12-05 (the balance model, complete flows for every feature, and passkey or PIN before any money leaves). The open questions at the end use the defaults shown until answered.

## Context

Home already shows two balances and eight actions, but almost every action ends in a "coming soon" toast. Before building the flows we need one model of where money sits, what each action does, and one way every outgoing payment is approved. Without it each flow would invent its own review and confirm steps.

## Options

### A. Each flow builds its own steps

Fast for the first flow. Every later flow drifts: different review layouts, PIN asked in some places and not others.

### B. One payment pipeline shared by every flow

Each flow only collects its own details (recipient, plan, meter). Amount, review, approval, processing and receipt are shared screens. Costs more up front, keeps every payment identical and safe.

## Decision

Option B.

- **Kash ESP** is the stablecoin balance. In: Add money (naira on-ramp through Onswitch, or a stablecoin deposit), Receive. Out: Send (Kash username, or any wallet in the token the recipient picks, through Dextopus), Cash out.
- **Spendable** is fiat for daily spending. In: Cash out from Kash. Out: bank Transfer, Airtime, Data, bills, Send abroad, Kash Card funding.
- **Every outgoing payment** runs: details → amount → review → approve → processing → receipt or failure.
- **Approve** is one sheet: the passkey prompt when it is on, the 4-digit PIN otherwise, with a switch between them. The same wrong-PIN count and lockout as the lock screen apply.
- **Asks for approval:** Send, Cash out, Transfer, Airtime, Data, bills, Send abroad, P2P sell and release, card funding, revealing card details, showing the recovery phrase, changing the PIN, turning the passkey off, removing the wallet.
- **Does not ask:** Add money, Receive, viewing balances and Activity.
- Rates are quoted and locked for 30 seconds on review. When the lock ends, the review refreshes the quote and the person approves the new numbers.
- Every payment lands in Activity with a status from `lib/transaction-states.ts` and a shareable receipt.
- Mock first: `features/payments/api/mock.ts` returns quotes and results, including failures through `NEXT_PUBLIC_MOCK_SCENARIO`.

## Consequences

- Every payment looks and behaves the same, and nothing leaves without the person's face, finger or PIN.
- New flows are small: a details step plus the shared pipeline.
- More screens to test, and the approve sheet becomes a single point that must never be skipped.

## In plain English

Kash ESP is your dollars. Spendable is your everyday money. Whenever money is about to leave, Kash shows you exactly what will happen, who gets what and what it costs, and only moves it after your face, fingerprint or PIN says yes. Adding money and checking your balance never ask.

## Open questions, with the defaults used until answered

1. Is Spendable held in naira? **Default:** yes, naira, shown in the display currency.
2. Does the ⇅ button on the card stay as a quick Move, now that Cash out does Kash → Spendable? Can money go back from Spendable to Kash? **Default:** ⇅ only switches which card is on top; Cash out is the only way from Kash to Spendable, and Spendable → Kash is "Add to Kash" inside Add money.
3. Is the Kash Card funded from Kash ESP or Spendable? **Default:** Kash ESP.
4. Does Send abroad spend Spendable or Kash? **Default:** Spendable.

## Verification

- Tests: the approve step is required for every outgoing action, wrong PIN counts and lockout, an expired quote refreshes, failure and insufficient-money paths.
- Every flow walked end to end at 360 px in light and dark, including failure, with no dead ends against [docs/flows.md](../flows.md).

## Update, 2026-12-05

Product decisions after this ADR: Kash is what people hold, shown as a quantity and never in dollars; Espees (ESP) is accepted for topping up and paying, not held as its own balance; Spendable is renamed Spend; Phoenix Microfinance Bank is the only payout bank; the Kash Card carries Kash's own mark, not the Freedom network.
