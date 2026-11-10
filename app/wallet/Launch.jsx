"use client";

import { useEffect, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { fmt } from "@/lib/chain";
import { MAX_KEEP_PCT, poolsEnabled, previewLaunch, validName, validSymbol } from "@/lib/launch";

/* Launch a token with K-ESP liquidity: set the supply, seed the pool, and it has an AMM price from the first block. */
export default function Launch({ balance }) {
  const [live, setLive] = useState(null);
  const [name, setName] = useState(""); const [symbol, setSymbol] = useState("");
  const [supply, setSupply] = useState("1000000"); const [keep, setKeep] = useState(10); const [seed, setSeed] = useState("");
  useEffect(() => { poolsEnabled().then(setLive); }, []);

  const p = previewLaunch({ supplyWhole: supply, keepPct: keep, seedWsk: seed });
  const nameOk = !name || validName(name), symOk = !symbol || validSymbol(symbol);
  const seedNum = Number(seed || 0), short = seedNum > Number(balance);
  const ready = p && validName(name) && validSymbol(symbol) && !short;

  return (
    <>
      <h2 className="title">Launch a token</h2>
      <p className="muted">Create a token and back it with <Wsk /> liquidity. It gets a market price automatically, and anyone can buy or sell it straight away.</p>
      {live === false && <p className="notice">Launching opens with the next network upgrade. You can set everything up now to see exactly what it would do.</p>}

      <div className="form">
        <label>Token name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Moon Coin" maxLength={40} />{!nameOk && <em className="err">Use letters, numbers and spaces.</em>}</label>
        <label>Symbol<input value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))} placeholder="MOON" />{!symOk && <em className="err">2 to 8 letters or numbers.</em>}</label>
        <label>Total supply<input inputMode="numeric" value={supply} onChange={(e) => setSupply(e.target.value.replace(/\D/g, ""))} placeholder="1000000" /><small>Fixed forever. Nobody can mint more.</small></label>
        <label>You keep <b className="pct">{keep}%</b><input type="range" min="0" max={MAX_KEEP_PCT} step="1" value={keep} onChange={(e) => setKeep(Number(e.target.value))} /><small>The rest goes into the pool. You can keep up to {MAX_KEEP_PCT}%.</small></label>
        <label><span><Wsk /> liquidity to seed the pool</span><input inputMode="decimal" value={seed} onChange={(e) => setSeed(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="100" /><small>Minimum 1. You have {fmt(balance)} {WSK_TEXT}.{short && " That's more than you have."}</small></label>
      </div>

      <section className="preview" aria-live="polite">
        <div className="pv-head"><span>Starting price</span><b>{p ? <>{p.priceText} <Wsk /></> : "—"}</b></div>
        <div className="pv-grid">
          <div><small>Market cap at launch</small><b>{p ? <>{p.marketCapText} <Wsk /></> : "—"}</b></div>
          <div><small>Pool receives</small><b>{p ? `${fmt(p.poolWhole.toString())} ${symbol || "tokens"}` : "—"}</b></div>
          <div><small>You receive</small><b>{p ? `${fmt(p.keepWhole.toString())} ${symbol || "tokens"}` : "—"}</b></div>
          <div><small>1 <Wsk /> buys</small><b>{p ? `${p.oneBuysText} ${symbol || "tokens"}` : "—"}</b></div>
        </div>
        <p className="pv-note">The price follows the pool: buying raises it, selling lowers it, and every trade pays a 0.30% fee that stays in the pool. Your seed liquidity is locked forever, so it can't be pulled out.</p>
      </section>

      <button className="btn" disabled={!ready || !live}>{live ? "Launch token" : "Opens with the upgrade"}</button>
    </>
  );
}
