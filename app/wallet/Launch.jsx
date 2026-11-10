"use client";

import { useEffect, useRef, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { fmt } from "@/lib/chain";
import { addActivity } from "@/lib/activity";
import { MAX_KEEP_PCT, addLiquidity, addQuote, buyToken, poolDetail, removeLiquidity, iconUrl, launchToken, listPools, poolsEnabled, prepareIcon, previewLaunch, quote, sellToken, uploadIcon, validName, validSymbol } from "@/lib/launch";

const whole = (base, d = 6) => Number(base) / 10 ** d;
const priceOf = (p) => Number(p.price_x1e6 ?? 0) / 1e6;
const money = (n) => (n >= 1 ? n.toLocaleString(undefined, { maximumFractionDigits: 4 }) : n === 0 ? "0" : n.toPrecision(3));

function Coin({ pool, size = 44 }) {
  const url = iconUrl(pool.metadata_uri);
  return url ? <img className="tcoin" src={url} alt="" width={size} height={size} /> : <span className="tcoin fallback" style={{ width: size, height: size }}>{pool.symbol.slice(0, 2)}</span>;
}

/* ---------- token sheet: buy, sell, add and remove liquidity ---------- */
function Trade({ wallet, pool: first, balance, holdings, onClose, onDone }) {
  const [pool, setPool] = useState(first);
  const [mode, setMode] = useState("buy");
  const [amt, setAmt] = useState(""); const [out, setOut] = useState(null); const [pct, setPct] = useState(100);
  const [phase, setPhase] = useState("form"); const [err, setErr] = useState("");
  const held = holdings.find((h) => h.tokenId === pool.token_id);
  const heldBase = held ? BigInt(held.raw) : 0n;
  const pos = pool.position ? { shares: BigInt(pool.position.shares), wsk: BigInt(pool.position.wsk), tokens: BigInt(pool.position.tokens) } : { shares: 0n, wsk: 0n, tokens: 0n };
  const amtBase = (() => { const n = Number(amt); return Number.isFinite(n) && n > 0 ? BigInt(Math.floor(n * 1e6)) : 0n; })();

  const refresh = () => poolDetail(pool.token_id, wallet.address).then((p) => setPool((o) => ({ ...o, ...p }))).catch(() => {});
  useEffect(() => { refresh(); }, []); // eslint-disable-line

  // quotes for buy / sell
  useEffect(() => {
    let live = true; setOut(null);
    if (!(mode === "buy" || mode === "sell") || amtBase <= 0n) return;
    const t = setTimeout(() => quote(pool.token_id, mode, amtBase).then((q) => live && setOut(BigInt(q.amount_out))).catch(() => live && setOut(null)), 250);
    return () => { live = false; clearTimeout(t); };
  }, [amt, mode, pool.token_id]); // eslint-disable-line

  const add = mode === "add" ? addQuote(pool, amtBase) : null;
  const removeShares = (pos.shares * BigInt(pct)) / 100n;
  const slip = (v) => (v * 99n) / 100n;

  const tradeMin = out != null ? slip(out) : 0n;
  const over = mode === "buy" ? Number(amt) > Number(balance)
    : mode === "sell" ? amtBase > heldBase
    : mode === "add" ? (Number(amt) > Number(balance) || (add && add.tokens > heldBase)) : false;

  const go = async () => {
    setPhase("working"); setErr("");
    try {
      let r;
      if (mode === "buy") r = await buyToken(wallet, pool.token_id, amt, tradeMin);
      else if (mode === "sell") r = await sellToken(wallet, pool.token_id, amtBase, tradeMin);
      else if (mode === "add") r = await addLiquidity(wallet, pool.token_id, amtBase, (add.tokens * 101n) / 100n + 1n, slip(add.shares));
      else r = await removeLiquidity(wallet, pool.token_id, removeShares, slip(pos.wsk * BigInt(pct) / 100n), slip(pos.tokens * BigInt(pct) / 100n));
      addActivity({ type: { buy: "buy", sell: "sold", add: "liq-add", remove: "liq-remove" }[mode], asset: pool.symbol, amount: mode === "remove" ? `${pct}%` : amt, status: r.confirmed ? "confirmed" : "pending", hash: r.operationId });
      setPhase("done"); onDone?.(); refresh();
    } catch (e) { setErr(e?.message || "That didn't go through."); setPhase("form"); }
  };

  const labels = { buy: "Buy", sell: "Sell", add: "Add liquidity", remove: "Remove liquidity" };
  const ready = mode === "remove" ? pos.shares > 0n : mode === "add" ? !!add && !over : !!out && !over;

  return (
    <div className="scrim" onClick={phase === "working" ? undefined : onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="mhead"><h2>{pool.symbol}</h2><button className="x" onClick={onClose} aria-label="Close">×</button></div>
        {phase === "done" ? (<><div className="ok">✓</div><p className="muted" style={{ textAlign: "center" }}>Done. Your balances update in a moment.</p><button className="btn" onClick={() => { setPhase("form"); setAmt(""); }}>Back to {pool.symbol}</button></>) : (
          <>
            <div className="pv-head"><span>{pool.name}</span><b>{money(priceOf(pool))} <Wsk /></b></div>
            <div className="seg four">{["buy", "sell", "add", "remove"].map((m) => <button key={m} className={mode === m ? "on" : ""} onClick={() => { setMode(m); setAmt(""); setErr(""); }}>{m === "add" ? "Add" : m === "remove" ? "Remove" : labels[m]}</button>)}</div>

            {(mode === "buy" || mode === "sell") && (
              <>
                <label>{mode === "buy" ? <>You pay (<Wsk />)</> : <>You sell ({pool.symbol})</>}<div className="amt"><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" />
                  <button type="button" onClick={() => setAmt(mode === "buy" ? String(Math.max(0, Number(balance) - 0.01)) : String(whole(heldBase)))}>Max</button></div></label>
                <p className="muted small">{mode === "buy" ? `Available ${fmt(balance)} ${WSK_TEXT}` : `You hold ${fmt(whole(heldBase))} ${pool.symbol}`}</p>
                <div className="list"><div className="row static"><div><b>You receive about</b><small>{out != null ? `${fmt(whole(out))} ${mode === "buy" ? pool.symbol : WSK_TEXT}` : "Enter an amount"}</small></div></div></div>
                <p className="muted small">Refused if you'd get more than 1% less than shown. 0.30% fee.</p>
              </>
            )}

            {mode === "add" && (
              <>
                <p className="muted small">Put <Wsk /> and {pool.symbol} into the pool in its current ratio and earn a share of every trade fee. You can take it back out any time.</p>
                <label><span><Wsk /> to add</span><div className="amt"><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" /></div></label>
                <div className="list">
                  <div className="row static"><div><b>You also add</b><small>{add ? `${fmt(whole(add.tokens))} ${pool.symbol}` : "Enter an amount"}</small></div></div>
                  <div className="row static"><div><b>You hold</b><small>{fmt(whole(heldBase))} {pool.symbol} · {fmt(balance)} {WSK_TEXT}</small></div></div>
                </div>
                {add && add.tokens > heldBase && <p className="err">You need {fmt(whole(add.tokens))} {pool.symbol} to pair with that. Buy some first.</p>}
              </>
            )}

            {mode === "remove" && (
              pos.shares > 0n ? (
                <>
                  <div className="list">
                    <div className="row static"><div><b>Your share of the pool</b><small>{fmt(whole(pos.wsk))} {WSK_TEXT} + {fmt(whole(pos.tokens))} {pool.symbol}</small></div></div>
                  </div>
                  <label>Remove <b className="pct">{pct}%</b><input type="range" min="1" max="100" step="1" value={pct} onChange={(e) => setPct(Number(e.target.value))} /></label>
                  <div className="list"><div className="row static"><div><b>You receive about</b><small>{fmt(whole((pos.wsk * BigInt(pct)) / 100n))} {WSK_TEXT} + {fmt(whole((pos.tokens * BigInt(pct)) / 100n))} {pool.symbol}</small></div></div></div>
                </>
              ) : <div className="empty"><b>No liquidity of yours here</b><p>When you add liquidity to this token it shows up here, and you can take it out any time. Seed liquidity from a launch is locked and isn't removable.</p></div>
            )}

            {over && mode !== "add" && <p className="err">That's more than you have.</p>}
            {err && <p className="err">{err}</p>}
            <button className="btn" disabled={!ready || phase === "working"} onClick={go}>{phase === "working" ? "Signing…" : mode === "buy" ? `Buy ${pool.symbol}` : mode === "sell" ? `Sell ${pool.symbol}` : mode === "add" ? "Add liquidity" : "Remove liquidity"}</button>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- market ---------- */
function Market({ wallet, balance, holdings, live, onDone }) {
  const [pools, setPools] = useState(null); const [pick, setPick] = useState(null);
  const load = () => listPools().then((r) => setPools(r.pools)).catch(() => setPools([]));
  useEffect(() => { if (live) load(); }, [live]); // eslint-disable-line
  if (!live) return <div className="empty"><b>No tokens yet</b><p>Tokens launched on Intertrain will show up here once launching opens.</p></div>;
  if (pools === null) return <p className="hint">Loading…</p>;
  if (!pools.length) return <div className="empty"><b>No tokens yet</b><p>Be the first. Launch one from the Launch tab.</p></div>;
  return (
    <>
      <div className="list">
        {pools.map((p) => (
          <button className="row" key={p.token_id} onClick={() => setPick(p)}>
            <Coin pool={p} />
            <div><b>{p.symbol}</b><small>{p.name}</small></div>
            <div className="r"><b>{money(priceOf(p))} <Wsk /></b><small>cap {money(priceOf(p) * whole(p.total_supply))}</small></div>
          </button>
        ))}
      </div>
      {pick && <Trade wallet={wallet} pool={pick} balance={balance} holdings={holdings} onClose={() => { setPick(null); load(); }} onDone={() => { onDone?.(); load(); }} />}
    </>
  );
}

/* ---------- launch form ---------- */
function LaunchForm({ wallet, balance, live, onDone }) {
  const [name, setName] = useState(""); const [symbol, setSymbol] = useState("");
  const [supply, setSupply] = useState("1000000"); const [keep, setKeep] = useState(10); const [seed, setSeed] = useState("");
  const [icon, setIcon] = useState(null); // { blob, preview }
  const [phase, setPhase] = useState("form"); const [err, setErr] = useState(""); const [result, setResult] = useState(null);
  const file = useRef(null);

  const p = previewLaunch({ supplyWhole: supply, keepPct: keep, seedWsk: seed });
  const nameOk = !name || validName(name), symOk = !symbol || validSymbol(symbol);
  const short_ = Number(seed || 0) > Number(balance);
  const ready = p && validName(name) && validSymbol(symbol) && !short_;

  const pickIcon = async (f) => {
    setErr("");
    try { const blob = await prepareIcon(f); setIcon({ blob, preview: URL.createObjectURL(blob) }); }
    catch (e) { setErr(e.message); }
  };
  const go = async () => {
    setPhase("working"); setErr("");
    try {
      let meta = {};
      if (icon) { const up = await uploadIcon(icon.blob); meta = { iconUri: up.uri, iconHash: up.hash }; }
      const r = await launchToken(wallet, { name, symbol, supplyWhole: supply, keepPct: keep, seedWsk: seed, ...meta });
      addActivity({ type: "send", asset: symbol, amount: "launch", status: r.confirmed ? "confirmed" : "pending", hash: r.operationId });
      setResult(r); setPhase("done"); onDone?.();
    } catch (e) { setErr(e?.message || "The launch didn't go through."); setPhase("form"); }
  };

  if (phase === "done") return (
    <div className="empty"><div className="ok">✓</div><b>{symbol} is live</b><p>{result?.confirmed ? "Your token and its pool are on Intertrain." : "Submitted. It will appear in the Market in a moment."}</p></div>
  );

  return (
    <>
      <p className="muted">Create a token and back it with <Wsk /> liquidity. It gets a market price automatically, and anyone can buy or sell it straight away.</p>
      {live === false && <p className="notice">Launching opens with the next network upgrade. You can set everything up now to see exactly what it would do.</p>}
      <div className="form">
        <div className="iconpick">
          <button type="button" className="iconbox" onClick={() => file.current?.click()} aria-label="Choose token icon">
            {icon ? <img src={icon.preview} alt="" /> : <span>+</span>}
          </button>
          <div><b>Token icon</b><small>Optional. PNG, JPG or WebP, shown as a circle.</small>{icon && <button type="button" className="link-btn" onClick={() => setIcon(null)}>Remove</button>}</div>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => e.target.files?.[0] && pickIcon(e.target.files[0])} />
        </div>
        <label>Token name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Moon Coin" maxLength={40} />{!nameOk && <em className="err">Use letters, numbers and spaces.</em>}</label>
        <label>Symbol<input value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))} placeholder="MOON" />{!symOk && <em className="err">2 to 8 letters or numbers.</em>}</label>
        <label>Total supply<input inputMode="numeric" value={supply} onChange={(e) => setSupply(e.target.value.replace(/\D/g, ""))} placeholder="1000000" /><small>Fixed forever. Nobody can mint more.</small></label>
        <label>You keep <b className="pct">{keep}%</b><input type="range" min="0" max={MAX_KEEP_PCT} step="1" value={keep} onChange={(e) => setKeep(Number(e.target.value))} /><small>The rest goes into the pool. You can keep up to {MAX_KEEP_PCT}%.</small></label>
        <label><span><Wsk /> liquidity to seed the pool</span><input inputMode="decimal" value={seed} onChange={(e) => setSeed(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="100" /><small>Minimum 1. You have {fmt(balance)} {WSK_TEXT}.{short_ && " That's more than you have."}</small></label>
      </div>
      <section className="preview" aria-live="polite">
        <div className="pv-head"><span>Starting price</span><b>{p ? <>{p.priceText} <Wsk /></> : "—"}</b></div>
        <div className="pv-grid">
          <div><small>Market cap at launch</small><b>{p ? <>{p.marketCapText} <Wsk /></> : "—"}</b></div>
          <div><small>Pool receives</small><b>{p ? `${fmt(p.poolWhole.toString())} ${symbol || "tokens"}` : "—"}</b></div>
          <div><small>You receive</small><b>{p ? `${fmt(p.keepWhole.toString())} ${symbol || "tokens"}` : "—"}</b></div>
          <div><small>1 <Wsk /> buys</small><b>{p ? `${p.oneBuysText} ${symbol || "tokens"}` : "—"}</b></div>
        </div>
        <p className="pv-note">The price follows the pool: buying raises it, selling lowers it, and every trade pays a 0.30% fee that stays in the pool. Your seed liquidity is locked forever, so it can't be pulled out. The supply and the token's details can never be changed.</p>
      </section>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={!ready || !live || phase === "working"} onClick={go}>{phase === "working" ? "Launching…" : live ? "Launch token" : "Opens with the upgrade"}</button>
    </>
  );
}

export default function Launch({ wallet, balance, holdings, onDone }) {
  const [live, setLive] = useState(null); const [view, setView] = useState("launch");
  useEffect(() => { poolsEnabled().then(setLive); }, []);
  return (
    <>
      <h2 className="title">Tokens</h2>
      <div className="seg"><button className={view === "launch" ? "on" : ""} onClick={() => setView("launch")}>Launch</button><button className={view === "market" ? "on" : ""} onClick={() => setView("market")}>Market</button></div>
      {view === "launch" ? <LaunchForm wallet={wallet} balance={balance} live={live} onDone={onDone} /> : <Market wallet={wallet} balance={balance} holdings={holdings} live={live} onDone={onDone} />}
    </>
  );
}
