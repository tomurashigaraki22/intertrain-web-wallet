# ADR-2026-12-06: Merchant portal on Freedom

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-06 ("Approve")

## Context

Freedom's guide (`https://live.freedomnetwork.xyz/llms.txt`, section 6) lets a partner run the merchant side of Kash Card. A merchant is any business that takes card taps: a church, a shop, a school.

- **Register:** `POST /v1/merchants` with a name and purposes. Each merchant gets a wallet held by Freedom (`wallet_address`).
- **Terminals:** each phone that takes payments is a terminal (`POST /v1/merchants/{id}/terminals`). Our server mints a 12-hour `tt_` token for it.
- **Take a payment:** the cashier enters an amount and a purpose, and the customer taps their card on the cashier's phone and types their PIN there. The PIN is sealed on that phone with `pay|{terminal}|{base units}|{purpose}|{P}`. Freedom takes a 1% fee.
- **Payouts and reports:** nets are paid out automatically to the merchant's wallet at Freedom. There are payment lists, payouts and a summary by purpose.
- **Money out:** the merchant's balance leaves only to its own withdrawal address. Changing that address takes 48 hours.

The card key is already on our server.

## Options

### A. A merchant area inside the Kash app

`/business/` screens in this app with the same wallet sign-in. The Kash address that registers a merchant is its owner. Cashiers are ordinary Kash users paired to a terminal by a one-time QR. One codebase, one sign-in, one APK.

### B. A separate merchant app

A clean split, but it doubles build, deploy and design work and needs a second login.

## Decision

Option A.

- **Anyone signed in can register a merchant.** There's no approval step (owner, 2026-12-06).
- **Purposes are free text.** The owner types any label, such as "Offering", "Building fund" or "Lunch". Freedom wants `^[a-z0-9_]{1,32}$`, so we keep a slug for Freedom and the owner's label for display.
- **Owner** (`/business/`):
  - register a merchant (name, purposes, withdrawal address defaulting to the owner's Kash address);
  - add, rename, switch off and pair terminals;
  - totals by purpose, payments and payouts;
  - balance, and withdraw to the withdrawal address;
  - change the withdrawal address, with the 48-hour wait shown.
- **Cashier mode** (`/business/pay/`):
  - amount and purpose, then "Ask them to tap", then the customer's PIN on this phone;
  - approved or declined, with Freedom's reason in plain words;
  - card reading needs Chrome on Android (Web NFC).
- **Backend** (`src/cards/merchants.ts`, routes under `/kash/business/*`):
  - Mongo models `KashMerchant` (owner address, Freedom merchant id, purpose labels) and `KashTerminal` (terminal id, merchant, cashier address, pairing code hash and expiry);
  - owner routes check the caller owns the merchant; cashier routes check the caller is the paired cashier of an active terminal;
  - the tap and sealed PIN pass through to Freedom and are never logged or stored.
- **Not in this step:** Freedom's webhooks. Reports read Freedom's API, which their guide calls the record.

## Consequences

- Any business can take card payments on an Android phone, with payouts and withdrawals in the same app its customers use.
- A merchant's money sits at Freedom, never with us. We hold only the mapping and short-lived tokens.
- iPhones can't take payments yet (no Web NFC).
- Two Mongo models and new routes. No new packages: PIN sealing and the NFC reader come from Kash Card.

## In plain English

A business owner registers in Kash and Freedom opens a wallet for the business. The owner adds cashier phones by showing a QR code each cashier scans. To get paid, the cashier types the amount, the customer taps their Kash Card on the cashier's phone and types their PIN. Freedom keeps 1% and sends the rest to the business wallet. The owner sees totals for each purpose and moves the money to the business's own Kash address. Nobody but the customer sees their PIN.

## Verification

- Backend tests:
  - only the owner manages a merchant;
  - only the paired cashier of an active terminal can take payments;
  - pairing codes work once and expire;
  - purpose labels map to valid slugs;
  - decline codes come back readable.
- Checked at 360 px: register, add and pair a terminal, take a payment (approved, declined, wrong PIN), totals, withdraw, plus the empty and error states.
- Live, with small amounts: register a test business, pair one phone, take one small payment, see the payout, withdraw.
