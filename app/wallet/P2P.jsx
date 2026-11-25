"use client";

/* P2P market: buy and sell Espees (ESP) for naira with other people by bank transfer. The seller locks the Espees in
   escrow through an Espees payment link, and they are only sent to the buyer's Espees wallet once the seller confirms
   the naira arrived, so a buyer never pays into the void and a seller never ships first. */
import { useCallback, useEffect, useRef, useState } from "react";
import { short } from "@/lib/chain";
import { nameOf, cachedName } from "@/lib/names";
import {
  STATUS_TEXT, adAction, checkDeposit, createAd, esp, getAds, getBanks, getConfig, getMe, getTrade, naira, newPayLink,
  openTrade, saveBank, saveEspeesWallet, signIn, tradeAction,
} from "@/lib/p2p";

const I = {
  close: <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>,
  back: <svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6" /></svg>,
  check: <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  copy: <svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h10" /></svg>,
  shield: <svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>,
  bank: <svg viewBox="0 0 24 24"><path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18M12 3 3 8h18z" /></svg>,
  wallet: <svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M16 12.5h2M3 9h15a3 3 0 0 0-3-3" /></svg>,
  plus: <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>,
  send: <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  clock: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>,
  out: <svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>,
};
const Esp = () => <span className="esp-tag">ESP</span>;
const toCents = (t) => { const s = String(t ?? "").trim(); if (!/^\d+(\.\d{0,2})?$/.test(s)) return null; const [w, f = ""] = s.split("."); return Number(w) * 100 + Number((f + "00").slice(0, 2)); };
const espText = (cents) => (cents / 100).toFixed(2).replace(/\.00$/, "");
const num = (t) => { const n = Number(String(t ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : NaN; };
const OPEN = ["awaiting_escrow", "awaiting_payment", "paid", "disputed"];
const initial = (label) => (label.startsWith("@") ? label[1] : label.replace(/^(wsk1|mna1)/, "")[0] || "?").toUpperCase();

function useNames(addresses) {
  const [names, setNames] = useState({});
  const key = [...new Set(addresses)].sort().join(",");
  useEffect(() => {
    let live = true;
    for (const a of key ? key.split(",") : []) {
      const c = cachedName(a);
      if (c) setNames((n) => ({ ...n, [a]: c }));
      else nameOf(a).then((n) => live && n && setNames((m) => ({ ...m, [a]: n }))).catch(() => {});
    }
    return () => { live = false; };
  }, [key]);
  return (a) => (names[a] ? `@${names[a]}` : short(a, 8, 4));
}

function useCountdown(until) {
  const [, tick] = useState(0);
  useEffect(() => { if (!until) return; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, [until]);
  if (!until) return null;
  const ms = new Date(until).getTime() - Date.now();
  if (ms <= 0) return "0:00";
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function Copy({ text, label }) {
  const [ok, setOk] = useState(false);
  return <button className="p2p-copy" onClick={() => { navigator.clipboard?.writeText(text); setOk(true); setTimeout(() => setOk(false), 1400); }} aria-label={`Copy ${label}`}>{ok ? I.check : I.copy}</button>;
}

function Sheet({ title, onClose, onBack, children, foot, busy, wide }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);
  return (
    <div className="sheet-scrim" onClick={busy ? undefined : onClose}>
      <div className={wide ? "sheet wide" : "sheet"} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "P2P"} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          {onBack ? <button className="sheet-btn" onClick={onBack} aria-label="Back" disabled={busy}>{I.back}</button> : <span className="sheet-btn ghost" aria-hidden="true" />}
          <h2>{title}</h2>
          {busy ? <span className="sheet-btn ghost" aria-hidden="true" /> : <button className="sheet-btn" onClick={onClose} aria-label="Close">{I.close}</button>}
        </header>
        <div className="sheet-body">{children}</div>
        {foot && <footer className="sheet-foot">{foot}</footer>}
      </div>
    </div>
  );
}

/* ---------- setup: bank account and Espees wallet ---------- */
function BankSheet({ wallet, current, lookup, onClose, onSaved }) {
  const [banks, setBanks] = useState(null);
  const [code, setCode] = useState(current?.bankCode || ""); const [name, setName] = useState(current?.bankName || "");
  const [acct, setAcct] = useState(current?.accountNumber || ""); const [holder, setHolder] = useState(current?.accountName || "");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  useEffect(() => { getBanks().then(setBanks); }, []);
  const list = banks?.length ? banks : null;
  const needsName = !lookup || !list;
  const ok = (list ? code : name.trim()) && /^\d{10}$/.test(acct) && (!needsName || holder.trim().length > 2);
  const save = async () => {
    setBusy(true); setErr("");
    try {
      const bankName = list ? list.find((b) => b.code === code)?.name : name.trim();
      const r = await saveBank(wallet, { bankCode: list ? code : undefined, bankName, accountNumber: acct, accountName: holder.trim() || undefined });
      onSaved(r.bank);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet title="Your bank account" onClose={onClose} busy={busy} foot={<button className="btn" disabled={!ok || busy} onClick={save}>{busy ? "Checking…" : "Save account"}</button>}>
      <p className="muted small">Buyers pay you here when you sell Espees. It is shown only to the person you are trading with.</p>
      <div className="field">
        <span className="flabel">Bank</span>
        {list ? (
          <select value={code} onChange={(e) => setCode(e.target.value)} aria-label="Bank">
            <option value="">Choose your bank</option>
            {list.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
          </select>
        ) : <input value={name} onChange={(e) => setName(e.target.value)} placeholder={banks === null ? "Loading banks…" : "Bank name"} aria-label="Bank name" />}
      </div>
      <div className="field">
        <span className="flabel">Account number</span>
        <input inputMode="numeric" value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10 digits" aria-label="Account number" />
      </div>
      {needsName && (
        <div className="field">
          <span className="flabel">Account name</span>
          <input value={holder} onChange={(e) => setHolder(e.target.value)} placeholder="As your bank shows it" aria-label="Account name" />
        </div>
      )}
      {!needsName && <p className="muted small">We look the name up with your bank, so buyers see exactly who they are paying.</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
}

function WalletSheet({ wallet, current, onClose, onSaved }) {
  const [addr, setAddr] = useState(current || ""); const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const clean = addr.trim();
  const valid = /^[A-Za-z0-9._@:-]{3,120}$/.test(clean);
  const ok = valid && (clean === current || again.trim() === clean);
  const save = async () => {
    setBusy(true); setErr("");
    try { const r = await saveEspeesWallet(wallet, clean); onSaved(r.espeesWallet); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet title="Your Espees wallet" onClose={onClose} busy={busy} foot={<button className="btn" disabled={!ok || busy} onClick={save}>{busy ? "Saving…" : "Save wallet"}</button>}>
      <p className="muted small">Espees you buy land here, and anything refunded to you comes back here. Copy it from your Espees app.</p>
      <div className="field">
        <span className="flabel">Espees wallet address</span>
        <input value={addr} onChange={(e) => setAddr(e.target.value.replace(/\s/g, ""))} placeholder="Paste your wallet address" aria-label="Espees wallet address" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="mono" />
      </div>
      {clean && clean !== current && (
        <div className="field">
          <span className="flabel">Type it again</span>
          <input value={again} onChange={(e) => setAgain(e.target.value.replace(/\s/g, ""))} placeholder="To make sure it's right" aria-label="Confirm Espees wallet address" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="mono" />
          {again && again.trim() !== clean && <p className="err">The two addresses don't match.</p>}
        </div>
      )}
      <p className="p2p-safe">{I.shield}<span>Espees sent to a wrong address can't be recovered, so check every character.</span></p>
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
}

/* ---------- locking Espees in escrow ---------- */
/** The Espees payment link and a live check that it was paid. Used for a new sell ad and a trade into a buy ad. */
function FundBox({ wallet, kind, id, payUrl, amount, onFunded }) {
  const [url, setUrl] = useState(payUrl); const [opened, setOpened] = useState(false);
  const [state, setState] = useState("waiting"); const [err, setErr] = useState("");
  useEffect(() => { if (payUrl) setUrl(payUrl); }, [payUrl]);
  useEffect(() => {
    let live = true;
    const check = () => checkDeposit(wallet, kind, id).then((r) => {
      if (!live) return;
      if (r.status === "pending") { if (r.payUrl) setUrl(r.payUrl); return; }
      setState("done"); onFunded?.(r.status);
    }).catch((e) => live && setErr(e.message));
    check();
    const t = setInterval(check, opened ? 4000 : 10000);
    const onFocus = () => check();
    window.addEventListener("focus", onFocus);
    return () => { live = false; clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, [wallet, kind, id, opened]); // eslint-disable-line react-hooks/exhaustive-deps
  const fresh = async () => { setErr(""); try { const r = await newPayLink(wallet, kind, id); setUrl(r.payUrl); setOpened(false); } catch (e) { setErr(e.message); } };

  if (state === "done") return <p className="notice good">{esp(amount)} ESP is locked in escrow.</p>;
  return (
    <div className="p2p-bank p2p-fund">
      <div className="p2p-bank-h">{I.shield}<span>Lock <b>{esp(amount)} ESP</b> in escrow</span></div>
      <ol className="p2p-howto">
        <li>Open the Espees payment page and sign in to Espees.</li>
        <li>Pay exactly <b>{esp(amount)} ESP</b>. It goes to the P2P escrow, not to the other person.</li>
        <li>Come back here. We pick the payment up by ourselves.</li>
      </ol>
      {url && <a className="btn" href={url} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}>{I.out}<span>{opened ? "Open the payment page again" : `Pay ${esp(amount)} ESP with Espees`}</span></a>}
      {opened && <p className="muted small p2p-wait"><i className="p2p-dot" />Waiting for Espees to confirm your payment…</p>}
      <button className="linkbtn" onClick={fresh}>Link expired or payment declined? Get a new link</button>
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}

function FundSheet({ wallet, kind, id, payUrl, amount, onClose, onFunded }) {
  return (
    <Sheet title="Lock your Espees" onClose={onClose}>
      <FundBox wallet={wallet} kind={kind} id={id} payUrl={payUrl} amount={amount} onFunded={onFunded} />
      <p className="p2p-safe">{I.shield}<span>Your ad goes live for buyers as soon as the Espees are locked. Close it any time and whatever hasn't sold comes back to your Espees wallet.</span></p>
    </Sheet>
  );
}

/* ---------- taking an ad ---------- */
function TakeSheet({ wallet, ad, who, me, onClose, onOpened, onNeedSetup }) {
  const buying = ad.side === "sell"; // the ad sells, so you buy
  const [ngnText, setNgnText] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const price = num(ad.price);
  const ngnVal = num(ngnText);
  const cents = Number.isFinite(ngnVal) && ngnVal > 0 && price > 0 ? Math.floor((Math.round(ngnVal * 100) * 100) / Math.round(price * 100)) : 0;
  const min = num(ad.minNgn), max = num(ad.maxNgn);
  const avail = ad.available != null ? toCents(ad.available) : null;
  const errText = !ngnText ? "" : !(ngnVal >= min) ? `The minimum on this ad is ${naira(min)}.` : ngnVal > max ? `The maximum on this ad is ${naira(max)}.`
    : buying && avail != null && cents > avail ? `Only ${esp(ad.available)} ESP is left on this ad.` : cents <= 0 ? "Enter an amount." : "";
  const go = async () => {
    const p = me?.profile || {};
    if (!p.espeesWallet) return onNeedSetup("wallet");
    if (!buying && !p.bank) return onNeedSetup("bank");
    setBusy(true); setErr("");
    try { const r = await openTrade(wallet, ad.adId, espText(cents)); onOpened(r.tradeId); }
    catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <Sheet title={buying ? <>Buy <Esp /></> : <>Sell <Esp /></>} onClose={onClose} busy={busy}
      foot={<button className="btn" disabled={busy || !!errText || cents <= 0} onClick={go}>{busy ? "Opening trade…" : buying ? "Buy now" : "Sell now"}</button>}>
      <div className="p2p-counter">
        <span className="p2p-avatar">{initial(who(ad.owner))}</span>
        <div><b>{who(ad.owner)}</b><small>{ad.ownerStats?.completed ?? 0} trades{ad.ownerStats?.completionRate != null ? ` · ${ad.ownerStats.completionRate}% completed` : ""}</small></div>
        <div className="r"><b>{naira(ad.price)}</b><small>per ESP</small></div>
      </div>
      <div className="field">
        <span className="flabel">{buying ? "You pay" : "You receive"}</span>
        <div className="p2p-amount">
          <span>₦</span>
          <input inputMode="decimal" value={ngnText} onChange={(e) => setNgnText(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0" aria-label="Amount in naira" autoFocus />
        </div>
        <div className="chips">
          {[min, Math.round((min + max) / 2), max].filter((v, i, a) => v > 0 && a.indexOf(v) === i).map((v) => <button key={v} type="button" onClick={() => setNgnText(String(v))}>{naira(v)}</button>)}
        </div>
        {errText && <p className="err" role="alert">{errText}</p>}
      </div>
      <div className="kesp-rows">
        <div><span>{buying ? "You get" : "You sell"}</span><b>{espText(cents)} ESP</b></div>
        <div><span>Limits</span><b>{naira(min)} – {naira(max)}</b></div>
        <div><span>Payment</span><b>Bank transfer · {ad.payWindowMinutes} min</b></div>
        {buying && me?.profile?.espeesWallet && <div><span>Lands in</span><b className="mono">{short(me.profile.espeesWallet, 6, 4)}</b></div>}
      </div>
      {ad.terms && <p className="p2p-terms">“{ad.terms}”</p>}
      <p className="p2p-safe">{I.shield}<span>{buying
        ? <>The seller's Espees are already locked in escrow. You pay their bank, they release, and the Espees land in your Espees wallet.</>
        : <>Next you lock the Espees in escrow through the Espees payment page. Release only once the naira is in your bank account.</>}</span></p>
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
}

/* ---------- a live trade ---------- */
function TradeRoom({ wallet, tradeId, onClose, onChanged }) {
  const [t, setT] = useState(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState(null); const [ack, setAck] = useState(false);
  const [msg, setMsg] = useState(""); const [reason, setReason] = useState("");
  const chatBox = useRef(null);
  const who = useNames(t ? [t.seller, t.buyer] : []);
  const load = useCallback(() => getTrade(wallet, tradeId).then(setT).catch((e) => setErr(e.message)), [wallet, tradeId]);
  useEffect(() => { load(); const i = setInterval(load, 4000); return () => clearInterval(i); }, [load]);
  // Keep the newest message in view inside the chat box only, never scrolling the whole sheet away from the status.
  useEffect(() => { const el = chatBox.current; if (el) el.scrollTop = el.scrollHeight; }, [t?.messages?.length]);
  const left = useCountdown(t?.status === "awaiting_payment" ? t.payDeadline : t?.status === "awaiting_escrow" ? t.escrowDeadline : null);

  const act = async (action, text) => {
    setBusy(action); setErr("");
    try { setT(await tradeAction(wallet, tradeId, action, text)); setConfirm(null); setAck(false); onChanged?.(); if (action === "message") setMsg(""); }
    catch (e) { setErr(e.message); } finally { setBusy(""); }
  };

  if (!t) return <Sheet title="Trade" onClose={onClose}>{err ? <p className="err">{err}</p> : <p className="muted" style={{ textAlign: "center", padding: 30 }}>Loading the trade…</p>}</Sheet>;
  const buyer = t.role === "buyer";
  const other = buyer ? t.seller : t.buyer;
  const open = OPEN.includes(t.status);
  const done = t.status === "released";
  const steps = ["Escrow", "Payment", "Release"];
  const at = t.status === "awaiting_escrow" ? 0 : t.status === "awaiting_payment" ? 1 : ["paid", "disputed"].includes(t.status) ? 2 : done ? 3 : -1;

  let foot = null;
  if (confirm === "paid") foot = <>
    <label className="check"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />I have sent {naira(t.ngn)} from my own bank account to {t.bank?.accountName}.</label>
    <button className="btn" disabled={!ack || !!busy} onClick={() => act("paid")}>{busy ? "Saving…" : "Yes, I've paid"}</button>
    <button className="btn ghost" onClick={() => { setConfirm(null); setAck(false); }}>Not yet</button></>;
  else if (confirm === "release") foot = <>
    <label className="check"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />I checked my bank app and {naira(t.ngn)} is in my account. Releasing can't be undone.</label>
    <button className="btn" disabled={!ack || !!busy} onClick={() => act("release")}>{busy ? "Releasing…" : `Release ${esp(t.amount)} ESP`}</button>
    <button className="btn ghost" onClick={() => { setConfirm(null); setAck(false); }}>Not yet</button></>;
  else if (confirm === "dispute") foot = <>
    <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What went wrong? Support will review the chat and your proof." aria-label="Dispute reason" style={{ fontFamily: "inherit" }} />
    <button className="btn" disabled={reason.trim().length < 5 || !!busy} onClick={() => act("dispute", reason)}>{busy ? "Sending…" : "Open a dispute"}</button>
    <button className="btn ghost" onClick={() => setConfirm(null)}>Back</button></>;
  else if (confirm === "cancel") foot = <>
    <p className="muted small">{buyer ? "Cancel only if you have not paid. Cancelling often lowers your completion rate." : "If you already paid on the Espees page, cancelling sends it back to your Espees wallet."}</p>
    <button className="btn danger" disabled={!!busy} onClick={() => act("cancel")}>{busy ? "Cancelling…" : "Cancel the trade"}</button>
    <button className="btn ghost" onClick={() => setConfirm(null)}>Keep the trade</button></>;
  else if (buyer && t.status === "awaiting_payment") foot = <><button className="btn" onClick={() => setConfirm("paid")}>I've paid</button><button className="btn ghost" onClick={() => setConfirm("cancel")}>Cancel trade</button></>;
  else if (t.status === "awaiting_escrow") foot = <button className="btn ghost" onClick={() => setConfirm("cancel")}>Cancel trade</button>;
  else if (!buyer && (t.status === "paid" || t.status === "awaiting_payment")) foot = <><button className="btn" onClick={() => setConfirm("release")}>{t.status === "paid" ? "I've received it, release" : "Received early? Release"}</button>{t.status === "paid" && <button className="btn ghost" onClick={() => setConfirm("dispute")}>Payment didn't arrive</button>}</>;
  else if (buyer && t.status === "paid") foot = <button className="btn ghost" onClick={() => setConfirm("dispute")}>Seller isn't releasing</button>;
  else if (!open) foot = <button className="btn" onClick={onClose}>Done</button>;

  return (
    <Sheet wide title={buyer ? <>Buying <Esp /></> : <>Selling <Esp /></>} onClose={onClose} foot={foot}>
      <div className={`p2p-status s-${t.status}`}>
        <b>{STATUS_TEXT[t.status]}</b>
        {left && <span>{I.clock}{left}</span>}
      </div>
      {at >= 0 && <ol className="p2p-steps">{steps.map((s, i) => <li key={s} className={i < at ? "done" : i === at ? "now" : ""}><i>{i < at ? I.check : i + 1}</i>{s}</li>)}</ol>}

      <div className="p2p-sum">
        <div><small>{buyer ? "You pay" : "You receive"}</small><b>{naira(t.ngn)}</b></div>
        <div><small>{buyer ? "You get" : "You sell"}</small><b>{esp(t.amount)} <Esp /></b></div>
        <p>at {naira(t.price)} per ESP · with {who(other)}</p>
      </div>

      {!buyer && t.status === "awaiting_escrow" && <FundBox wallet={wallet} kind="trade" id={tradeId} payUrl={t.deposit?.payUrl} amount={t.amount} onFunded={() => { load(); onChanged?.(); }} />}

      {buyer && t.status === "awaiting_payment" && t.bank && (
        <div className="p2p-bank">
          <div className="p2p-bank-h">{I.bank}<span>Transfer exactly <b>{naira(t.ngn)}</b> to</span></div>
          <div className="p2p-bank-row"><span>Bank</span><b>{t.bank.bankName}</b></div>
          <div className="p2p-bank-row"><span>Account number</span><b className="mono">{t.bank.accountNumber}</b><Copy text={t.bank.accountNumber} label="account number" /></div>
          <div className="p2p-bank-row"><span>Account name</span><b>{t.bank.accountName}{t.bank.verified && <i className="p2p-ver" title="Name checked with the bank">{I.check}</i>}</b></div>
          <div className="p2p-bank-row"><span>Amount</span><b>{naira(t.ngn)}</b><Copy text={String(t.ngn)} label="amount" /></div>
          <p className="muted small">Pay from an account in your own name. Don't write Espees, crypto or P2P in the transfer note.</p>
        </div>
      )}
      {!buyer && ["awaiting_payment", "paid"].includes(t.status) && (
        <p className="notice">{t.status === "paid"
          ? <>{who(t.buyer)} says they've paid <b>{naira(t.ngn)}</b>. Open your bank app and check it's there before you release. Never release on a screenshot.</>
          : <>{who(t.buyer)} is paying {naira(t.ngn)} into your {t.bank?.bankName} account ••{t.bank?.accountNumber?.slice(-4)}.</>}</p>
      )}
      {buyer && t.status === "paid" && <p className="notice">Waiting for {who(t.seller)} to confirm your payment and release. If they don't, open a dispute and support will step in.</p>}
      {buyer && t.status === "awaiting_escrow" && <p className="notice">Waiting for {who(t.seller)} to lock the Espees in escrow. Don't pay yet.</p>}
      {t.status === "disputed" && <p className="notice">Support is reviewing this trade. Add proof of payment and anything useful to the chat. The Espees stay in escrow until it's settled.</p>}
      {done && <p className="notice good">{buyer ? <>{esp(t.amount)} ESP is on its way to your Espees wallet <span className="mono">{short(t.receiveWallet || "", 6, 4)}</span>. It usually lands within a few minutes.</> : <>Trade complete. The buyer has the Espees.</>}</p>}
      {t.status === "cancelled" && <p className="notice">This trade was cancelled.{!buyer ? " Any Espees you locked are back in your ad or on their way to your Espees wallet." : ""}</p>}
      {t.status === "refunded" && <p className="notice">Support refunded the Espees to the seller.</p>}

      <section className="p2p-chat" aria-label={`Chat with ${who(other)}`}>
        <h3>Chat with {who(other)}</h3>
        <div className="p2p-msgs" ref={chatBox}>
          {t.messages.length === 0 && <p className="muted small">Messages stay with this trade. Support can read them in a dispute.</p>}
          {t.messages.map((m, i) => <p key={i} className={m.mine ? "mine" : ""}>{m.text}<small>{new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></p>)}
        </div>
        {open && (
          <form className="p2p-say" onSubmit={(e) => { e.preventDefault(); if (msg.trim()) act("message", msg.trim()); }}>
            <input value={msg} onChange={(e) => setMsg(e.target.value.slice(0, 500))} placeholder="Message" aria-label="Message" />
            <button className="sheet-btn" disabled={!msg.trim() || busy === "message"} aria-label="Send">{I.send}</button>
          </form>
        )}
      </section>
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
}

/* ---------- posting an ad ---------- */
function PostSheet({ wallet, cfg, me, onClose, onPosted, onNeedSetup }) {
  const [side, setSide] = useState("sell");
  const [price, setPrice] = useState(""); const [amount, setAmount] = useState("");
  const [min, setMin] = useState(String(cfg.minNgn || 1000)); const [max, setMax] = useState("");
  const [win, setWin] = useState(30); const [terms, setTerms] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const cents = toCents(amount) ?? 0;
  const p = num(price), lo = num(min), hi = num(max);
  const worth = side === "sell" && p > 0 ? (cents / 100) * p : 0;
  const problem = !(p > 0) ? "Set your price." : !(lo >= (cfg.minNgn || 0)) ? `The minimum per trade is at least ${naira(cfg.minNgn)}.`
    : !(hi >= lo) ? "Set a maximum at or above the minimum." : hi > cfg.maxNgn ? `The maximum per trade is ${naira(cfg.maxNgn)}.`
    : side === "sell" && cents <= 0 ? "How many Espees are you selling?" : side === "sell" && cfg.maxAdEsp && cents > cfg.maxAdEsp * 100 ? `Sell up to ${esp(cfg.maxAdEsp)} ESP per ad.`
    : side === "sell" && worth < lo ? "That amount is worth less than your minimum per trade." : "";
  const go = async () => {
    const pr = me?.profile || {};
    if (!pr.espeesWallet) return onNeedSetup("wallet");
    if (side === "sell" && !pr.bank) return onNeedSetup("bank");
    setBusy(true); setErr("");
    try {
      const r = await createAd(wallet, { side, price: String(p), minNgn: String(lo), maxNgn: String(hi), amountEsp: side === "sell" ? espText(cents) : undefined, payWindowMinutes: win, terms: terms.trim() || undefined });
      onPosted(r);
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <Sheet title="Post an ad" onClose={onClose} busy={busy} foot={<button className="btn" disabled={busy || !!problem} onClick={go}>{busy ? "Posting…" : side === "sell" ? `Post and lock ${cents > 0 ? espText(cents) : ""} ESP` : "Post buy ad"}</button>}>
      <div className="seg" role="tablist">
        <button className={side === "sell" ? "on" : ""} onClick={() => setSide("sell")} role="tab" aria-selected={side === "sell"}>I want to sell</button>
        <button className={side === "buy" ? "on" : ""} onClick={() => setSide("buy")} role="tab" aria-selected={side === "buy"}>I want to buy</button>
      </div>
      <div className="field">
        <span className="flabel">Price per ESP</span>
        <div className="p2p-amount"><span>₦</span><input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" aria-label="Price in naira" /></div>
      </div>
      {side === "sell" && (
        <div className="field">
          <span className="flabel">Amount to sell</span>
          <div className="p2p-amount"><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0" aria-label="Amount of Espees" /><span><Esp /></span></div>
          {worth > 0 && <small className="muted small">Worth {naira(worth)}</small>}
        </div>
      )}
      <div className="p2p-two">
        <div className="field"><span className="flabel">Min per trade</span><div className="p2p-amount sm"><span>₦</span><input inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value.replace(/[^0-9.]/g, ""))} aria-label="Minimum per trade" /></div></div>
        <div className="field"><span className="flabel">Max per trade</span><div className="p2p-amount sm"><span>₦</span><input inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value.replace(/[^0-9.]/g, ""))} placeholder={String(cfg.maxNgn || "")} aria-label="Maximum per trade" /></div></div>
      </div>
      <div className="field">
        <span className="flabel">Time to pay</span>
        <div className="seg four">{(cfg.payWindows || [15, 30, 45, 60]).map((w) => <button key={w} className={win === w ? "on" : ""} onClick={() => setWin(w)}>{w} min</button>)}</div>
      </div>
      <div className="field">
        <span className="flabel">Terms (optional)</span>
        <textarea rows={2} value={terms} onChange={(e) => setTerms(e.target.value.slice(0, 500))} placeholder="e.g. Third-party payments are refused." style={{ fontFamily: "inherit" }} aria-label="Terms" />
      </div>
      {side === "sell" ? <p className="p2p-safe">{I.shield}<span>Next you lock the Espees in escrow on the Espees payment page, so buyers can trade with you instantly. Close the ad any time to get back what hasn't sold.</span></p>
        : <p className="p2p-safe">{I.shield}<span>Sellers lock their Espees in escrow before you pay. You only pay once they're locked, and they land in your Espees wallet.</span></p>}
      {problem && price && <p className="err" role="alert">{problem}</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
}

/* ---------- the market ---------- */
export default function P2P({ wallet, onDone }) {
  const [cfg, setCfg] = useState(null);
  const [side, setSide] = useState("buy"); // what *you* want to do
  const [ads, setAds] = useState(null); const [me, setMe] = useState(null);
  const [err, setErr] = useState(""); const [sheet, setSheet] = useState(null);
  const [tab, setTab] = useState("market");
  const who = useNames([...(ads || []).map((a) => a.owner), ...(me?.trades || []).flatMap((t) => [t.seller, t.buyer])]);

  const loadMe = useCallback(() => getMe(wallet).then(setMe).catch((e) => setErr(e.message)), [wallet]);
  const loadAds = useCallback(() => getAds(side === "buy" ? "sell" : "buy").then(setAds).catch((e) => setErr(e.message)), [side]);
  useEffect(() => {
    getConfig().then((c) => {
      setCfg(c);
      if (!c.enabled) return;
      signIn(wallet).then(loadMe).catch((e) => setErr(e.message));
    });
  }, [wallet]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cfg?.enabled) { setAds(null); loadAds(); } }, [cfg, loadAds]);
  useEffect(() => { if (!cfg?.enabled) return; const t = setInterval(() => { loadAds(); loadMe(); }, 12000); return () => clearInterval(t); }, [cfg, loadAds, loadMe]);
  const refresh = () => { loadAds(); loadMe(); onDone?.(); };
  /** Wallet or bank details are missing: collect them, then go back to what the user was doing. */
  const needSetup = (what, then) => setSheet({ kind: what, then });
  const profile = me?.profile || {};

  if (!cfg) return <><h2 className="title">P2P</h2><p className="muted">Loading the market…</p></>;
  if (!cfg.enabled) return (
    <>
      <h2 className="title">P2P</h2>
      <div className="empty"><i>{I.shield}</i><b>P2P is opening soon</b><p>Buy and sell Espees for naira with other people, protected by escrow.</p></div>
    </>
  );

  const openTrades = (me?.trades || []).filter((t) => OPEN.includes(t.status));
  const pastTrades = (me?.trades || []).filter((t) => !OPEN.includes(t.status));
  const list = (ads || []).filter((a) => !a.mine);

  return (
    <>
      <div className="p2p-head">
        <h2 className="title p2p-title">P2P <Esp /></h2>
        <button className="p2p-post" onClick={() => setSheet({ kind: "post" })}>{I.plus}<span>Post ad</span></button>
      </div>

      {openTrades.length > 0 && (
        <button className="p2p-alert" onClick={() => setSheet({ kind: "trade", tradeId: openTrades[0].tradeId })}>
          <i className="p2p-dot" />
          <div><b>{openTrades.length === 1 ? "You have a trade in progress" : `You have ${openTrades.length} trades in progress`}</b><small>{STATUS_TEXT[openTrades[0].status]} · {naira(openTrades[0].ngn)}</small></div>
          <span className="p2p-go">Open</span>
        </button>
      )}

      <div className="seg" role="tablist" aria-label="Section">
        <button className={tab === "market" ? "on" : ""} onClick={() => setTab("market")} role="tab" aria-selected={tab === "market"}>Market</button>
        <button className={tab === "mine" ? "on" : ""} onClick={() => setTab("mine")} role="tab" aria-selected={tab === "mine"}>My trades & ads{openTrades.length ? ` · ${openTrades.length}` : ""}</button>
      </div>

      {tab === "market" ? (
        <section className="p2p-market">
          <div className="p2p-side" role="tablist" aria-label="Buy or sell">
            <button className={side === "buy" ? "on buy" : ""} onClick={() => setSide("buy")} role="tab" aria-selected={side === "buy"}>Buy Espees</button>
            <button className={side === "sell" ? "on sell" : ""} onClick={() => setSide("sell")} role="tab" aria-selected={side === "sell"}>Sell Espees</button>
          </div>
          {ads === null ? <p className="muted" style={{ textAlign: "center" }}>Loading offers…</p>
            : list.length === 0 ? (
              <div className="empty"><i>{I.shield}</i><b>No offers yet</b><p>{side === "buy" ? "Nobody is selling Espees right now." : "Nobody is buying Espees right now."} Post an ad and be the first.</p><button className="btn ghost" style={{ width: "auto" }} onClick={() => setSheet({ kind: "post" })}>Post an ad</button></div>
            ) : (<>
              <div className="p2p-table" role="region" aria-label="Offers" tabIndex={0}>
                <table>
                  <thead><tr><th>{side === "buy" ? "Seller" : "Buyer"}</th><th>Price / ESP</th><th>Available</th><th>Limits</th><th>Pay within</th><th><span className="sr">Action</span></th></tr></thead>
                  <tbody>
                    {list.map((a) => (
                      <tr key={a.adId}>
                        <td><span className="p2p-who"><span className="p2p-avatar">{initial(who(a.owner))}</span><span><b>{who(a.owner)}</b><small>{a.ownerStats?.completed ?? 0} trades{a.ownerStats?.completionRate != null ? ` · ${a.ownerStats.completionRate}% completed` : ""}</small></span></span></td>
                        <td className="p2p-tprice">{naira(a.price)}</td>
                        <td className="num">{a.available != null ? `${esp(a.available)} ESP` : "Any"}</td>
                        <td className="num dim">{naira(a.minNgn)} – {naira(a.maxNgn)}</td>
                        <td className="dim">{a.payWindowMinutes} min</td>
                        <td className="r"><button className={side === "buy" ? "p2p-cta buy" : "p2p-cta sell"} onClick={() => setSheet({ kind: "take", ad: a })}>{side === "buy" ? "Buy" : "Sell"}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p2p-cards">{list.map((a) => (
              <article className="p2p-ad" key={a.adId}>
                <div className="p2p-ad-top">
                  <span className="p2p-avatar">{initial(who(a.owner))}</span>
                  <div><b>{who(a.owner)}</b><small>{a.ownerStats?.completed ?? 0} trades{a.ownerStats?.completionRate != null ? ` · ${a.ownerStats.completionRate}%` : ""}</small></div>
                  <span className="p2p-time">{I.clock}{a.payWindowMinutes}m</span>
                </div>
                <div className="p2p-ad-mid">
                  <div className="p2p-price"><b>{naira(a.price)}</b><small>/ ESP</small></div>
                  <button className={side === "buy" ? "p2p-cta buy" : "p2p-cta sell"} onClick={() => setSheet({ kind: "take", ad: a })}>{side === "buy" ? "Buy" : "Sell"}</button>
                </div>
                <dl className="p2p-ad-meta">
                  <div><dt>Limit</dt><dd>{naira(a.minNgn)} – {naira(a.maxNgn)}</dd></div>
                  {a.available != null && <div><dt>Available</dt><dd>{esp(a.available)} ESP</dd></div>}
                  <div><dt>Pay by</dt><dd>Bank transfer</dd></div>
                </dl>
              </article>
            ))}</div>
            </>)}
          <p className="p2p-safe">{I.shield}<span>Every trade is escrowed. The seller's Espees are locked before you pay and only sent to your Espees wallet when they confirm your payment. Disputes go to WorldStreet support.</span></p>
        </section>
      ) : (
        <section className="p2p-mine">
          <button className="row p2p-bankrow" onClick={() => setSheet({ kind: "wallet" })}>
            <span className="ico">{I.wallet}</span>
            <div><b>{profile.espeesWallet ? <span className="mono">{short(profile.espeesWallet, 8, 6)}</span> : "Add your Espees wallet"}</b><small>{profile.espeesWallet ? "Your Espees wallet. Bought Espees land here." : "Needed to trade. Espees you buy land here."}</small></div>
          </button>
          <button className="row p2p-bankrow" onClick={() => setSheet({ kind: "bank" })}>
            <span className="ico">{I.bank}</span>
            <div><b>{profile.bank ? `${profile.bank.bankName} ••${profile.bank.accountNumber.slice(-4)}` : "Add your bank account"}</b><small>{profile.bank ? profile.bank.accountName : "Needed to sell. Buyers pay you here."}</small></div>
          </button>

          <div className="sect"><h3>Trades</h3><span>{me?.trades?.length ?? 0}</span></div>
          {me?.trades?.length ? (
            <div className="list">
              {[...openTrades, ...pastTrades].map((t) => (
                <button className="row" key={t.tradeId} onClick={() => setSheet({ kind: "trade", tradeId: t.tradeId })}>
                  <span className={`ico p2p-role ${t.role}`}>{t.role === "buyer" ? "B" : "S"}</span>
                  <div><b>{t.role === "buyer" ? "Buy" : "Sell"} {esp(t.amount)} ESP</b><small className={OPEN.includes(t.status) ? "pend" : ""}>{STATUS_TEXT[t.status]} · with {who(t.role === "buyer" ? t.seller : t.buyer)}</small></div>
                  <div className="r"><b>{naira(t.ngn)}</b><small>{t.createdAt ? new Date(t.createdAt).toLocaleDateString() : ""}</small></div>
                </button>
              ))}
            </div>
          ) : <p className="hint">Your trades will show up here.</p>}

          <div className="sect"><h3>My ads</h3><span>{me?.ads?.length ?? 0}</span></div>
          {me?.ads?.length ? (
            <div className="list">
              {me.ads.map((a) => (
                <div className="row static p2p-myad" key={a.adId}>
                  <span className={`ico p2p-role ${a.side === "sell" ? "seller" : "buyer"}`}>{a.side === "sell" ? "S" : "B"}</span>
                  <div><b>{a.side === "sell" ? "Selling" : "Buying"} at {naira(a.price)}</b><small className={a.status === "funding" ? "pend" : ""}>{a.status === "funding" ? `Lock ${esp(a.total)} ESP to go live` : a.status === "paused" ? "Paused" : a.side === "sell" ? `${esp(a.available)} ESP left · ${naira(a.minNgn)}–${naira(a.maxNgn)}` : `${naira(a.minNgn)}–${naira(a.maxNgn)}`}</small></div>
                  <div className="p2p-adbtns">
                    {a.status === "funding" && <button onClick={() => setSheet({ kind: "fund", id: a.adId, payUrl: a.payUrl, amount: a.total })}>Lock</button>}
                    {a.status === "active" && <button onClick={() => adAction(wallet, a.adId, "pause").then(refresh).catch((e) => setErr(e.message))}>Pause</button>}
                    {a.status === "paused" && <button onClick={() => adAction(wallet, a.adId, "resume").then(refresh).catch((e) => setErr(e.message))}>Resume</button>}
                    <button className="warn" onClick={() => { if (confirm(a.side === "sell" ? "Close this ad? Unsold Espees go back to your Espees wallet." : "Close this ad?")) adAction(wallet, a.adId, "close").then(refresh).catch((e) => setErr(e.message)); }}>Close</button>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="hint">Post an ad to buy or sell Espees at your own price.</p>}
        </section>
      )}
      {err && <p className="err" role="alert" onClick={() => setErr("")}>{err}</p>}

      {sheet?.kind === "take" && <TakeSheet wallet={wallet} ad={sheet.ad} who={who} me={me} onClose={() => setSheet(null)} onNeedSetup={(what) => needSetup(what, sheet)} onOpened={(tradeId) => { refresh(); setSheet({ kind: "trade", tradeId }); }} />}
      {sheet?.kind === "trade" && <TradeRoom wallet={wallet} tradeId={sheet.tradeId} onClose={() => { setSheet(null); refresh(); }} onChanged={refresh} />}
      {sheet?.kind === "post" && <PostSheet wallet={wallet} cfg={cfg} me={me} onClose={() => setSheet(null)} onNeedSetup={(what) => needSetup(what, sheet)}
        onPosted={(r) => { setTab("mine"); refresh(); setSheet(r.deposit ? { kind: "fund", id: r.adId, payUrl: r.deposit.payUrl, amount: r.deposit.amount } : null); }} />}
      {sheet?.kind === "fund" && <FundSheet wallet={wallet} kind="ad" id={sheet.id} payUrl={sheet.payUrl} amount={sheet.amount} onClose={() => { setSheet(null); refresh(); }} onFunded={refresh} />}
      {sheet?.kind === "bank" && <BankSheet wallet={wallet} current={profile.bank} lookup={cfg.bankLookup} onClose={() => setSheet(sheet.then || null)} onSaved={(bank) => { setMe((m) => ({ ...m, profile: { ...(m?.profile || {}), bank } })); setSheet(sheet.then || null); }} />}
      {sheet?.kind === "wallet" && <WalletSheet wallet={wallet} current={profile.espeesWallet} onClose={() => setSheet(sheet.then || null)} onSaved={(espeesWallet) => { setMe((m) => ({ ...m, profile: { ...(m?.profile || {}), espeesWallet } })); setSheet(sheet.then || null); }} />}
    </>
  );
}
