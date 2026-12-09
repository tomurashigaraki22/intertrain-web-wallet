# ADR-2026-12-06: Send Kash out to a crypto wallet on any network

- **Status:** Accepted
- **Approved by:** owner, in conversation, 2026-12-06: option B, with no per-send cap and the reserve never shown.

## Context

People want to take Kash out to their own wallet on the network and token they choose. The backend already does almost all of it, and the live server matches the local code (checked 2026-12-06):

- `GET /v1/kash/config` reports `walletSend: true`; `GET /v1/crosschain/catalog` lists Base, Polygon, Optimism, Avalanche, BNB Chain, Ethereum, Solana and Tron with their tokens, 5 to 500 Kash per send.
- `POST /kash/quotes` with `kind: "wallet"` prices the send: fee 0.25% (min 0.30, max 100 Kash), what they get, network and minutes. `GET /kash/send/wallet/quote` gives the price per Kash for a live preview.
- Paying runs: fee transfer to the fee treasury, then a Dextopus deposit address is opened for this person, network, token and address (reused next time), then the wallet burns Kash with that address as payout. The bridge releases the same USDC on Arbitrum to it and Dextopus delivers on the chosen network. USDC on Arbitrum skips Dextopus and goes straight to the person.
- The worker follows each send to `delivered` (with the destination transaction) or `review`. If the payout can't open, the fee is refunded automatically.
- In this app, `features/payments` still handles the wallet target, the fee transfer, the burn and polling, and Activity already shows wallet sends. What is gone is the screen: `send/wallet`, the network list and the price call were removed in the redesign.

Gaps found:

1. No screen to pick network, token and address.
2. Review shows only a short address, not what arrives, on which network, or how long it takes. The quote returns those; `getQuote` drops them.
3. The backend never checks the bridge's USDC reserve. It holds 36.87 USDC today while the limit is 500. A larger send would burn Kash and then wait on the bridge with nothing to release.
4. If Dextopus fails or refunds, the USDC goes to our refund address and the send goes to `review`. Getting it back to the person is manual.
5. The deposit address is reused per recipient, and a send is matched to its deposit by amount and time. Two open sends of the same amount to the same address could be confused.

## Options

### A. Rebuild the screen only

Smallest change. Leaves gaps 3 and 5, so a large send can burn Kash with nothing to pay it out.

### B. Rebuild the screen and close the two backend gaps that can lose track of money

Screen as in A, plus two small backend checks before the fee is taken: the send must fit the bridge's reserve, and only one open send per deposit address at a time. Refunds stay manual (gap 4), handled from `review`.

## Decision

Option B.

App (`intertrain-wallet`):

- `app/(flow)/send/wallet/page.tsx` and a `WalletFlow` in `features/send`: network, then token, then paste or scan the address (checked per network family as it is typed), then amount on the keypad with a live "they get about" line, then the shared `PaymentFlow`.
- Networks and tokens come from `/crosschain/catalog` through `features/send/api` (mock and live, one zod schema). Text names only; no token or network logos.
- Review shows: amount, fee, total from Kash, "They get" (estimate), network, address in full, usual time. `getQuote` keeps `receive`, `network`, `token` and `minutes` from the quote. `SlideToConfirm` stays as the confirm for crypto leaving the wallet.
- Entry: one row on the Send hub, "To a crypto wallet". Activity and receipt already handle `delivered`, `pending` and `review`.

Backend (`worldstreet-crypto-backend`):

- `walletLeg.quote` refuses a send larger than the bridge's current USDC reserve, with "We can't send this much right now. Try a smaller amount." The message never names the reserve. Unknown reserve fails closed.
- No per-send cap on wallet sends: the 500 Kash maximum no longer applies to them; the reserve is the only ceiling. The minimum (5 Kash) and the daily account limit in `limits.ts` stay.
- `/crosschain/catalog` stops returning `available`, so the reserve is not public. The app shows no minimum-to-maximum range, only the minimum when an amount is below it.
- `createPayment` refuses a wallet send while another send to the same deposit address is still `awaiting_funding` or `processing`.
- Tests first. No change to fees, the daily limit or the Dextopus client.

## Consequences

- People can withdraw to any listed network and token and see the fee and what arrives before they confirm.
- Sends above the bridge reserve are refused up front instead of stuck after the burn. Large withdrawals depend on the bridge being topped up.
- A second send to the same wallet waits for the first to finish.
- Failed or refunded conversions still need a person to return the money (from `review`).
- No packages added or removed. No new folders.

## In plain English

You pick where the money goes (for example USDT on Tron), paste your wallet address and the amount. Before you slide to confirm, Kash shows the fee, roughly what lands in your wallet and how long it takes. Kash takes the fee, turns your Kash into dollars on our side and hands them to a conversion service that pays your wallet in the token you picked. Activity follows it until it lands. Two new safety checks: we refuse a send bigger than the dollars we can release right now, and one send to the same wallet at a time. If the conversion fails, the money comes back to us and our team returns it to you by hand.

## Verification

- Backend: failing tests first for the reserve check and the one-open-send rule, then `npx vitest run` and `npx tsc --noEmit`.
- App: tests for the catalog schema, address checks per family, quote mapping and the flow steps; `npm run check`.
- Screen checked at 360 px and 412 px, light and dark, with loading, empty catalog, error, insufficient Kash, too-large amount, success, pending and review.
- Not verified without the owner: a real send on mainnet (needs real Kash and moves real money).
