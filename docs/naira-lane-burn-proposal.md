# Naira-lane burn: proposal for a coordinated validator upgrade

Written 2026-12-01. Status: proposal, not implemented. Nothing in the chain has changed.

## Why

K-ESP minted on the naira lane (`naira_wsk_mint`) is backed by naira sitting in WorldStreet's Flutterwave balance. When that naira leaves (a bill is paid), the K-ESP it backed should leave circulation too.

**What runs today, with no chain change:** the bills worker sends each delivered bill's K-ESP from the bills treasury to the burn address

```
wsk1qyqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzd5hnj      (version 1, key hash = 20 zero bytes)
```

An address is the hash of a public key, so no key can sign for this one. Funds there are out of circulation for good, and anyone can audit the total on the explorer. It is switched on with `BILLS_BURN_ENABLED=true` in the backend.

What the burn address does **not** do:

- It doesn't lower a supply figure the chain itself tracks. The coins still exist, just unspendable.
- It doesn't record _which lane_ the burned K-ESP belonged to. Naira-backed supply has to be worked out off-chain, as naira-lane mints minus transfers to the burn address.

A native burn fixes both. It changes the rules every validator applies, so it can only ship as a coordinated upgrade with an activation height.

## What the chain does today (checked in `intertrain/chain`)

- `AssetOperationKind` has `Mint`, `Burn` (wrapped balances) and `MintNative` (credit native WSK). `wsc-core/src/lib.rs:344`
- `State::apply_asset_operation` **refuses anything but `MintNative` on the naira lane**: "there is nothing on this chain to burn back into a bank account". `wsc-state/src/lib.rs:1689–1694`
- Asset operations carry **no holder signature**. They are trusted because the node only admits them with the operator token (`WSC_NAIRA_OPERATOR_TOKEN`); every validator then applies them. That is fine for a mint, which gives coins. It is not fine for a burn, which takes coins: a leaked operator token could burn anyone's balance.

## Proposed design

A burn must be **signed by the holder**, like a transfer, never authorised by an operator token alone.

1. **New signed transaction kind `BurnNative`** (`wsc-core`): `{ version, chain_id, nonce, from, amount, fee, public_key, lane: AssetId, reference: String, memo }`, signed the same way as a transfer.
2. **State rule** (`wsc-state`), active only from `naira_burn_activation_height`, a chain parameter set by the upgrade. Before that height the kind is rejected, so blocks produced by old and new nodes agree until activation.
   - the signature, chain id, nonce and fee are checked as for transfers;
   - `lane` must satisfy `is_naira_lane`;
   - `amount <= naira_lane_outstanding[lane]`, a **new counter** raised by naira `MintNative` and lowered by `BurnNative`. This is the per-lane naira-backed supply the burn address can't give;
   - debit `amount + fee` from `from`, lower the lane counter, record `reference` (the bill's order id) in `processed_asset_operations` so one bill can't be burned twice.
3. **State root:** the new counter is new state. It goes on the next rung of the state-root ladder at the activation height (the naira lane was deliberately added _without_ one, see `wsc-state/src/lib.rs:519`). Backfill it at activation from the sum of recorded naira `MintNative` operations minus the balance already at the burn address.
4. **RPC:** `naira_wsk_burn_prepare` / `_broadcast`, mirroring `mna_swap_prepare`. The node returns the bytes to sign, the treasury key signs, and there is no operator token.
5. **Backend:** `burnDelivered` in `src/bills/core.ts` changes one call, from "send to the burn address" to "broadcast `BurnNative`". The claim, retry and review handling stays the same.

## Rollout

1. Implement behind the activation height, with tests:
   - a burn before activation is rejected;
   - after activation it debits the holder and lowers the lane counter;
   - a reused `reference` is rejected;
   - burning more than is outstanding is rejected;
   - the state root is unchanged before activation.
2. Run on a devnet with mixed old and new nodes until a height past activation.
3. Announce the height. Every validator upgrades before it.
4. After activation, switch the backend to `BurnNative`. What already went to the burn address is counted by the backfill in step 3 of the design.

## Open decisions

- Whether to fold the burn-address balance into the lane counter at activation (recommended), or leave it as a separate historical figure.
- The activation height, and who coordinates the validator upgrade.
- `intertrain/chain` is not under version control on this machine. Put it in git before any consensus change.
