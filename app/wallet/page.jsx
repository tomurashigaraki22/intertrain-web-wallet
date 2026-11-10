"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import qrcode from "qrcode-generator";
import AddWsk from "./AddWsk";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { addActivity, getActivity } from "@/lib/activity";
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
  const [asset, setAsset] = useState("WSK"); // internal key; shown as K^ESP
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
      addActivity({ type: "send", asset: asset === "WSK" ? WSK_TEXT : asset, amount: amt, to: dest, hash: r.hash });
      onSent();
    } catch (e) { setState({ phase: "error", msg: e.message }); }
  };

  if (state.phase === "done") return (
    <Modal title="Sent" onClose={onClose}>
      <div className="ok">✓</div>
      <p className="muted" style={{ textAlign: "center" }}>{amt} {asset === "WSK" ? WSK_TEXT : asset} was confirmed on Intertrain.</p>
      {state.hash && <a className="btn ghost" target="_blank" rel="noreferrer" href={`${EXPLORER}/tx/${state.hash}`}>View on explorer</a>}
      <button className="btn" onClick={onClose}>Done</button>
    </Modal>
  );

  const bad = !dest || !amt || Number(amt) <= 0;
  return (
    <Modal title="Send" onClose={onClose}>
      <label>Asset
        <select value={asset} onChange={(e) => setAsset(e.target.value)}>
          <option value="WSK">{WSK_TEXT}</option>
          {holdings.filter((h) => h.symbol !== "WSK").map((h) => <option key={h.key} value={h.symbol}>{h.symbol}</option>)}
        </select>
      </label>
      <label>To<input value={to} onChange={(e) => setTo(e.target.value)} placeholder="wsk1… or 0x…" spellCheck={false} /></label>
      {to && !dest && <p className="err">Not a valid Intertrain address.</p>}
      <label>Amount<div className="amt"><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" /><button type="button" onClick={() => setAmt(asset === "WSK" ? fromBase(BigInt(toBase(balance, 6)) - fee > 0n ? BigInt(toBase(balance, 6)) - fee : 0n, 6) : held?.amount ?? "0")}>Max</button></div></label>
      <p className="muted small">Available {fmt(held?.amount ?? "0")} {asset === "WSK" ? WSK_TEXT : asset} · Network fee {feeWsk} {WSK_TEXT}</p>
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

const Icon = {
  send: <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" /></svg>,
  receive: <svg viewBox="0 0 24 24"><path d="M17 7 7 17M15 17H7V9" /></svg>,
  add: <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>,
  history: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>,
  home: <svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /></svg>,
  gear: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></svg>,
  lock: <svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>,
  key: <svg viewBox="0 0 24 24"><circle cx="8" cy="14" r="3.5" /><path d="m10.5 11.5 8-8M15 7l2.5 2.5" /></svg>,
  out: <svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>,
  trash: <svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" /></svg>,
  chev: <svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></svg>,
};

const when = (t) => new Date(t).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function Dashboard({ mnemonic, onLock, onReset }) {
  const walletRef = useRef(null);
  if (!walletRef.current) walletRef.current = new Wallet(fromMnemonic(mnemonic), client);
  const wallet = walletRef.current;
  const [tab, setTab] = useState("home");
  const [balance, setBalance] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [fee, setFee] = useState(FEE_FALLBACK);
  const [height, setHeight] = useState(null);
  const [online, setOnline] = useState(true);
  const [modal, setModal] = useState(null);
  const [copied, setCopied] = useState(false);
  const [activity, setActivity] = useState([]);

  const load = useCallback(async () => {
    try {
      const [bal, hold, info] = await Promise.all([wallet.balance(), wallet.holdings(), client.chainInfo()]);
      setBalance(bal); setHoldings(hold.filter((h) => h.symbol !== "WSK")); setHeight(info.finalized_height ?? info.latest_height);
      if (info.fee_minimum) setFee(BigInt(info.fee_minimum));
      setOnline(true);
    } catch { setOnline(false); }
    setActivity(getActivity());
  }, [wallet]);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);
  useEffect(() => { if (!modal) setActivity(getActivity()); }, [modal]);

  const copy = () => { navigator.clipboard?.writeText(wallet.address); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const [whole, frac = ""] = balance === null ? ["—"] : fmt(balance).split(".");

  return (
    <div className="app">
      <header className="topbar">
        <Brand />
        <button className="iconbtn" onClick={onLock} aria-label="Lock wallet">{Icon.lock}</button>
      </header>

      <main className="screen">
        {tab === "home" && (
          <>
            <section className="balance">
              <small>Total balance</small>
              <div className="bal"><span>{whole}</span>{frac && <span className="dec">.{frac}</span>}<Wsk /></div>
              <button className="addrchip" onClick={copy}>{short(wallet.address, 10, 6)}<em>{copied ? "copied" : "copy"}</em></button>
              <p className="net"><i className={online ? "dot on" : "dot"} />{online ? `Mainnet · block ${height ? Number(height).toLocaleString() : "…"}` : "Can't reach the network"}</p>
            </section>

            <nav className="actions" aria-label="Actions">
              <button onClick={() => setModal("send")}><i>{Icon.send}</i><span>Send</span></button>
              <button onClick={() => setModal("receive")}><i>{Icon.receive}</i><span>Receive</span></button>
              <button onClick={() => setModal("add")}><i>{Icon.add}</i><span>Add <Wsk /></span></button>
              <a href={`${EXPLORER}/address/${wallet.address}`} target="_blank" rel="noreferrer"><i>{Icon.history}</i><span>Explorer</span></a>
            </nav>

            <h3 className="sect">Your assets</h3>
            <div className="list">
              <div className="row"><span className="coin gold" /><div><b><Wsk /></b><small>WorldStreet Kash</small></div><div className="r"><b>{balance === null ? "—" : fmt(balance)}</b><small>Native</small></div></div>
              {holdings.map((h) => (
                <div className="row" key={h.key}><span className="coin" /><div><b>{h.symbol}</b><small>Token</small></div><div className="r"><b>{fmt(h.amount)}</b><small>Token</small></div></div>
              ))}
            </div>
            {!holdings.length && <p className="hint">Tokens you receive will show up here.</p>}

            <button className="promo" onClick={() => setModal("add")}>
              <div><b>Get <Wsk /> from USDC</b><small>Bring USDC over from Arbitrum, 1 USDC = 1 <Wsk />, straight to this wallet.</small></div>{Icon.chev}
            </button>
          </>
        )}

        {tab === "activity" && (
          <>
            <h2 className="title">Activity</h2>
            {activity.length ? (
              <div className="list">
                {activity.map((a) => (
                  <a className="row" key={a.id} href={a.hash ? (a.type === "add" ? `https://arbiscan.io/tx/${a.hash}` : `${EXPLORER}/tx/${a.hash}`) : undefined} target="_blank" rel="noreferrer">
                    <span className={`ico ${a.type}`}>{a.type === "send" ? Icon.send : Icon.add}</span>
                    <div><b>{a.type === "send" ? "Sent" : "Added"}</b><small>{when(a.time)}{a.to ? ` · to ${short(a.to, 8, 4)}` : ""}</small></div>
                    <div className="r"><b>{a.type === "send" ? "−" : "+"}{a.amount} {a.type === "add" ? WSK_TEXT : a.asset}</b><small className={a.status === "pending" ? "pend" : ""}>{a.status === "pending" ? "Pending" : "Confirmed"}</small></div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="empty"><i>{Icon.history}</i><b>Nothing here yet</b><p>Sends and deposits you make in this wallet will appear here.</p></div>
            )}
            <a className="more" href={`${EXPLORER}/address/${wallet.address}`} target="_blank" rel="noreferrer">See full history on the explorer {Icon.out}</a>
          </>
        )}

        {tab === "settings" && (
          <>
            <h2 className="title">Settings</h2>
            <div className="list">
              <button className="row" onClick={() => setModal("secret")}><span className="ico">{Icon.key}</span><div><b>Recovery phrase</b><small>Back it up. It is the only way to restore this wallet.</small></div>{Icon.chev}</button>
              <button className="row" onClick={onLock}><span className="ico">{Icon.lock}</span><div><b>Lock wallet</b><small>Ask for your password next time.</small></div>{Icon.chev}</button>
              <a className="row" href={EXPLORER} target="_blank" rel="noreferrer"><span className="ico">{Icon.out}</span><div><b>Block explorer</b><small>explorer.intertrain.online</small></div>{Icon.chev}</a>
            </div>
            <div className="list">
              <div className="row static"><div><b>Network</b><small>Intertrain mainnet · intertrain-1</small></div></div>
              <div className="row static"><div><b>Address</b><small className="mono">{wallet.address}</small></div></div>
            </div>
            <div className="list danger">
              <button className="row" onClick={onReset}><span className="ico">{Icon.trash}</span><div><b>Remove wallet from this device</b><small>You will need your recovery phrase to get it back.</small></div></button>
            </div>
            <p className="hint">Intertrain Wallet · by WorldStreet. Never share your recovery phrase.</p>
          </>
        )}
      </main>

      <nav className="tabbar" aria-label="Main">
        <button className={tab === "home" ? "on" : ""} onClick={() => setTab("home")}>{Icon.home}<span>Home</span></button>
        <button className={tab === "activity" ? "on" : ""} onClick={() => setTab("activity")}>{Icon.history}<span>Activity</span></button>
        <button className="fab" onClick={() => setModal("add")} aria-label="Add"><i>{Icon.add}</i></button>
        <button className={tab === "settings" ? "on" : ""} onClick={() => setTab("settings")}>{Icon.gear}<span>Settings</span></button>
      </nav>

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
  if (stage === "open") return <Dashboard mnemonic={mnemonic} onLock={() => { setMnemonic(null); setStage("locked"); }} onReset={reset} />;
  return (
    <div className="shell center">
      <Brand />
      {stage === "welcome"
        ? <Welcome onDone={(m) => { setMnemonic(m); setStage("open"); }} />
        : <Unlock onUnlock={(m) => { setMnemonic(m); setStage("open"); }} onReset={reset} />}
    </div>
  );
}
