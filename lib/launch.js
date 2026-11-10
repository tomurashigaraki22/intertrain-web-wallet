// Launching a token backed by K-ESP liquidity. The pool maths here mirrors the chain's
// pool engine (constant product, 0.30% fee) so the preview matches what will happen.
import { client } from "@/lib/chain";

export const MIN_SEED_MICRO = 1_000_000n;   // 1 K-ESP, mirrors the chain
export const MAX_KEEP_PCT = 20;
export const TOKEN_DECIMALS = 6;
const ONE = 1_000_000n;

/** Is the AMM live on this network? Asks the node, so the section switches on by itself after the upgrade. */
export async function poolsEnabled() {
  try { await client.rpc("pool_list", { limit: 1 }); return true; } catch { return false; }
}

const isqrt = (n) => { if (n < 2n) return n; let x = n, y = (n + 1n) / 2n; while (y < x) { x = y; y = (x + n / x) / 2n; } return x; };
const fmtNum = (n, max = 6) => Number(n).toLocaleString(undefined, { maximumFractionDigits: max });

/** What a launch would look like. `supplyWhole` and `seedWsk` are decimal strings; `keepPct` is 0-20. */
export function previewLaunch({ supplyWhole, keepPct, seedWsk }) {
  const sup = /^\d+$/.test(supplyWhole || "") ? BigInt(supplyWhole) : null;
  const seedM = (() => { const s = String(seedWsk || ""); if (!/^\d+(\.\d{0,6})?$/.test(s)) return null; const [w, f = ""] = s.split("."); return BigInt(w) * ONE + BigInt((f + "000000").slice(0, 6)); })();
  if (!sup || sup < 1000n || sup > 1_000_000_000_000n || seedM == null || seedM < MIN_SEED_MICRO) return null;
  const total = sup * ONE;
  const keepBps = BigInt(Math.round(Math.min(MAX_KEEP_PCT, Math.max(0, Number(keepPct) || 0)) * 100));
  const keep = (total * keepBps) / 10_000n;
  const pool = total - keep;
  const priceX = Number(seedM) / Number(pool);                 // micro-WSK per base unit == WSK per token
  const k = seedM * pool;
  // What 1 K-ESP would buy right after launch, with the fee.
  const spend = ONE; const inFee = spend * 9970n;
  const oneBuys = (inFee * pool) / (seedM * 10_000n + inFee);
  return {
    totalWhole: sup, keepWhole: keep / ONE, poolWhole: pool / ONE,
    price: priceX, priceText: priceX >= 1 ? fmtNum(priceX, 4) : priceX.toPrecision(3),
    marketCap: priceX * Number(sup), marketCapText: fmtNum(priceX * Number(sup), 2),
    oneBuysText: fmtNum(Number(oneBuys) / 1e6, 2), shares: isqrt(k), seedMicro: seedM,
  };
}

export const validName = (s) => /^[A-Za-z0-9][A-Za-z0-9 .'-]{1,38}[A-Za-z0-9.]$/.test(String(s).trim());
export const validSymbol = (s) => /^[A-Z0-9]{2,8}$/.test(String(s));
