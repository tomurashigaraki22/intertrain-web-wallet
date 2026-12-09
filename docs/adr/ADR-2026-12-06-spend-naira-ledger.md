# ADR-2026-12-06: Spend is a naira ledger, plus scan to pay

- **Status:** Accepted
- **Approved by:** Tomiwa Raphae, 2026-12-06 (approved in chat)
- **Supersedes:**
  - ADR-2026-12-06-offering-qr (the public `/give/` bank-transfer page)
  - the unapproved scan-to-pay tags draft

## Context

The owner's model (2026-12-06):

- **Spend is web2 money:** naira, for daily life (bills, bank transfers, scan to pay). It is not on chain. It is a ledger in our database, and the naira behind it sits in our Flutterwave balance, which we control.
- **Kash is web3 money:** K-ESP on chain, in the user's own wallet, for anything on chain.
- **Funding Spend:**
  - The app asks Flutterwave for a bank account and shows it in our own design. There is no checkout link.
  - There are no per-user accounts, so no KYC or BVN.
  - Two deposits must never be confused.
- **Scan to pay replaces offerings:**
  - People and churches have tags.
  - A payer can pay a tag from Spend or from Kash.
  - Spend to tag is only a ledger move. Kash to tag is an on-chain send that lands in the receiver's Kash.

What exists today:

- Spend is an on-chain pocket: a second key on the phone, linked to the profile.
  - Bills and bank transfers are paid by sending K-ESP from it to treasuries.
  - Add money mints K-ESP through Onswitch.
- The backend already has `FlutterwaveClient.createDynamicAccount`. It makes a one-time NGN account for a single `tx_ref`, with no BVN. Flutterwave's `verif-hash` webhook check and `verify_by_reference` are also built.
- Bills already pay out of the Flutterwave naira float.

## Options

### A. Spend as a double-entry naira ledger (the owner's model)

Described under Decision.

### B. Keep Spend on chain and only add tags

This keeps the K-ESP treasury dance for every bill and transfer, and doesn't match how the owner wants Spend to work.

## Decision

Option A.

**The ledger**

- Every movement is one ledger entry with balanced lines, in kobo as `bigint` strings. Accounts:
  - `user:<id>:spend`
  - `float:flutterwave` (naira we hold at Flutterwave)
  - `clearing:deposits`, `clearing:bills`, `clearing:transfers`
  - `revenue:fees`
- A debit is a conditional update: it applies only if the balance stays ≥ 0. Two taps at once can never overspend.
- Every write carries an idempotency key, and a repeat returns the first result.
- Entries are never edited. A correction is a new entry that reverses the old one.
- A daily check:
  - Every user balance equals the sum of their lines.
  - The total of all Spend balances is less than or equal to the Flutterwave NGN balance.
  - Any mismatch raises an alert and freezes payouts until a person looks.

**Funding Spend: one account per deposit, no KYC**

1. The person types an amount.
2. The backend makes a deposit row (a UUID that is also the `tx_ref`) and calls `createDynamicAccount` with that amount.
3. The app shows the bank, account number, name, amount and expiry.
4. Each deposit has its own one-time account and reference. Two transfers of the same amount at different times land in two different accounts and can't be credited to the wrong person or twice.
5. Credit happens only after Flutterwave's `charge.completed` webhook (checked with `verif-hash`) and a confirmation through `verify_by_reference`. Only then is the amount Flutterwave says it actually received credited, once, keyed by `tx_ref`.
6. A wrong amount is credited as received and flagged.
7. A worker re-verifies unconfirmed deposits, so a lost webhook only delays the credit.
8. Before building, confirm with Flutterwave (their docs site returned 404 today) how a dynamic account treats an over- or underpayment and a second transfer.

**Bills from Spend**

- Debit the user, then pay Flutterwave from the float, as today.
- A failed bill gets a reversing credit.
- No K-ESP moves, so the bills treasury and its refund fees go away.

**Bank transfers from Spend**

- Debit the user, then pay out with a Flutterwave transfer.
- A failed transfer gets a reversing credit.
- Onswitch's sell path stops being used for Spend.

