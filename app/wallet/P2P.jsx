"use client";

/* P2P market: buy and sell Kᴱˢᴾ for naira with other people by bank transfer. The seller's Kᴱˢᴾ sits in escrow
   until they confirm the naira arrived, so a buyer never pays into the void and a seller never ships first. */
import { useCallback, useEffect, useRef, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { fmt, fromBase, short } from "@/lib/chain";
import { nameOf, cachedName } from "@/lib/names";
import { addActivity } from "@/lib/activity";
import {
  STATUS_TEXT, adAction, createAd, depositToEscrow, getAds, getBanks, getConfig, getMe, getTrade, kesp, naira,
  openTrade, resumeDeposits, saveBank, signIn, tradeAction,
} from "@/lib/p2p";

const I = {
  close: <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>,
  back: <svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6" /></svg>,
  check: <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  copy: <svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h10" /></svg>,
  shield: <svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>,
  bank: <svg viewBox="0 0 24 24"><path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18M12 3 3 8h18z" /></svg>,
  plus: <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>,
  send: <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  clock: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>,
};
const toMicro = (t) => { const s = String(t ?? "").trim(); if (!/^\d+(\.\d{0,6})?$/.test(s)) return null; const [w, f = ""] = s.split("."); return BigInt(w) * 1_000_000n + BigInt((f + "000000").slice(0, 6)); };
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

function Sheet({ title, onClose, onBack, children, foot, busy }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);
  return (
    <div className="sheet-scrim" onClick={busy ? undefined : onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "P2P"} onClick={(e) => e.stopPropagation()}>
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

/* ---------- bank details ---------- */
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
      <p className="muted small">Buyers pay you here when you sell. It is shown only to the person you are trading with.</p>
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

/* ---------- taking an ad ---------- */
function TakeSheet({ wallet, ad, who, balance, fee, me, onClose, onOpened, onNeedBank }) {
  const buying = ad.side === "sell"; // the ad sells, so you buy
  const [ngnText, setNgnText] = useState("");
  const [phase, setPhase] = useState("form"); const [err, setErr] = useState("");
  const price = num(ad.price);
  const ngnVal = num(ngnText);
  const micro = Number.isFinite(ngnVal) && ngnVal > 0 ? BigInt(Math.floor((Math.round(ngnVal * 100) * 1e6) / Math.round(price * 100))) : 0n;
  const min = num(ad.minNgn), max = num(ad.maxNgn);
  const avail = ad.availableMicro ? BigInt(ad.availableMicro) : null;
  const bal = toMicro(balance) ?? 0n;
  const errText = !ngnText ? "" : !(ngnVal >= min) ? `The minimum on this ad is ${naira(min)}.` : ngnVal > max ? `The maximum on this ad is ${naira(max)}.`
    : buying && avail != null && micro > avail ? `Only ${kesp(avail)} ${WSK_TEXT} is left on this ad.`
    : !buying && micro + BigInt(fee) > bal ? `You have ${fmt(balance)} ${WSK_TEXT}.` : micro <= 0n ? "Enter an amount." : "";
  const go = async () => {
    if (!buying && !me?.profile?.bank) return onNeedBank();
    setPhase("working"); setErr("");
    try {
      const amountKesp = fromBase(micro, 6);
      const r = await openTrade(wallet, ad.adId, amountKesp);
      if (r.deposit) {
        setPhase("escrow");
        await depositToEscrow(wallet, { kind: "trade", id: r.tradeId, deposit: r.deposit, fee });
        addActivity({ type: "send", asset: WSK_TEXT, amount: amountKesp, toLabel: "P2P escrow", status: "confirmed", id: `p2p-${r.tradeId}` });
      }
      onOpened(r.tradeId);
    } catch (e) { setErr(e.message); setPhase("form"); }
  };
  const busy = phase !== "form";
  return (
    <Sheet title={buying ? <>Buy <Wsk /></> : <>Sell <Wsk /></>} onClose={onClose} busy={busy}
      foot={<button className="btn" disabled={busy || !!errText || micro <= 0n} onClick={go}>{phase === "escrow" ? "Moving to escrow…" : phase === "working" ? "Opening trade…" : buying ? "Buy now" : "Sell now"}</button>}>
      <div className="p2p-counter">
        <span className="p2p-avatar">{initial(who(ad.owner))}</span>
        <div><b>{who(ad.owner)}</b><small>{ad.ownerStats?.completed ?? 0} trades{ad.ownerStats?.completionRate != null ? ` · ${ad.ownerStats.completionRate}% completed` : ""}</small></div>
        <div className="r"><b>{naira(ad.price)}</b><small>per {WSK_TEXT}</small></div>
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
        <div><span>{buying ? "You get" : "You sell"}</span><b>{kesp(micro)} {WSK_TEXT}</b></div>
        <div><span>Limits</span><b>{naira(min)} – {naira(max)}</b></div>
        <div><span>Payment</span><b>Bank transfer · {ad.payWindowMinutes} min</b></div>
      </div>
      {ad.terms && <p className="p2p-terms">“{ad.terms}”</p>}
      <p className="p2p-safe">{I.shield}<span>{buying
        ? <>The seller's {WSK_TEXT} is already in escrow. You pay their bank, they release, and it lands in your wallet.</>
        : <>Your {WSK_TEXT} goes into escrow now. Release it only once the naira is in your bank account.</>}</span></p>
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
}

/* ---------- a live trade ---------- */
function TradeRoom({ wallet, tradeId, fee, cfg, onClose, onChanged }) {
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
  const fund = async () => {
    setBusy("fund"); setErr("");
    try { await depositToEscrow(wallet, { kind: "trade", id: tradeId, deposit: { ...t.deposit, to: cfg.escrowAddress }, fee }); await load(); onChanged?.(); }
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
    <button className="btn" disabled={!ack || !!busy} onClick={() => act("release")}>{busy ? "Releasing…" : `Release ${kesp(t.amountMicro)} ${WSK_TEXT}`}</button>
    <button className="btn ghost" onClick={() => { setConfirm(null); setAck(false); }}>Not yet</button></>;
  else if (confirm === "dispute") foot = <>
    <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What went wrong? Support will review the chat and your proof." aria-label="Dispute reason" style={{ fontFamily: "inherit" }} />
    <button className="btn" disabled={reason.trim().length < 5 || !!busy} onClick={() => act("dispute", reason)}>{busy ? "Sending…" : "Open a dispute"}</button>
    <button className="btn ghost" onClick={() => setConfirm(null)}>Back</button></>;
  else if (confirm === "cancel") foot = <>
    <p className="muted small">Cancel only if you have not paid. Cancelling often lowers your completion rate.</p>
    <button className="btn danger" disabled={!!busy} onClick={() => act("cancel")}>{busy ? "Cancelling…" : "Cancel the trade"}</button>
    <button className="btn ghost" onClick={() => setConfirm(null)}>Keep the trade</button></>;
  else if (buyer && t.status === "awaiting_payment") foot = <><button className="btn" onClick={() => setConfirm("paid")}>I've paid</button><button className="btn ghost" onClick={() => setConfirm("cancel")}>Cancel trade</button></>;
  else if (buyer && t.status === "awaiting_escrow") foot = <button className="btn ghost" onClick={() => setConfirm("cancel")}>Cancel trade</button>;
  else if (!buyer && t.status === "awaiting_escrow") foot = <><button className="btn" disabled={!!busy || !t.deposit} onClick={fund}>{busy === "fund" ? "Moving to escrow…" : `Put ${kesp(t.amountMicro)} ${WSK_TEXT} in escrow`}</button><button className="btn ghost" onClick={() => setConfirm("cancel")}>Cancel trade</button></>;
  else if (!buyer && (t.status === "paid" || t.status === "awaiting_payment")) foot = <><button className="btn" onClick={() => setConfirm("release")}>{t.status === "paid" ? "I've received it, release" : "Received early? Release"}</button>{t.status === "paid" && <button className="btn ghost" onClick={() => setConfirm("dispute")}>Payment didn't arrive</button>}</>;
  else if (buyer && t.status === "paid") foot = <button className="btn ghost" onClick={() => setConfirm("dispute")}>Seller isn't releasing</button>;
  else if (!open) foot = <button className="btn" onClick={onClose}>Done</button>;

  return (
    <Sheet title={buyer ? <>Buying <Wsk /></> : <>Selling <Wsk /></>} onClose={onClose} busy={busy === "fund"} foot={foot}>
      <div className={`p2p-status s-${t.status}`}>
        <b>{STATUS_TEXT[t.status]}</b>
        {left && <span>{I.clock}{left}</span>}
      </div>
      {at >= 0 && <ol className="p2p-steps">{steps.map((s, i) => <li key={s} className={i < at ? "done" : i === at ? "now" : ""}><i>{i < at ? I.check : i + 1}</i>{s}</li>)}</ol>}

      <div className="p2p-sum">
        <div><small>{buyer ? "You pay" : "You receive"}</small><b>{naira(t.ngn)}</b></div>
        <div><small>{buyer ? "You get" : "You sell"}</small><b>{kesp(t.amountMicro)} <Wsk /></b></div>
        <p>at {naira(t.price)} per {WSK_TEXT} · with {who(other)}</p>
      </div>

      {buyer && t.status === "awaiting_payment" && t.bank && (
        <div className="p2p-bank">
          <div className="p2p-bank-h">{I.bank}<span>Transfer exactly <b>{naira(t.ngn)}</b> to</span></div>
          <div className="p2p-bank-row"><span>Bank</span><b>{t.bank.bankName}</b></div>
          <div className="p2p-bank-row"><span>Account number</span><b className="mono">{t.bank.accountNumber}</b><Copy text={t.bank.accountNumber} label="account number" /></div>
          <div className="p2p-bank-row"><span>Account name</span><b>{t.bank.accountName}{t.bank.verified && <i className="p2p-ver" title="Name checked with the bank">{I.check}</i>}</b></div>
          <div className="p2p-bank-row"><span>Amount</span><b>{naira(t.ngn)}</b><Copy text={String(t.ngn)} label="amount" /></div>
          <p className="muted small">Pay from an account in your own name. Don't write {WSK_TEXT}, crypto or P2P in the transfer note.</p>
        </div>
      )}
      {!buyer && ["awaiting_payment", "paid"].includes(t.status) && (
        <p className="notice">{t.status === "paid"
          ? <>{who(t.buyer)} says they've paid <b>{naira(t.ngn)}</b>. Open your bank app and check it's there before you release. Never release on a screenshot.</>
          : <>{who(t.buyer)} is paying {naira(t.ngn)} into your {t.bank?.bankName} account ••{t.bank?.accountNumber?.slice(-4)}.</>}</p>
      )}
      {buyer && t.status === "paid" && <p className="notice">Waiting for {who(t.seller)} to confirm your payment and release. If they don't, open a dispute and support will step in.</p>}
      {t.status === "awaiting_escrow" && <p className="notice">{buyer ? `Waiting for ${who(t.seller)} to put the ${WSK_TEXT} in escrow. Don't pay yet.` : `Put the ${WSK_TEXT} in escrow so ${who(t.buyer)} can pay you.`}</p>}
      {t.status === "disputed" && <p className="notice">Support is reviewing this trade. Add proof of payment and anything useful to the chat. The {WSK_TEXT} stays in escrow until it's settled.</p>}
      {done && <p className="notice good">{buyer ? <>{kesp(t.amountMicro)} {WSK_TEXT} is on its way to your wallet. It usually lands within a minute.</> : <>Trade complete. The buyer has the {WSK_TEXT}.</>}</p>}
      {t.status === "cancelled" && <p className="notice">This trade was cancelled.{!buyer && t.adId ? ` Your ${WSK_TEXT} is back in your ad or on its way to your wallet.` : ""}</p>}
      {t.status === "refunded" && <p className="notice">Support refunded the {WSK_TEXT} to the seller.</p>}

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
function PostSheet({ wallet, cfg, me, balance, fee, onClose, onPosted, onNeedBank }) {
  const [side, setSide] = useState("sell");
  const [price, setPrice] = useState(""); const [amount, setAmount] = useState("");
  const [min, setMin] = useState(String(cfg.minNgn || 1000)); const [max, setMax] = useState("");
  const [win, setWin] = useState(30); const [terms, setTerms] = useState("");
  const [phase, setPhase] = useState("form"); const [err, setErr] = useState("");
  const micro = toMicro(amount) ?? 0n;
  const bal = toMicro(balance) ?? 0n;
  const p = num(price), lo = num(min), hi = num(max);
  const worth = side === "sell" && p > 0 ? Number(fromBase(micro, 6)) * p : 0;
  const problem = !(p > 0) ? "Set your price." : !(lo >= (cfg.minNgn || 0)) ? `The minimum per trade is at least ${naira(cfg.minNgn)}.`
    : !(hi >= lo) ? "Set a maximum at or above the minimum." : hi > cfg.maxNgn ? `The maximum per trade is ${naira(cfg.maxNgn)}.`
    : side === "sell" && micro <= 0n ? `How much ${WSK_TEXT} are you selling?` : side === "sell" && micro + BigInt(fee) > bal ? `You have ${fmt(balance)} ${WSK_TEXT}.`
    : side === "sell" && worth < lo ? "That amount is worth less than your minimum per trade." : "";
  const go = async () => {
    if (side === "sell" && !me?.profile?.bank) return onNeedBank();
    setPhase("working"); setErr("");
    try {
      const r = await createAd(wallet, { side, price: String(p), minNgn: String(lo), maxNgn: String(hi), amountKesp: side === "sell" ? fromBase(micro, 6) : undefined, payWindowMinutes: win, terms: terms.trim() || undefined });
      if (r.deposit) {
        setPhase("escrow");
        await depositToEscrow(wallet, { kind: "ad", id: r.adId, deposit: r.deposit, fee });
        addActivity({ type: "send", asset: WSK_TEXT, amount: fromBase(micro, 6), toLabel: "P2P escrow", status: "confirmed", id: `p2p-ad-${r.adId}` });
      }
      onPosted();
    } catch (e) { setErr(e.message); setPhase("form"); }
  };
  const busy = phase !== "form";
  return (
    <Sheet title="Post an ad" onClose={onClose} busy={busy} foot={<button className="btn" disabled={busy || !!problem} onClick={go}>{phase === "escrow" ? "Moving to escrow…" : phase === "working" ? "Posting…" : side === "sell" ? `Post and escrow ${micro > 0n ? kesp(micro) : ""} ${WSK_TEXT}` : "Post buy ad"}</button>}>
      <div className="seg" role="tablist">
        <button className={side === "sell" ? "on" : ""} onClick={() => setSide("sell")} role="tab" aria-selected={side === "sell"}>I want to sell</button>
        <button className={side === "buy" ? "on" : ""} onClick={() => setSide("buy")} role="tab" aria-selected={side === "buy"}>I want to buy</button>
      </div>
      <div className="field">
        <span className="flabel">Price per {WSK_TEXT}</span>
        <div className="p2p-amount"><span>₦</span><input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" aria-label="Price in naira" /></div>
      </div>
      {side === "sell" && (
        <div className="field">
          <span className="flabel">Amount to sell</span>
          <div className="p2p-amount"><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0" aria-label={`Amount of ${WSK_TEXT}`} /><span><Wsk /></span></div>
          <small className="muted small">Available {fmt(balance)} {WSK_TEXT}{worth > 0 ? ` · worth ${naira(worth)}` : ""}</small>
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
      {side === "sell" ? <p className="p2p-safe">{I.shield}<span>The {WSK_TEXT} moves into escrow now, so buyers can trade with you instantly. Close the ad any time to get back what hasn't sold.</span></p>
        : <p className="p2p-safe">{I.shield}<span>Sellers put their {WSK_TEXT} in escrow before you pay. You only pay once it's locked.</span></p>}
      {problem && price && <p className="err" role="alert">{problem}</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
}

/* ---------- the market ---------- */
export default function P2P({ wallet, balance, fee, onDone }) {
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
      signIn(wallet).then(() => { loadMe(); resumeDeposits(wallet).then(loadMe); }).catch((e) => setErr(e.message));
    });
  }, [wallet]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cfg?.enabled) { setAds(null); loadAds(); } }, [cfg, loadAds]);
  useEffect(() => { if (!cfg?.enabled) return; const t = setInterval(() => { loadAds(); loadMe(); }, 12000); return () => clearInterval(t); }, [cfg, loadAds, loadMe]);
  const refresh = () => { loadAds(); loadMe(); onDone?.(); };
  const needBank = (then) => setSheet({ kind: "bank", then });

  if (!cfg) return <><h2 className="title">P2P</h2><p className="muted">Loading the market…</p></>;
  if (!cfg.enabled) return (
    <>
      <h2 className="title">P2P</h2>
      <div className="empty"><i>{I.shield}</i><b>P2P is opening soon</b><p>Buy and sell {WSK_TEXT} for naira with other people, protected by escrow.</p></div>
    </>
  );

  const openTrades = (me?.trades || []).filter((t) => OPEN.includes(t.status));
  const pastTrades = (me?.trades || []).filter((t) => !OPEN.includes(t.status));
  const list = (ads || []).filter((a) => !a.mine);

  return (
    <>
      <div className="p2p-head">
        <h2 className="title">P2P</h2>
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
            <button className={side === "buy" ? "on buy" : ""} onClick={() => setSide("buy")} role="tab" aria-selected={side === "buy"}>Buy <Wsk /></button>
            <button className={side === "sell" ? "on sell" : ""} onClick={() => setSide("sell")} role="tab" aria-selected={side === "sell"}>Sell <Wsk /></button>
          </div>
          {ads === null ? <p className="muted" style={{ textAlign: "center" }}>Loading offers…</p>
            : list.length === 0 ? (
              <div className="empty"><i>{I.shield}</i><b>No offers yet</b><p>{side === "buy" ? "Nobody is selling right now." : "Nobody is buying right now."} Post an ad and be the first.</p><button className="btn ghost" style={{ width: "auto" }} onClick={() => setSheet({ kind: "post" })}>Post an ad</button></div>
            ) : list.map((a) => (
              <article className="p2p-ad" key={a.adId}>
                <div className="p2p-ad-top">
                  <span className="p2p-avatar">{initial(who(a.owner))}</span>
                  <div><b>{who(a.owner)}</b><small>{a.ownerStats?.completed ?? 0} trades{a.ownerStats?.completionRate != null ? ` · ${a.ownerStats.completionRate}%` : ""}</small></div>
                  <span className="p2p-time">{I.clock}{a.payWindowMinutes}m</span>
                </div>
                <div className="p2p-ad-mid">
                  <div className="p2p-price"><b>{naira(a.price)}</b><small>/ {WSK_TEXT}</small></div>
                  <button className={side === "buy" ? "p2p-cta buy" : "p2p-cta sell"} onClick={() => setSheet({ kind: "take", ad: a })}>{side === "buy" ? "Buy" : "Sell"}</button>
                </div>
                <dl className="p2p-ad-meta">
                  <div><dt>Limit</dt><dd>{naira(a.minNgn)} – {naira(a.maxNgn)}</dd></div>
                  {a.availableMicro && <div><dt>Available</dt><dd>{kesp(a.availableMicro)} {WSK_TEXT}</dd></div>}
                  <div><dt>Pay by</dt><dd>Bank transfer</dd></div>
                </dl>
              </article>
            ))}
          <p className="p2p-safe">{I.shield}<span>Every trade is escrowed. The seller's {WSK_TEXT} is locked before you pay and only released when they confirm your payment. Disputes go to WorldStreet support.</span></p>
        </section>
      ) : (
        <section className="p2p-mine">
          <button className="row p2p-bankrow" onClick={() => setSheet({ kind: "bank" })}>
            <span className="ico">{I.bank}</span>
            <div><b>{me?.profile?.bank ? `${me.profile.bank.bankName} ••${me.profile.bank.accountNumber.slice(-4)}` : "Add your bank account"}</b><small>{me?.profile?.bank ? me.profile.bank.accountName : "Needed to sell. Buyers pay you here."}</small></div>
          </button>

          <div className="sect"><h3>Trades</h3><span>{me?.trades?.length ?? 0}</span></div>
          {me?.trades?.length ? (
            <div className="list">
              {[...openTrades, ...pastTrades].map((t) => (
                <button className="row" key={t.tradeId} onClick={() => setSheet({ kind: "trade", tradeId: t.tradeId })}>
                  <span className={`ico p2p-role ${t.role}`}>{t.role === "buyer" ? "B" : "S"}</span>
                  <div><b>{t.role === "buyer" ? "Buy" : "Sell"} {kesp(t.amountMicro)} {WSK_TEXT}</b><small className={OPEN.includes(t.status) ? "pend" : ""}>{STATUS_TEXT[t.status]} · with {who(t.role === "buyer" ? t.seller : t.buyer)}</small></div>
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
                  <div><b>{a.side === "sell" ? "Selling" : "Buying"} at {naira(a.price)}</b><small>{a.status === "funding" ? "Waiting for escrow deposit" : a.status === "paused" ? "Paused" : a.side === "sell" ? `${kesp(a.availableMicro)} ${WSK_TEXT} left · ${naira(a.minNgn)}–${naira(a.maxNgn)}` : `${naira(a.minNgn)}–${naira(a.maxNgn)}`}</small></div>
                  <div className="p2p-adbtns">
                    {a.status === "active" && <button onClick={() => adAction(wallet, a.adId, "pause").then(refresh).catch((e) => setErr(e.message))}>Pause</button>}
                    {a.status === "paused" && <button onClick={() => adAction(wallet, a.adId, "resume").then(refresh).catch((e) => setErr(e.message))}>Resume</button>}
                    <button className="warn" onClick={() => { if (confirm(a.side === "sell" ? `Close this ad? Unsold ${WSK_TEXT} goes back to your wallet.` : "Close this ad?")) adAction(wallet, a.adId, "close").then(refresh).catch((e) => setErr(e.message)); }}>Close</button>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="hint">Post an ad to buy or sell at your own price.</p>}
        </section>
      )}
      {err && <p className="err" role="alert" onClick={() => setErr("")}>{err}</p>}

      {sheet?.kind === "take" && <TakeSheet wallet={wallet} ad={sheet.ad} who={who} balance={balance} fee={fee} me={me} onClose={() => setSheet(null)} onNeedBank={() => needBank(sheet)} onOpened={(tradeId) => { refresh(); setSheet({ kind: "trade", tradeId }); }} />}
      {sheet?.kind === "trade" && <TradeRoom wallet={wallet} tradeId={sheet.tradeId} fee={fee} cfg={cfg} onClose={() => { setSheet(null); refresh(); }} onChanged={refresh} />}
      {sheet?.kind === "post" && <PostSheet wallet={wallet} cfg={cfg} me={me} balance={balance} fee={fee} onClose={() => setSheet(null)} onNeedBank={() => needBank(sheet)} onPosted={() => { setSheet(null); setTab("mine"); refresh(); }} />}
      {sheet?.kind === "bank" && <BankSheet wallet={wallet} current={me?.profile?.bank} lookup={cfg.bankLookup} onClose={() => setSheet(sheet.then || null)} onSaved={(bank) => { setMe((m) => ({ ...m, profile: { ...(m?.profile || {}), bank } })); setSheet(sheet.then || null); }} />}
    </>
  );
}
