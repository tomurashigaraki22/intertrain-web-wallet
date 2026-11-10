"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import qrcode from "qrcode-generator";
import AddWsk from "./AddWsk";
import { client, Wallet, fromBase, toBase, tryNormalize, generate, fromMnemonic, isValidMnemonic, seal, unseal, vaultStore, short, fmt, EXPLORER, FEE_FALLBACK } from "@/lib/chain";

const tick = () => new Promise((r) => setTimeout(r, 30)); // let the UI paint before heavy KDF work

function Qr({ text }) {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  return <div className="qr" dangerouslySetInnerHTML={{ __html: q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) }} />;
}

function Brand() {
  return <a className="wbrand" href="/"><Image src="/logo.png" alt="" width={26} height={24} /><span className="bt">Intertrain<small>by WorldStreet</small></span></a>;
}

/* ---------- onboarding ---------- */
function Welcome({ onDone }) {
  const [mode, setMode] = useState("start"); // start | create | backup | import
  const [phrase, setPhrase] = useState("");
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  const finish = async (mnemonic) => {
    if (pw.length < 8) return setErr("Use at least 8 characters for your password.");
    if (pw !== pw2) return setErr("Passwords don't match.");
    setBusy(true); setErr(""); await tick();
    try { vaultStore.set(seal({ mnemonic }, pw)); onDone(mnemonic); }
    catch (e) { setErr(e.message); setBusy(false); }
  };

  const pwFields = (
    <>
      <label>Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></label>
      <label>Confirm password<input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></label>
    </>
  );

  if (mode === "start") return (
    <div className="panel">
      <h1>Your Intertrain wallet</h1>
      <p className="muted">Keys are created and stored only in this browser. Nothing is sent to a server.</p>
      <button className="btn" onClick={() => { const g = generate(); setPhrase(g.mnemonic); setMode("create"); }}>Create new wallet</button>
      <button className="btn ghost" onClick={() => setMode("import")}>I have a recovery phrase</button>
    </div>
  );

  if (mode === "create") return (
    <div className="panel">
      <h1>Back up your phrase</h1>
      <p className="muted">Write these 24 words down, in order. Anyone with them controls your funds, and nobody can recover them for you.</p>
      <div className="words">{phrase.split(" ").map((w, i) => <span key={i}><i>{i + 1}</i>{w}</span>)}</div>
      <label className="check"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />I wrote it down and stored it somewhere safe</label>
      <button className="btn" disabled={!saved} onClick={() => setMode("backup")}>Continue</button>
    </div>
  );

  if (mode === "backup") return (
    <div className="panel">
      <h1>Set a password</h1>
      <p className="muted">It encrypts your wallet on this device. You'll enter it to unlock.</p>
      {pwFields}
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy} onClick={() => finish(phrase)}>{busy ? "Securing…" : "Create wallet"}</button>
    </div>
  );

  return (
    <div className="panel">
      <h1>Import wallet</h1>
      <p className="muted">Enter your 12 or 24-word recovery phrase. Phrases from the original Intertrain wallet restore the same address.</p>
      <label>Recovery phrase<textarea rows={3} value={phrase} onChange={(e) => setPhrase(e.target.value)} spellCheck={false} /></label>
      {pwFields}
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy} onClick={() => {
        const m = phrase.trim().toLowerCase().split(/\s+/).join(" ");
        if (!isValidMnemonic(m)) return setErr("That recovery phrase isn't valid. Check each word.");
        finish(m);
      }}>{busy ? "Securing…" : "Import wallet"}</button>
      <button className="btn ghost" onClick={() => { setMode("start"); setErr(""); }}>Back</button>
    </div>
  );
}

function Unlock({ onUnlock, onReset }) {
  const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr(""); await tick();
    try { onUnlock(unseal(vaultStore.get(), pw).mnemonic); }
    catch (x) { setErr("Wrong password."); setBusy(false); }
  };
  return (
    <form className="panel" onSubmit={go}>
      <h1>Welcome back</h1>
      <p className="muted">Enter your password to unlock this wallet.</p>
      <label>Password<input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy || !pw}>{busy ? "Unlocking…" : "Unlock"}</button>
      <button type="button" className="link-btn" onClick={onReset}>Forgot password? Start over with a recovery phrase</button>
    </form>
  );
}