**Tags and scan to pay**

- A tag is 3 to 20 characters from `a-z 0-9 - _`. Tags share one namespace with usernames.
- Every account's username is its first tag. A church or business account can add more tags (offering, tithe, building), each with a label and a picture. All of an account's tags pay into that account.
- A new **Scan** tab in the dock opens the camera. "My codes" shows each tag's styled QR, and a tag can be typed instead of scanned.
- **Paying a tag:**
  1. Scan or type `@tag`, and see the name, picture and label (never an address).
  2. Pick **Spend** or **Kash**, enter the amount and approve with the PIN.
     - **Spend:** one ledger entry debits the payer's Spend and credits the owner's Spend, with the tag on it. It is instant and free.
     - **Kash:** an on-chain send from the payer's Kash to the owner's Kash address, with the tag in the memo. It lands in their Kash.
  3. Both sides see it in Activity under the tag's label.

**Moving between Spend and Kash**

- Kash to Spend: the person sends K-ESP to the Kash treasury, and once it is seen on chain their Spend is credited at the published rate.
- Spend to Kash: debit Spend, then the treasury sends K-ESP.
- Both use the existing rate and fee rules, and both are idempotent.

**Moving existing users**

- Each phone that still holds on-chain Spend K-ESP is asked once to move it.
- The phone signs a send to the Kash treasury, and the Spend ledger is credited at the rate of that moment.
- Afterwards the phone no longer uses the Spend key.

**Removed** (replace means remove)

- The Spend key's role in payments, in the vault and the payments API.
- The bills treasury K-ESP funding step.
- `/give/` and `/give/qr/`, `POST /kash/offerings`, the offering ledger and `OFFERING_WALLET`, `docs/offering/`, and the offering ADR.
- The styled QR and the shared bank account card stay.

## Consequences

- Bills, transfers and tag payments from Spend no longer wait for the chain.
- We hold every user's Spend naira. That is custody: the licence, the daily check and the ledger are what keep it safe.
- Add money to Spend has no KYC. Each deposit is still tied to the person who asked for its account.
- Large new backend work: the ledger, deposits, Spend payments, tags, the moves between Spend and Kash, and the migration. It ships in phases:
  1. ledger and deposits;
  2. bills and transfers on the ledger;
  3. tags and scan to pay;
  4. moving existing users.
- The Kash Card stays on chain: Freedom funds cards at a `wsk1` address and settles payments in WSK, so the card belongs to Kash, not to the Spend ledger. ADR-2026-12-06-kash-card-on-freedom covers it.

## In plain English

Spend becomes a normal naira balance that we keep, like a bank or fintech app. To add money you type an amount, and we show you a one-time bank account for it. When Flutterwave confirms the transfer, your Spend goes up. Paying bills, sending to banks and paying a church's tag from Spend just moves numbers in our ledger, and the real naira stays in our Flutterwave account. Kash stays your own crypto wallet on chain. Paying a tag from Kash sends crypto to the other person's Kash. Every movement is written down twice, so the books always balance. A daily check makes sure the naira we hold covers everyone's Spend.

## Verification

- Ledger tests:
  - balanced entries only;
  - a debit never goes below zero under concurrent calls;
  - repeated idempotency keys don't double-write;
  - reversals.
- Deposit tests:
  - credit only after webhook and verify;
  - a repeated webhook credits once;
  - a wrong amount is flagged;
  - a lost webhook is recovered by the worker.
- Bills and transfer tests: a failure reverses the debit.
- Tag tests: resolution, namespace clash, Spend move, Kash send.
- Checked at 360 px: Add to Spend, Scan tab, My codes, pay a tag both ways, bills and transfers from Spend, each with loading, empty, error and success.
- Live, with small amounts:
  - a ₦1,500 deposit credited once;
  - a ₦100 bill from Spend;
  - a ₦200 tag payment from Spend and one from Kash;
  - the daily check passes.

## Open

- Flutterwave's handling of over- and underpayments on a dynamic account.
- Fees, if any, on Add to Spend and on Spend to Kash.
- Whether a church account needs checking by us before it shows a "Church" label.
