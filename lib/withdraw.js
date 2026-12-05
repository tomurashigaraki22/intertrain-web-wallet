// Sell K-ESP for USDC on Arbitrum: a native WithdrawMna operation signed with the wallet's own key.
// It burns the K-ESP, names the Arbitrum 0x address that should receive the USDC, and the bridge
// relayer then releases exactly that USDC from the bridge contract. 1 K-ESP = 1 USDC.
import { keccak_256 } from "@noble/hashes/sha3";
import { client } from "@/lib/chain";

const ARBITRUM_USDC_ASSET = "arbitrum:USDC:mainnet:0xaf88d065e77c8cC2239327C5EDb3A432268e5831";
const MIN_WITHDRAW_MICRO = 100_000n; // 0.1 USDC, mirrors the chain
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

/** EIP-55 checksum form of a 20-byte address given as 40 hex digits. */
function checksum(h40) {
  const lower = h40.toLowerCase();
  const hash = hex(keccak_256(new TextEncoder().encode(lower)));
  return (
    "0x" + [...lower].map((c, i) => (parseInt(hash[i], 16) >= 8 ? c.toUpperCase() : c)).join("")
  );
}

/** Validates an Arbitrum (EVM) address. All-lowercase and all-uppercase are accepted as typed;
 *  mixed case must carry a correct checksum, which catches most typos. */
export function checkArbitrumAddress(input) {
  const v = String(input ?? "").trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(v))
    return { ok: false, problem: "Enter a 0x address with 40 characters after the 0x." };
  const body = v.slice(2);
  if (/^0+$/.test(body))
    return { ok: false, problem: "That is the empty address. Funds sent there are lost." };
  const mixed = body !== body.toLowerCase() && body !== body.toUpperCase();
  if (mixed && checksum(body) !== v)
    return {
      ok: false,
      problem: "The capital letters don't match, so one character is probably wrong.",
    };
  return { ok: true, address: "0x" + body.toLowerCase(), display: checksum(body) };
}

/** Is selling switched on for this network? Reads the node's own status, so the wallet turns the feature on by itself after the upgrade. */
export async function withdrawStatus() {
  try {
    const s = await client.rpc("bridge_status");
    const w = s?.arbitrum_withdraw;
    return {
      enabled: !!w?.enabled,
      minMicro: w?.min_usdc ? BigInt(w.min_usdc) : MIN_WITHDRAW_MICRO,
      known: !!w,
    };
  } catch {
    return { enabled: false, minMicro: MIN_WITHDRAW_MICRO, known: false };
  }
}

/** Builds, signs and submits the withdrawal. Returns the operation id. `amountMicro` is a BigInt of micro-K-ESP. */
export async function sellForUsdc(wallet, amountMicro, destination) {
  const chain = await client.chainInfo();
  const account = await client.account(wallet.address);
  const fee = BigInt(chain.fee_minimum ?? 1);
  if (BigInt(account.balance) < amountMicro + fee)
    throw new Error("You don't have enough to cover the amount and the network fee.");
  const unsigned = {
    version: 1,
    chain_id: chain.chain_id,
    nonce: account.nonce,
    from: wallet.address,
    kind: "WithdrawMna",
    collateral_asset: ARBITRUM_USDC_ASSET,
    amount_usdc: amountMicro.toString(),
    amount_mna: amountMicro.toString(),
    fee: fee.toString(),
    public_key: hex(wallet.publicKey),
    memo: `to:${destination}`,
  };
  const prepared = await client.rpc("mna_swap_prepare", { unsigned });
  const bytes = Uint8Array.from(prepared.signing_bytes.match(/../g).map((h) => parseInt(h, 16)));
  const signature = hex(wallet.keypair.sign(bytes));
  const queued = await client.rpc("mna_swap_broadcast", { operation: { unsigned, signature } });
  return { operationId: queued.operation_id ?? prepared.operation_id, fee };
}

export async function withdrawConfirmed(operationId) {
  const s = await client.rpc("mna_swap_status", { hash: operationId }).catch(() => null);
  return s?.status; // pending | confirmed | reverted | not_found
}
