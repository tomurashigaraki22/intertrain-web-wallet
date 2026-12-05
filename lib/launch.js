// Launching a token backed by K-ESP liquidity. The pool maths here mirrors the chain's
// pool engine (constant product, 0.30% fee) so the preview matches what will happen.
import { client } from "@/lib/chain";

const MIN_SEED_MICRO = 1_000_000n; // 1 K-ESP, mirrors the chain
export const MAX_KEEP_PCT = 20;
const ONE = 1_000_000n;

/** Is the AMM live on this network? Asks the node, so the section switches on by itself after the upgrade. */
export async function poolsEnabled() {
  try {
    const r = await client.rpc("pool_list", { limit: 1 });
    return !!r?.enabled;
  } catch {
    return false;
  }
}

const isqrt = (n) => {
  if (n < 2n) return n;
  let x = n,
    y = (n + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x;
};
const fmtNum = (n, max = 6) => Number(n).toLocaleString(undefined, { maximumFractionDigits: max });

/** What a launch would look like. `supplyWhole` and `seedWsk` are decimal strings; `keepPct` is 0-20. */
export function previewLaunch({ supplyWhole, keepPct, seedWsk }) {
  const sup = /^\d+$/.test(supplyWhole || "") ? BigInt(supplyWhole) : null;
  const seedM = (() => {
    const s = String(seedWsk || "");
    if (!/^\d+(\.\d{0,6})?$/.test(s)) return null;
    const [w, f = ""] = s.split(".");
    return BigInt(w) * ONE + BigInt((f + "000000").slice(0, 6));
  })();
  if (!sup || sup < 1000n || sup > 1_000_000_000_000n || seedM == null || seedM < MIN_SEED_MICRO)
    return null;
  const total = sup * ONE;
  const keepBps = BigInt(
    Math.round(Math.min(MAX_KEEP_PCT, Math.max(0, Number(keepPct) || 0)) * 100)
  );
  const keep = (total * keepBps) / 10_000n;
  const pool = total - keep;
  const priceX = Number(seedM) / Number(pool); // micro-WSK per base unit == WSK per token
  const k = seedM * pool;
  // What 1 K-ESP would buy right after launch, with the fee.
  const spend = ONE;
  const inFee = spend * 9970n;
  const oneBuys = (inFee * pool) / (seedM * 10_000n + inFee);
  return {
    totalWhole: sup,
    keepWhole: keep / ONE,
    poolWhole: pool / ONE,
    price: priceX,
    priceText: priceX >= 1 ? fmtNum(priceX, 4) : priceX.toPrecision(3),
    marketCap: priceX * Number(sup),
    marketCapText: fmtNum(priceX * Number(sup), 2),
    oneBuysText: fmtNum(Number(oneBuys) / 1e6, 2),
    shares: isqrt(k),
    seedMicro: seedM,
  };
}

export const validName = (s) =>
  /^[A-Za-z0-9][A-Za-z0-9 .'-]{1,38}[A-Za-z0-9.]$/.test(String(s).trim());
export const validSymbol = (s) => /^[A-Z0-9]{2,8}$/.test(String(s));

/* ---------- token icon ---------- */
const ICON_MAX_BYTES = 100 * 1024;
/** ipfs://<cid> -> the URL this site serves it from. */
export const iconUrl = (uri) =>
  typeof uri === "string" && uri.startsWith("ipfs://") ? `/api/icons/${uri.slice(7)}` : null;

/** Shrinks a chosen image to at most 256px and re-encodes it as PNG, so it is small, square-ish and safe to host. */
export async function prepareIcon(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type))
    throw new Error("Choose a PNG, JPG or WebP image.");
  if (file.size > 8 * 1024 * 1024) throw new Error("That image is too large. Pick one under 8 MB.");
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale)),
    h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d").drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  if (!blob || blob.size > ICON_MAX_BYTES)
    throw new Error("That image is too detailed to use as an icon. Try a simpler one.");
  return blob;
}