/* ---------- dashboard ---------- */
function Modal({ title, onClose, children }) {
  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="mhead"><h2>{title}</h2><button className="x" onClick={onClose} aria-label="Close">×</button></div>
        {children}
      </div>
    </div>
  );
}

function Receive({ address, onClose }) {
  const [copied, setCopied] = useState(false);
  return (
    <Modal title="Receive" onClose={onClose}>
      <Qr text={address} />
      <p className="addr">{address}</p>
      <button className="btn" onClick={() => { navigator.clipboard?.writeText(address); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied ✓" : "Copy address"}</button>
      <p className="muted small">Only send assets on the Intertrain network to this address.</p>
    </Modal>
  );
}

function Send({ wallet, balance, holdings, fee, onClose, onSent }) {
  const [asset, setAsset] = useState("WSK");
  const [to, setTo] = useState(""); const [amt, setAmt] = useState("");
  const [state, setState] = useState({ phase: "form" }); // form|sending|done|error
  const held = asset === "WSK" ? { symbol: "WSK", amount: balance, decimals: 6 } : holdings.find((h) => h.symbol === asset);
  const feeWsk = fromBase(fee, 6);
  const dest = tryNormalize(to);

  const submit = async () => {
    setState({ phase: "sending" });
    try {
      const r = asset === "WSK"
        ? await wallet.transfer(dest, amt, { fee })
        : await wallet.transferToken(asset, dest, amt, { fee: Number(fee) });
      setState({ phase: "done", hash: r.hash });
      onSent();
    } catch (e) { setState({ phase: "error", msg: e.message }); }
  };

  if (state.phase === "done") return (
    <Modal title="Sent" onClose={onClose}>
      <div className="ok">✓</div>
      <p className="muted" style={{ textAlign: "center" }}>{amt} {asset} was confirmed on Intertrain.</p>
      {state.hash && <a className="btn ghost" target="_blank" rel="noreferrer" href={`${EXPLORER}/tx/${state.hash}`}>View on explorer</a>}
      <button className="btn" onClick={onClose}>Done</button>
    </Modal>
  );

  const bad = !dest || !amt || Number(amt) <= 0;
  return (
    <Modal title="Send" onClose={onClose}>
      <label>Asset
        <select value={asset} onChange={(e) => setAsset(e.target.value)}>
          <option value="WSK">WSK</option>
          {holdings.filter((h) => h.symbol !== "WSK").map((h) => <option key={h.key} value={h.symbol}>{h.symbol}</option>)}
        </select>
      </label>
      <label>To<input value={to} onChange={(e) => setTo(e.target.value)} placeholder="wsk1… or 0x…" spellCheck={false} /></label>
      {to && !dest && <p className="err">Not a valid Intertrain address.</p>}
      <label>Amount<div className="amt"><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" /><button type="button" onClick={() => setAmt(asset === "WSK" ? fromBase(BigInt(toBase(balance, 6)) - fee > 0n ? BigInt(toBase(balance, 6)) - fee : 0n, 6) : held?.amount ?? "0")}>Max</button></div></label>
      <p className="muted small">Available {fmt(held?.amount ?? "0")} {asset} · Network fee {feeWsk} WSK</p>
      {state.phase === "error" && <p className="err">{state.msg}</p>}
      <button className="btn" disabled={bad || state.phase === "sending"} onClick={submit}>{state.phase === "sending" ? "Signing & confirming…" : "Send"}</button>
    </Modal>
  );
}

function Secret({ onClose }) {
  const [pw, setPw] = useState(""); const [phrase, setPhrase] = useState(""); const [err, setErr] = useState("");
  const reveal = async (e) => { e.preventDefault(); await tick(); try { setPhrase(unseal(vaultStore.get(), pw).mnemonic); } catch { setErr("Wrong password."); } };
  return (
    <Modal title="Recovery phrase" onClose={onClose}>
      {phrase ? (<><p className="muted small">Never share this. Anyone who sees it can take your funds.</p><div className="words">{phrase.split(" ").map((w, i) => <span key={i}><i>{i + 1}</i>{w}</span>)}</div></>) : (
        <form onSubmit={reveal}>
          <label>Confirm your password<input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} /></label>
          {err && <p className="err">{err}</p>}
          <button className="btn" disabled={!pw}>Show phrase</button>
        </form>)}
    </Modal>
  );
}

function Dashboard({ mnemonic, onLock, onReset }) {
  const walletRef = useRef(null);
  if (!walletRef.current) walletRef.current = new Wallet(fromMnemonic(mnemonic), client);
  const wallet = walletRef.current;
  const [balance, setBalance] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [fee, setFee] = useState(FEE_FALLBACK);
  const [height, setHeight] = useState(null);
  const [online, setOnline] = useState(true);
  const [modal, setModal] = useState(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      const [bal, hold, info] = await Promise.all([wallet.balance(), wallet.holdings(), client.chainInfo()]);
      setBalance(bal); setHoldings(hold.filter((h) => h.symbol !== "WSK")); setHeight(info.finalized_height ?? info.latest_height);
      if (info.fee_minimum) setFee(BigInt(info.fee_minimum));
      setOnline(true);
    } catch { setOnline(false); }
  }, [wallet]);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  const copy = () => { navigator.clipboard?.writeText(wallet.address); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  return (
    <div className="dash">
      <header className="dhead">
        <Brand />
        <div className="net"><span className={online ? "dot on" : "dot"} />{online ? `Mainnet · block ${height ? Number(height).toLocaleString() : "…"}` : "Offline"}</div>
        <div className="menu">
          <button className="chip" onClick={() => setModal("secret")}>Recovery phrase</button>
          <button className="chip" onClick={onLock}>Lock</button>
        </div>
      </header>

      <section className="hero-card">
        <small>WSK balance</small>
        <div className="bal">{balance === null ? "—" : fmt(balance)}<span> WSK</span></div>
        <button className="addrchip" onClick={copy}>{short(wallet.address, 12, 8)} <em>{copied ? "copied" : "copy"}</em></button>
        <div className="actions">
          <button onClick={() => setModal("send")}><b>↑</b>Send</button>
          <button onClick={() => setModal("receive")}><b>↓</b>Receive</button>
          <button onClick={() => setModal("add")}><b>+</b>Add WSK</button>
          <a href={`${EXPLORER}/address/${wallet.address}`} target="_blank" rel="noreferrer"><b>↗</b>Activity</a>
        </div>
      </section>

      <section className="assets">
        <h3>Assets</h3>
        <div className="arow"><span className="coin gold" /><div><b>WSK</b><small>WorldStreet Kash</small></div><div className="r"><b>{balance === null ? "—" : fmt(balance)}</b></div></div>
        {holdings.map((h) => (
          <div className="arow" key={h.key}><span className="coin" /><div><b>{h.symbol}</b><small>Token</small></div><div className="r"><b>{fmt(h.amount)}</b></div></div>
        ))}
        {!holdings.length && <p className="muted small">Tokens you receive will appear here.</p>}
      </section>

      <footer className="dfoot"><button className="link-btn" onClick={onReset}>Remove wallet from this browser</button></footer>

      {modal === "receive" && <Receive address={wallet.address} onClose={() => setModal(null)} />}
      {modal === "send" && <Send wallet={wallet} balance={balance ?? "0"} holdings={holdings} fee={fee} onClose={() => setModal(null)} onSent={load} />}
      {modal === "secret" && <Secret onClose={() => setModal(null)} />}
      {modal === "add" && <AddWsk address={wallet.address} onClose={() => setModal(null)} onCredited={load} />}
    </div>
  );
}

/* ---------- shell ---------- */
export default function WalletApp() {
  const [stage, setStage] = useState("boot"); // boot|welcome|locked|open
  const [mnemonic, setMnemonic] = useState(null);

  useEffect(() => { setStage(vaultStore.get() ? "locked" : "welcome"); }, []);

  const reset = () => {
    if (confirm("Remove this wallet from this browser? Without your recovery phrase, you will lose access to your funds.")) {
      vaultStore.clear(); setMnemonic(null); setStage("welcome");
    }
  };

  if (stage === "boot") return <div className="shell" />;
  if (stage === "open") return <div className="shell"><Dashboard mnemonic={mnemonic} onLock={() => { setMnemonic(null); setStage("locked"); }} onReset={reset} /></div>;
  return (
    <div className="shell center">
      <Brand />
      {stage === "welcome"
        ? <Welcome onDone={(m) => { setMnemonic(m); setStage("open"); }} />
        : <Unlock onUnlock={(m) => { setMnemonic(m); setStage("open"); }} onReset={reset} />}
    </div>
  );
}
