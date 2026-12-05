# Arbitrum USDC -> WSK (direct) — what it needs

State checked 2026-11-10 against the live chain and server.

## Already in place (verified)

- Bridge contract `0x0729F81ACc0948089B0BAcc0685c461F8F54F23B` on Arbitrum One: deployed, **not paused**, 3 deposits so far, 0.6 USDC backing, daily release cap 10,000 USDC.
- Relayer service `worldstreet-arbitrum-wsk-relayer` (`ops/wsc-relayer.py`, `WSC_BRIDGE_DIRECT_WSK=true`) is running and has credited deposits as native WSK via the node's `bridge_wsk_mint`.
- The node's `bridge_status.arbitrum_wsk` shows `paused: true` only because `WSC_ARBITRUM_WSK_BRIDGE_PAUSED` is unset and defaults to fail-closed. It is informational; the wallet reads the contract's own `paused()` instead, so no node restart is needed.

## Fixed in this repo (not yet on the server)

`ops/wsc-relayer.py` (copy in the chain tree): bounded `eth_getLogs` windows (`WSC_RELAYER_MAX_RANGE`, default 2000) with the cursor saved per window, and a mint the node already holds is followed to confirmation instead of retried forever (two deposits have retried ~5,300 times).

## Still needed from you

1. Approve applying the relayer patch and restarting `worldstreet-arbitrum-wsk-relayer`.
2. A paid Arbitrum RPC key for the relayer (the public gateway throws timeouts/resets every few hours).
3. A small real test deposit (1 USDC) through the wallet's Add WSK before it goes live on the site.
4. Hardening before real volume: owner and relayer are the same key today (`0xa28d…86ea`); move ownership to a multisig and keep a separate hot relayer key. The contract is unaudited.
