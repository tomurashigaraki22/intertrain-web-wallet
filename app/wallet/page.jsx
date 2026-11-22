"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import qrcode from "qrcode-generator";
import AddWsk from "./AddWsk";
import Sell from "./Sell";
import BuyNaira from "./BuyNaira";
import Launch from "./Launch";
import P2P from "./P2P";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { addActivity, getActivity } from "@/lib/activity";
import { iconUrl } from "@/lib/launch";
import { NAME_RE, cleanName, looksLikeName, checkName, resolveName, nameOf, claimName, cachedName, cacheName } from "@/lib/names";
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
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/* The mark, struck as a solid: stacked copies of the artwork give it real thickness, so the
   edge catches light as it turns. It settles into place once, then only follows the pointer. */
function Coin({ size = 220 }) {
  const [rot, setRot] = useState({ y: -72, x: 10 });
  const lean = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, t0 = performance.now(), settled = reduce;
    const base = () => {
      const t = clamp01((performance.now() - t0) / 1500), e = 1 - Math.pow(1 - t, 3);
      if (t >= 1) settled = true;
      return settled ? -18 : -72 + 54 * e;
    };
    const tick = () => {
      setRot({ y: base() + lean.current.x * 18, x: 10 - lean.current.y * 10 });
      if (!settled || lean.current.x || lean.current.y) raf = requestAnimationFrame(tick); else raf = 0;
    };
    const move = (e) => { lean.current = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; if (!raf) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    addEventListener("pointermove", move);
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  const L = 22;
  return (
    <div className="coin3d-wrap" style={{ width: size, height: size * 1.05 }} aria-hidden>
      <div className="coin3d" style={{ width: size, height: size * 0.92, transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}>
        {Array.from({ length: L }, (_, i) => (
          <img key={i} src="/logo.png" alt="" draggable={false} style={{ transform: `translateZ(${(i - L / 2) * (size / 150)}px)`, filter: `brightness(${0.3 + 0.7 * (i / (L - 1))}) saturate(${0.7 + 0.5 * (i / (L - 1))})` }} />
        ))}
      </div>
      <i className="coin-floor" />
    </div>
  );
}

function Steps({ n, of }) {
  return <div className="steps" aria-label={`Step ${n} of ${of}`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}</div>;
}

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
  const back = () => { setErr(""); setMode(mode === "backup" ? "create" : "start"); };

  const pwFields = (
    <>
      <label>Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></label>
      <label>Confirm password<input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></label>
    </>
  );

  if (mode === "start") return (
    <div className="onb">
      <Brand />
      <Coin />
      <div className="onb-copy">
        <p className="eyebrow">Intertrain Wallet</p>
        <h1>Get your <Wsk /></h1>
        <p className="sub"><Wsk /> is the new name for WSK. Create a wallet in under a minute. Your keys are made on this device and never leave it.</p>
      </div>
      <div className="onb-actions">
        <button className="btn" onClick={() => { const g = generate(); setPhrase(g.mnemonic); setMode("create"); }}>Create a new wallet</button>
        <button className="btn ghost" onClick={() => setMode("import")}>I already have a recovery phrase</button>
      </div>
      <p className="fine">Self-custody · No account · No email</p>
    </div>
  );

  return (
    <div className="onb step">
      <header className="stephead"><button className="iconbtn" onClick={back} aria-label="Back">{Icon.back}</button>{mode !== "import" && <Steps n={mode === "create" ? 1 : 2} of={2} />}<span style={{ width: 40 }} /></header>
      {mode === "create" && (
        <>
          <h2 className="steptitle">Write down your recovery phrase</h2>
          <p className="muted">These 24 words, in order, are the only way to restore your wallet. Anyone who has them controls your <Wsk />. Nobody can recover them for you.</p>
          <div className="words">{phrase.split(" ").map((w, i) => <span key={i}><i>{i + 1}</i>{w}</span>)}</div>
          <label className="check"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />I wrote it down and stored it somewhere safe</label>
          <button className="btn" disabled={!saved} onClick={() => setMode("backup")}>Continue</button>
        </>
      )}
      {mode === "backup" && (
        <>
          <h2 className="steptitle">Set a password</h2>
          <p className="muted">It locks your wallet on this device. You'll enter it each time you open the wallet.</p>
          {pwFields}
          {err && <p className="err">{err}</p>}
          <button className="btn" disabled={busy} onClick={() => finish(phrase)}>{busy ? "Securing your wallet…" : "Create wallet"}</button>
        </>
      )}
      {mode === "import" && (
        <>
          <h2 className="steptitle">Import your wallet</h2>
          <p className="muted">Enter your 12 or 24-word recovery phrase. A phrase from the original Intertrain wallet opens the same address.</p>
          <label>Recovery phrase<textarea rows={3} value={phrase} onChange={(e) => setPhrase(e.target.value)} spellCheck={false} /></label>
          {pwFields}
          {err && <p className="err">{err}</p>}
          <button className="btn" disabled={busy} onClick={() => {
            const m = phrase.trim().toLowerCase().split(/\s+/).join(" ");
            if (!isValidMnemonic(m)) return setErr("That recovery phrase isn't valid. Check each word.");
            finish(m);
          }}>{busy ? "Securing your wallet…" : "Import wallet"}</button>
        </>
      )}
    </div>
  );
}

function Unlock({ onUnlock, onReset }) {
  const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr(""); await tick();
    try { onUnlock(unseal(vaultStore.get(), pw).mnemonic); }
    catch (x) { setErr("That password isn't right."); setBusy(false); }
  };
  return (
    <form className="onb" onSubmit={go}>
      <Brand />
      <Coin size={170} />
      <div className="onb-copy"><h1 className="small">Welcome back</h1><p className="sub">Enter your password to open your wallet.</p></div>
      <div className="onb-actions">
        <label>Password<input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
        {err && <p className="err">{err}</p>}
        <button className="btn" disabled={busy || !pw}>{busy ? "Unlocking…" : "Unlock"}</button>
        <button type="button" className="link-btn" onClick={onReset}>Forgot password? Start over with a recovery phrase</button>
      </div>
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

function Receive({ address, username, onClose }) {
  const [copied, setCopied] = useState(false);
  const [copiedName, setCopiedName] = useState(false);
  return (
    <Modal title="Receive" onClose={onClose}>
      {username && (
        <button className="uname" onClick={() => { navigator.clipboard?.writeText(`@${username}`); setCopiedName(true); setTimeout(() => setCopiedName(false), 1500); }}>
          <span>@{username}</span><i>{copiedName ? Icon.check : Icon.copy}</i>
        </button>
      )}
      <Qr text={address} />
      <p className="addr-text">{address}</p>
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
  const byName = looksLikeName(to);
  const [named, setNamed] = useState({ state: "idle" }); // idle | looking | found | missing | error
  useEffect(() => {
    if (!byName) { setNamed({ state: "idle" }); return; }
    const name = cleanName(to);
    if (!NAME_RE.test(name)) { setNamed({ state: "missing" }); return; }
    let live = true;
    setNamed({ state: "looking" });
    const t = setTimeout(() => resolveName(name)
      .then((address) => live && setNamed(address ? { state: "found", address, name } : { state: "missing" }))
      .catch(() => live && setNamed({ state: "error" })), 350);
    return () => { live = false; clearTimeout(t); };
  }, [to, byName]);
  const dest = byName ? (named.state === "found" ? named.address : null) : tryNormalize(to);

  const submit = async () => {
    setState({ phase: "sending" });
    try {
      const r = asset === "WSK"
        ? await wallet.transfer(dest, amt, { fee })
        : await wallet.transferToken(asset, dest, amt, { fee: Number(fee) });
      setState({ phase: "done", hash: r.hash });
      addActivity({ type: "send", asset: asset === "WSK" ? WSK_TEXT : asset, amount: amt, to: dest, toName: byName ? named.name : undefined, hash: r.hash });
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
      <label>To<input value={to} onChange={(e) => setTo(e.target.value)} placeholder="@username, wsk1… or 0x…" spellCheck={false} autoCapitalize="none" autoCorrect="off" /></label>
      {byName && named.state === "looking" && <p className="muted small">Looking up @{cleanName(to)}…</p>}
      {byName && named.state === "found" && <p className="muted small found">@{named.name} <i>→</i> <span className="mono">{short(named.address, 10, 6)}</span></p>}
      {byName && named.state === "missing" && <p className="err">No one has the username @{cleanName(to)}.</p>}
      {byName && named.state === "error" && <p className="err">Couldn't look that username up. Try again.</p>}
      {to && !byName && !dest && <p className="err">Not a valid Intertrain address.</p>}
      <label>Amount<div className="amt"><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" /><button type="button" onClick={() => setAmt(asset === "WSK" ? fromBase(BigInt(toBase(balance, 6)) - fee > 0n ? BigInt(toBase(balance, 6)) - fee : 0n, 6) : held?.amount ?? "0")}>Max</button></div></label>
      <p className="muted small">Available {fmt(held?.amount ?? "0")} {asset === "WSK" ? WSK_TEXT : asset} · Network fee {feeWsk} {WSK_TEXT}</p>
      {state.phase === "error" && <p className="err">{state.msg}</p>}
      <button className="btn" disabled={bad || state.phase === "sending"} onClick={submit}>{state.phase === "sending" ? "Signing & confirming…" : "Send"}</button>
    </Modal>
  );
}

function Username({ wallet, current, onClose, onChanged }) {
  const [name, setName] = useState("");
  const [check, setCheck] = useState({ state: "idle" }); // idle | checking | ok | no | error
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [claimed, setClaimed] = useState(null);

  useEffect(() => {
    if (!name) { setCheck({ state: "idle" }); return; }
    if (!NAME_RE.test(name)) { setCheck({ state: "no", reason: "Use 3 to 20 letters, numbers or underscores, starting with a letter." }); return; }
    if (name === current) { setCheck({ state: "no", reason: "That's already your username." }); return; }
    let live = true;
    setCheck({ state: "checking" });
    const t = setTimeout(() => checkName(name)
      .then((r) => live && setCheck(r.available ? { state: "ok" } : { state: "no", reason: r.reason || "That username is taken." }))
      .catch(() => live && setCheck({ state: "error" })), 350);
    return () => { live = false; clearTimeout(t); };
  }, [name, current]);

  const claim = async () => {
    setBusy(true); setErr("");
    try { const got = await claimName(wallet, name); setClaimed(got); onChanged(got); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };

  if (claimed) return (
    <Modal title="Username claimed" onClose={onClose}>
      <div className="ok">✓</div>
      <p className="uname-big">@{claimed}</p>
      <p className="muted" style={{ textAlign: "center" }}>Anyone on Intertrain can now send to <b>@{claimed}</b> and it reaches your wallet instantly.</p>
      <button className="btn" onClick={onClose}>Done</button>
    </Modal>
  );

  return (
    <Modal title={current ? "Change username" : "Claim a username"} onClose={onClose}>
      {current && <p className="muted small">Your username is <b>@{current}</b>. Claiming a new one releases it.</p>}
      <label>Username
        <div className="at"><span>@</span><input value={name} onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20))} placeholder="yourname" spellCheck={false} autoCapitalize="none" autoCorrect="off" autoFocus /></div>
      </label>
      {check.state === "checking" && <p className="muted small">Checking…</p>}
      {check.state === "ok" && <p className="okline">@{name} is available.</p>}
      {check.state === "no" && <p className="err">{check.reason}</p>}
      {check.state === "error" && <p className="err">Couldn't check that right now. Try again.</p>}
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={check.state !== "ok" || busy} onClick={claim}>{busy ? "Claiming…" : `Claim @${name || "username"}`}</button>
      <p className="muted small">Free. It doesn't cost anything and isn't a transaction. People can send to your @username instead of a long address.</p>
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
  p2p: <svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3" /><circle cx="16" cy="16" r="3" /><path d="M14 6h4v4M10 18H6v-4M18 6l-4 4M6 18l4-4" /></svg>,
  send: <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" /></svg>,
  receive: <svg viewBox="0 0 24 24"><path d="M17 7 7 17M15 17H7V9" /></svg>,
  add: <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>,
  sell: <svg viewBox="0 0 24 24"><path d="M12 4v13M6 11l6 6 6-6M5 20h14" /></svg>,
  launch: <svg viewBox="0 0 24 24"><path d="M12 3c3 2 5 5 5 9l-2 3H9l-2-3c0-4 2-7 5-9zM9 15l-2 5 5-2 5 2-2-5M12 10.5v.01" /></svg>,
  explore: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>,
  history: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>,
  home: <svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /></svg>,
  gear: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></svg>,
  lock: <svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>,
  user: <svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></svg>,
  key: <svg viewBox="0 0 24 24"><circle cx="8" cy="14" r="3.5" /><path d="m10.5 11.5 8-8M15 7l2.5 2.5" /></svg>,
  out: <svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>,
  trash: <svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" /></svg>,
  chev: <svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></svg>,
  back: <svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6" /></svg>,
  copy: <svg viewBox="0 0 24 24"><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M5 15V6a1 1 0 0 1 1-1h9" /></svg>,
  check: <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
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
  const [chain, setChain] = useState(null); // { latest, finalized, validators }
  const [online, setOnline] = useState(true);
  const [modal, setModal] = useState(null);
  const [copied, setCopied] = useState(false);
  const [activity, setActivity] = useState([]);
  const [icons, setIcons] = useState({});
  const [username, setUsername] = useState(null);
  const card = useRef(null);
  useEffect(() => {
    setUsername(cachedName(wallet.address));
    nameOf(wallet.address).then((n) => { setUsername(n); cacheName(wallet.address, n); }).catch(() => {});
  }, [wallet]);
  const changed = (n) => { setUsername(n); cacheName(wallet.address, n); };

  const load = useCallback(async () => {
    try {
      const [bal, hold, info] = await Promise.all([wallet.balance(), wallet.holdings(), client.chainInfo()]);
      client.tokens().then((ts) => setIcons(Object.fromEntries(ts.map((t) => [t.token_id, iconUrl(t.metadata_uri)])))).catch(() => {});
      setBalance(bal); setHoldings(hold.filter((h) => h.symbol !== "WSK" && !h.key.startsWith("pool:")));
      setChain((c) => ({ ...(c || {}), latest: info.latest_height, finalized: info.finalized_height }));
      if (info.fee_minimum) setFee(BigInt(info.fee_minimum));
      setOnline(true);
    } catch { setOnline(false); }
    setActivity(getActivity());
  }, [wallet]);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);
  useEffect(() => { client.rpc("validator_set").then((v) => setChain((c) => ({ ...(c || {}), validators: v?.validators?.length ?? null }))).catch(() => {}); }, []);
  useEffect(() => { if (!modal) setActivity(getActivity()); }, [modal]);

  // the card tilts a few degrees toward the pointer, and a highlight follows it
  const tilt = (e) => {
    const el = card.current; if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${x * 7}deg`); el.style.setProperty("--rx", `${-y * 6}deg`);
    el.style.setProperty("--hx", `${(x + 0.5) * 100}%`); el.style.setProperty("--hy", `${(y + 0.5) * 100}%`);
  };
  const untilt = () => { const el = card.current; if (!el) return; ["--ry", "--rx"].forEach((k) => el.style.setProperty(k, "0deg")); el.style.setProperty("--hx", "70%"); el.style.setProperty("--hy", "10%"); };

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
            <div className="cardwrap" onPointerMove={tilt} onPointerLeave={untilt}>
              <section className="wcard" ref={card}>
                <div className="wcard-top">
                  <span className="lbl">Balance</span>
                  <span className={online ? "pill on" : "pill"}><i />{online ? "Intertrain" : "Offline"}</span>
                </div>
                <div className="bal"><span>{whole}</span>{frac && <span className="dec">.{frac}</span>}<Wsk /></div>
                <div className="wcard-foot">
                  <button className="addr" onClick={copy} aria-label="Copy address"><span>{short(wallet.address, 11, 7)}</span><i>{copied ? Icon.check : Icon.copy}</i></button>
                </div>
              </section>
            </div>

            <nav className="actions" aria-label="Actions">
              <button onClick={() => setModal("send")}><i>{Icon.send}</i><span>Send</span></button>
              <button onClick={() => setModal("receive")}><i>{Icon.receive}</i><span>Receive</span></button>
              <button className="primary" onClick={() => setModal("buy")}><i>{Icon.add}</i><span>Get <Wsk /></span></button>
              <button onClick={() => setModal("sell")}><i>{Icon.sell}</i><span>Sell</span></button>
            </nav>

            {!username && (
              <button className="promo uprompt" onClick={() => setModal("username")}>
                <span className="promo-badge">New</span>
                <div><b>Claim your @username</b><small>Get paid with a short name instead of an address. Free.</small></div>{Icon.chev}
              </button>
            )}

            <section>
              <div className="sect"><h3>Assets</h3><span>{1 + holdings.length}</span></div>
              <div className="list">
                <div className="row"><span className="coin gold" /><div><b><Wsk /></b><small>WorldStreet Kash</small></div><div className="r"><b>{balance === null ? "—" : fmt(balance)}</b></div></div>
                {holdings.map((h) => (
                  <div className="row" key={h.key}>{icons[h.tokenId] ? <img className="tcoin" src={icons[h.tokenId]} alt="" width={44} height={44} /> : <span className="coin" />}<div><b>{h.symbol}</b><small>Token on Intertrain</small></div><div className="r"><b>{fmt(h.amount)}</b></div></div>
                ))}
              </div>
              {!holdings.length && <p className="hint">Tokens sent to you will appear here.</p>}
            </section>

            <button className="promo" onClick={() => setModal("buy")}>
              <span className="promo-badge">Naira</span>
              <div><b>Buy <Wsk /> with naira</b><small>Pay by bank transfer, credited straight to this wallet.</small></div>{Icon.chev}
            </button>

            <button className="promo" onClick={() => setTab("p2p")}>
              <span className="promo-badge">P2P</span>
              <div><b>Trade <Wsk /> with people</b><small>Set your own price. Every trade is protected by escrow.</small></div>{Icon.chev}
            </button>
          </>
        )}

        {tab === "p2p" && <P2P wallet={wallet} balance={balance ?? "0"} fee={fee} onDone={load} />}

        {tab === "launch" && <Launch wallet={wallet} balance={balance ?? "0"} holdings={holdings} onDone={load} />}

        {tab === "activity" && (
          <>
            <h2 className="title">Activity</h2>
            {activity.length ? (
              <div className="list">
                {activity.map((a) => (
                  <a className="row" key={a.id} href={a.hash ? (a.type === "add" ? `https://arbiscan.io/tx/${a.hash}` : `${EXPLORER}/tx/${a.hash}`) : undefined} target="_blank" rel="noreferrer">
                    <span className={`ico ${a.type}`}>{["send", "sell", "sold", "liq-add"].includes(a.type) ? Icon.send : Icon.receive}</span>
                    <div><b>{{ send: "Sent", sell: "Sold", sold: "Sold", buy: "Bought", "liq-add": "Added liquidity", "liq-remove": "Removed liquidity" }[a.type] ?? "Received"}</b><small>{when(a.time)}{a.toLabel ? ` · ${a.toLabel}` : a.to ? ` · to ${short(a.to, 8, 4)}` : ""}</small></div>
                    <div className="r"><b>{["send", "sell", "sold", "liq-add"].includes(a.type) ? "−" : "+"}{a.amount} {a.type === "add" || a.type === "sell" ? WSK_TEXT : a.asset}</b><small className={a.status === "pending" ? "pend" : ""}>{a.status === "pending" ? "Pending" : "Confirmed"}</small></div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="empty"><i>{Icon.history}</i><b>No activity yet</b><p>What you send and get in this wallet shows up here.</p></div>
            )}
            <a className="more" href={`${EXPLORER}/address/${wallet.address}`} target="_blank" rel="noreferrer">Full history on the explorer {Icon.out}</a>
          </>
        )}

        {tab === "settings" && (
          <>
            <h2 className="title">Settings</h2>
            <div className="list">
              <button className="row" onClick={() => setModal("username")}><span className="ico">{Icon.user}</span><div><b>Username</b><small>{username ? `@${username}` : "Claim one so people can pay you by name."}</small></div>{Icon.chev}</button>
              <button className="row" onClick={() => setModal("secret")}><span className="ico">{Icon.key}</span><div><b>Recovery phrase</b><small>Back it up. It restores this wallet anywhere.</small></div>{Icon.chev}</button>
              <button className="row" onClick={onLock}><span className="ico">{Icon.lock}</span><div><b>Lock wallet</b><small>Ask for your password next time.</small></div>{Icon.chev}</button>
              <a className="row" href={EXPLORER} target="_blank" rel="noreferrer"><span className="ico">{Icon.out}</span><div><b>Block explorer</b><small>explorer.intertrain.online</small></div>{Icon.chev}</a>
            </div>
            <div className="list">
              <div className="row static"><div><b>Network</b><small>Intertrain</small></div></div>
              <div className="row static"><div><b>Your address</b><small className="mono">{wallet.address}</small></div></div>
              <div className="row static"><div><b>About <Wsk /></b><small><Wsk /> is the new name for WSK, the asset of Intertrain.</small></div></div>
            </div>
            <div className="list danger">
              <button className="row" onClick={onReset}><span className="ico">{Icon.trash}</span><div><b>Remove wallet from this device</b><small>You'll need your recovery phrase to get it back.</small></div></button>
            </div>
            <p className="hint">Intertrain Wallet · by WorldStreet</p>
          </>
        )}
      </main>

      <nav className="tabbar" aria-label="Main">
        <button className={tab === "home" ? "on" : ""} onClick={() => setTab("home")}>{Icon.home}<span>Home</span></button>
        <button className={tab === "p2p" ? "on" : ""} onClick={() => setTab("p2p")}>{Icon.p2p}<span>P2P</span></button>
        <button className={tab === "activity" ? "on" : ""} onClick={() => setTab("activity")}>{Icon.history}<span>Activity</span></button>
        <button className={tab === "settings" ? "on" : ""} onClick={() => setTab("settings")}>{Icon.gear}<span>Settings</span></button>
      </nav>

      {modal === "receive" && <Receive address={wallet.address} username={username} onClose={() => setModal(null)} />}
      {modal === "username" && <Username wallet={wallet} current={username} onClose={() => setModal(null)} onChanged={changed} />}
      {modal === "send" && <Send wallet={wallet} balance={balance ?? "0"} holdings={holdings} fee={fee} onClose={() => setModal(null)} onSent={load} />}
      {modal === "secret" && <Secret onClose={() => setModal(null)} />}
      {modal === "sell" && <Sell wallet={wallet} balance={balance ?? "0"} fee={fee} onClose={() => setModal(null)} onDone={load} />}
      {modal === "buy" && <BuyNaira address={wallet.address} onClose={() => setModal(null)} onCredited={load} onUsdc={() => setModal("add")} />}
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

  if (stage === "boot") return <div className="stage" />;
  if (stage === "open") return <Dashboard mnemonic={mnemonic} onLock={() => { setMnemonic(null); setStage("locked"); }} onReset={reset} />;
  return (
    <div className="stage">
      {stage === "welcome"
        ? <Welcome onDone={(m) => { setMnemonic(m); setStage("open"); }} />
        : <Unlock onUnlock={(m) => { setMnemonic(m); setStage("open"); }} onReset={reset} />}
    </div>
  );
}
