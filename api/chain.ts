import { Client, Wallet, WSK_DECIMALS, fromBase, fromSecret } from "@intertrain-network/sdk";
import { hex } from "@/lib/hex";
import { hmac } from "@noble/hashes/hmac";
import { sha512 } from "@noble/hashes/sha2";
import { generateMnemonic, mnemonicToSeedSync, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english";

// the Intertrain wallet's path; its last number picks the pocket, so old phrases keep their Kash address
const POCKET_PATH = [44, 9999, 0, 0];
const POCKET_INDEX = { kash: 0, spend: 1 } as const;
const HARDENED = 0x80000000;
const ED25519_SEED = new TextEncoder().encode("ed25519 seed");

export type ChainKey = {
  address: string;
  publicKey: Uint8Array;
  sign: (message: Uint8Array) => Uint8Array;
};

// SLIP-0010 hardened derivation, the same function wallet-core runs for index 0
function derive(seed: Uint8Array, path: number[]) {
  let node = hmac(sha512, ED25519_SEED, seed);
  for (const step of path) {
    const index = step + HARDENED;
    const data = new Uint8Array(37);
    data.set(node.slice(0, 32), 1);
    new DataView(data.buffer).setUint32(33, index);
    node = hmac(sha512, node.slice(32), data);
  }
  return node.slice(0, 32);
}

function words(phrase: string) {
  return phrase.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export function normalisePhrase(phrase: string) {
  return words(phrase).join(" ");
}

export function isRecoveryPhrase(phrase: string) {
  const list = words(phrase);
  return (list.length === 12 || list.length === 24) && validateMnemonic(list.join(" "), wordlist);
}

export function newRecoveryPhrase() {
  return generateMnemonic(wordlist, 128);
}

// the vault's two keys; called only by features/vault, and nothing here keeps them
export function pocketKeys(phrase: string): { kash: ChainKey; spend: ChainKey } {
  const seed = mnemonicToSeedSync(normalisePhrase(phrase), "");
  const keyAt = (index: number): ChainKey => {
    const key = fromSecret(derive(seed, [...POCKET_PATH, index]));
    return { address: key.address, publicKey: key.publicKey, sign: key.sign };
  };
  return { kash: keyAt(POCKET_INDEX.kash), spend: keyAt(POCKET_INDEX.spend) };
}

const client = new Client("mainnet", {
  timeout: 20_000,
  fetch: (...args: Parameters<typeof fetch>) => globalThis.fetch(...args),
});

// no balance, no tokens and no transaction ever sent
export async function isUnused(address: string) {
  const account = (await client.account(address)) as {
    balance?: string;
    nonce?: number;
    assets?: Record<string, string>;
  } | null;
  if (!account) return true;
  const hasTokens = Object.values(account.assets ?? {}).some((raw) => BigInt(raw) > 0n);
  return BigInt(account.balance ?? "0") === 0n && (account.nonce ?? 0) === 0 && !hasTokens;
}

// sends Kash (the native balance) and waits until it is in a block, so success is never reported early
export async function sendKash(key: ChainKey, to: string, amountMicro: bigint, memo = "") {
  const wallet = new Wallet(
    { address: key.address, publicKey: key.publicKey, sign: key.sign },
    client
  );
  const sent = (await wallet.transfer(to, fromBase(amountMicro, WSK_DECIMALS), { memo })) as {
    hash: string;
  };
  return sent.hash;
}

const ARBITRUM_USDC = "arbitrum:USDC:mainnet:0xaf88d065e77c8cC2239327C5EDb3A432268e5831";

// burns Kash and names the Arbitrum address the bridge releases the same USDC to (1 Kash = 1 USDC)
export async function burnToArbitrum(key: ChainKey, amountMicro: bigint, payout: string) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(payout)) throw new Error("That payout address isn't valid.");
  const [chain, account] = (await Promise.all([
    client.chainInfo(),
    client.account(key.address),
  ])) as [{ chain_id: string; fee_minimum?: string }, { balance: string; nonce: number }];
  const fee = BigInt(chain.fee_minimum ?? "1");
  if (BigInt(account.balance) < amountMicro + fee) {
    throw new Error("You don't have enough to cover the amount and the network fee.");
  }
  const unsigned = {
    version: 1,
    chain_id: chain.chain_id,
    nonce: account.nonce,
    from: key.address,
    kind: "WithdrawMna",
    collateral_asset: ARBITRUM_USDC,
    amount_usdc: amountMicro.toString(),
    amount_mna: amountMicro.toString(),
    fee: fee.toString(),
    public_key: hex(key.publicKey),
    memo: `to:${payout}`,
  };
  const prepared = (await client.rpc("mna_swap_prepare", { unsigned })) as {
    signing_bytes: string;
    operation_id?: string;
  };
  const bytes = Uint8Array.from(prepared.signing_bytes.match(/../g) ?? [], (b) => parseInt(b, 16));
  const queued = (await client.rpc("mna_swap_broadcast", {
    operation: { unsigned, signature: hex(key.sign(bytes)) },
  })) as { operation_id?: string };
  const operationId = queued.operation_id ?? prepared.operation_id;
  if (!operationId)
    throw new Error("Intertrain didn't confirm the payout. Check Activity before trying again.");
  return operationId;
}
