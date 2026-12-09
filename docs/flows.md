# Flows

Every screen in the app, from launch, and where each one leads. A flow is done only when every branch ends on a real screen: success, a recoverable error, or the screen it came from. No "coming soon" toasts on a path that has a screen here.

Legend: ✅ built · 🟡 built but thin · ⬜ missing

## The two balances

| Balance      | What it is                                                    | Money in                                                                                                                                                                               | Money out                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Kash ESP** | Kash, held in the person's own wallet; Espees (ESP) accepted. | **Add money**: debit card (the naira buys Kash through Onswitch), or Kash from another wallet. Bank transfer through Phoenix Bank is coming soon. **Receive**: from another Kash user. | **Send**: to a Kash username (free), or to any crypto wallet in the token the recipient picks (through Dextopus). **Cash out**: Kash into Spend (off-ramp). The full amount lands in Spend; the rate fee comes out of Kash ESP. |
| **Spend**    | Local money, ready for daily spending.                        | Debit card, or cash out from Kash.                                                                                                                                                     | **Transfer** to a Phoenix MFB account, **Airtime**, **Data**, **Pay bills** (electricity, cable, internet), and the Kash Card.                                                                                                  |

Anything that takes money out of the app, or out of the person's control, asks for their passkey or PIN first. See [ADR-2026-12-05-money-movement](adr/ADR-2026-12-05-money-movement.md).

## Launch

1. ✅ Splash, every full page load.
2. No wallet on this phone → ✅ Intro (3 steps) → **Get started** or **I already have an account**.
3. Wallet on this phone → ✅ Lock screen: passkey, or PIN → back to where the person was going.
4. Unlocked → ✅ Home.

## Accounts

- ✅ Create: name and username → passkey → PIN and confirm → setting up → Home.
- ✅ Restore: recovery phrase → passkey → PIN and confirm → setting up → Home.
- ✅ Backup: why → 12 words → check 3 → Home.
- ✅ Lock screen: passkey or PIN, wrong PIN, lockout, recovery phrase.
- ✅ Change PIN: current PIN → new PIN → confirm → done.
- ✅ Passkey settings: on/off, with PIN to turn off.
- ✅ Lock now, and Remove wallet from this phone (warns if not backed up).

## Home

- ✅ Balance card (Kash ESP as a quantity, Spend in local money), currency picker, hide balances.
- ✅ Kash ESP actions: Add money · Send · Receive · Cash out.
- ✅ Spend actions: Transfer · Airtime · Data · Pay bills.
- ✅ Backup reminder, Pay bills grid, Kash Card promo, recent Activity.
- ✅ Notifications (bell): list, unread, each opens its transaction or screen.
- ✅ Help (headset): FAQs by topic, contact support.
- ✅ Scan: ✅ scan to pay (camera, then the Send flow with the recipient filled), ✅ my code.

## Kash ESP flows

- ✅ **Add money** → method:
  - Bank transfer (naira): amount → rate quote (₦ in, Kash out, fee) → account details to pay into (copy, share) → "I've sent it" → pending → credited receipt.
  - Crypto deposit: network → address and QR, supported tokens, warnings → arrives in Activity.
- ✅ **Send** → recipient (username, recent, scan, or wallet address) → amount → (wallet address only) token and network they receive, through Dextopus → review → approve → processing → receipt.
- ✅ **Receive** → ✅ my username code · ✅ wallet address by network.
- ✅ **Cash out** (Kash → Spend) → amount → quote with a rate lock → review → approve → receipt.

## Spend flows

- ✅ **Transfer to bank** → saved recipients or new: bank → account number → name check → amount and note → review → approve → receipt. Save recipient.
- ✅ **Airtime** → phone (mine, recent, contact) → network detected → amount (presets) → review → approve → receipt.
- ✅ **Data** → phone → network → plan (daily, weekly, monthly) → review → approve → receipt.
- ✅ **Electricity** → provider → prepaid or postpaid → meter number → customer check → amount → review → approve → receipt with the token.
- ✅ **Cable TV** → provider → smartcard → customer check → package → review → approve → receipt.
- ✅ **Internet** → provider → account → plan → review → approve → receipt.
- 🟡 **Send abroad** (Centiiv): coming-soon screen with a waitlist until Centiiv is connected. Full flow: → country → recipient (bank or mobile money) → amount with FX quote → review → approve → receipt.
- ✅ **P2P market** → offers (amount and method filters, merchant profile) → buy or sell → order with escrow and a 15 minute pay window → chat with the merchant.
  - Buy: copy the account details → confirm "I've paid" with a checklist → merchant releases → rate → receipt in Activity. Appeal opens 10 minutes after paying.
  - Sell: approve with passkey or PIN to lock Kash in escrow → buyer pays → confirm receipt with a checklist → approve the release → rate → receipt.
  - Cancel with a reason before payment. Dispute from any open order. My orders shows in progress and past orders, with time left to pay.

## Cards

- ✅ No card: choose virtual or physical.
- ✅ Get a card: name on card → fee and funding source → approve → issuing → card ready.
- ✅ Card home: card face, balance, Fund · Details · Freeze · Settings, card activity.
- ✅ Fund card (from Kash) → amount → review → approve → receipt.
- ✅ Card details: approve to reveal number, expiry, CVV; copy each.
- ✅ Freeze and unfreeze, spending limits, online payments on/off.
- ✅ Physical card: delivery address → fee → approve → order tracking.

## Activity

- ✅ List by day, with totals for what is shown.
- ✅ Filters (all, money in, money out, bills, cards) and search.
- ✅ Transaction detail: status timeline, amount and fee, reference, share receipt, report a problem.

## Me

- ✅ Profile and edit, display currency, appearance, passkey, recovery phrase, help, intro again.
- ✅ Security: change PIN, passkey, lock now, remove wallet.
- 🟡 Limits: a sheet on Me with daily limits. Verification comes inside provider flows when one needs it.
- 🟡 About: version and intro on Me; terms and privacy wait for the legal text.

## Shared screens every money flow uses

- ✅ Amount entry with balance, max, fee hint and live conversion.
- ✅ Review: from, to, amount, fee, rate, total, what the recipient gets.
- ✅ Approve: passkey or PIN sheet.
- ✅ Processing, then success receipt (share, view in Activity, done) or a failure with the reason and Try again.
- ✅ Not enough money: shows the shortfall and offers Add money or Cash out.