async function sha256Hex(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Uploads the prepared icon and returns { uri: "ipfs://…", hash: sha256 hex of the bytes }. */
export async function uploadIcon(blob) {
  const bytes = await blob.arrayBuffer();
  const res = await fetch("/api/icons/upload", {
    method: "POST",
    headers: { "content-type": "application/octet-stream" },
    body: bytes,
  });
  const info = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(info.error || "The icon could not be uploaded. Try again.");
  return { uri: info.uri, hash: await sha256Hex(bytes) };
}

/* ---------- operations ---------- */
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
const ZERO_HASH = "00".repeat(32);

async function submit(wallet, fields) {
  const chain = await client.chainInfo();
  const account = await client.account(wallet.address);
  const unsigned = {
    version: 1,
    chain_id: chain.chain_id,
    nonce: account.nonce,
    from: wallet.address,
    to: null,
    fee: String(chain.fee_minimum ?? 1),
    public_key: hex(wallet.publicKey),
    name: "",
    symbol: "",
    decimals: 6,
    max_supply: null,
    mint_authority: null,
    burn_authority: null,
    freeze_authority: null,
    metadata_uri: "",
    metadata_hash: ZERO_HASH,
    memo: "",
    ...fields,
  };
  const prepared = await client.rpc("token_operation_prepare", { unsigned });
  const bytes = Uint8Array.from(prepared.signing_bytes.match(/../g).map((h) => parseInt(h, 16)));
  const signature = hex(wallet.keypair.sign(bytes));
  await client.rpc("token_operation_broadcast", { operation: { unsigned, signature } });
  return { operationId: prepared.operation_id, tokenId: prepared.token_id };
}

async function confirmed(operationId, tries = 40) {
  for (let i = 0; i < tries; i++) {
    await new Promise((r) => setTimeout(r, 2500));
    const s = await client.rpc("token_operation_status", { hash: operationId }).catch(() => null);
    if (s?.status === "confirmed") return true;
  }
  return false;
}

const micro = (whole) => BigInt(Math.round(Number(whole) * 1e6)).toString();

/** Launch: creates the token and its pool in one signed step. */
export async function launchToken(
  wallet,
  { name, symbol, supplyWhole, keepPct, seedWsk, iconUri, iconHash }
) {
  const keepBps = Math.round(Math.min(MAX_KEEP_PCT, Math.max(0, Number(keepPct) || 0)) * 100);
  const seedMicro = micro(seedWsk);
  const amount = (BigInt(supplyWhole) * ONE).toString();
  const r = await submit(wallet, {
    kind: "PoolLaunch",
    token_id: ZERO_HASH,
    amount,
    name: name.trim(),
    symbol,
    max_supply: amount,
    metadata_uri: iconUri || "",
    metadata_hash: iconHash || ZERO_HASH,
    memo: `seed=${seedMicro};keep=${keepBps}`,
  });
  return { ...r, confirmed: await confirmed(r.operationId) };
}

/** Buy with `wsk` K-ESP; `minOut` is in token base units. */
export async function buyToken(wallet, tokenId, wskWhole, minOut) {
  const r = await submit(wallet, {
    kind: "PoolBuy",
    token_id: tokenId,
    amount: micro(wskWhole),
    memo: `min=${minOut}`,
  });
  return { ...r, confirmed: await confirmed(r.operationId) };
}

/** Sell `tokensBase` (token base units) for at least `minWskMicro`. */
export async function sellToken(wallet, tokenId, tokensBase, minWskMicro) {
  const r = await submit(wallet, {
    kind: "PoolSell",
    token_id: tokenId,
    amount: String(tokensBase),
    memo: `min=${minWskMicro}`,
  });
  return { ...r, confirmed: await confirmed(r.operationId) };
}

export async function listPools(limit = 100) {
  const r = await client.rpc("pool_list", { limit });
  return { enabled: !!r.enabled, pools: r.pools ?? [] };
}
export const quote = (tokenId, side, amount) =>
  client.rpc("pool_quote", { token_id: tokenId, side, amount: String(amount) });

/* ---------- liquidity ---------- */
export const poolDetail = (tokenId, address) =>
  client.rpc("pool_get", { token_id: tokenId, address });

/** What adding `wskMicro` of WSK takes and gives, mirroring the chain: tokens round up, shares round down. */
export function addQuote(pool, wskMicro) {
  const w = BigInt(pool.wsk_reserve),
    t = BigInt(pool.token_reserve),
    s = BigInt(pool.shares);
  if (w === 0n || wskMicro <= 0n) return null;
  const tokens = (wskMicro * t + w - 1n) / w;
  const shares = (wskMicro * s) / w;
  return { tokens, shares };
}

/** Adds liquidity. `maxTokens` and `minShares` are the slippage limits (BigInt). */
export async function addLiquidity(wallet, tokenId, wskMicro, maxTokens, minShares) {
  const r = await submit(wallet, {
    kind: "PoolAddLiquidity",
    token_id: tokenId,
    amount: wskMicro.toString(),
    memo: `max=${maxTokens};min=${minShares}`,
  });
  return { ...r, confirmed: await confirmed(r.operationId) };
}

/** Redeems `shares` for the WSK and tokens they represent, refusing anything under the stated minimums. */
export async function removeLiquidity(wallet, tokenId, shares, minWsk, minTokens) {
  const r = await submit(wallet, {
    kind: "PoolRemoveLiquidity",
    token_id: tokenId,
    amount: shares.toString(),
    memo: `min_wsk=${minWsk};min_tok=${minTokens}`,
  });
  return { ...r, confirmed: await confirmed(r.operationId) };
}
