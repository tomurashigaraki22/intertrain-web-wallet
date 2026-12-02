"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { fromBase, fmt } from "@/lib/chain";
import { addActivity, updateActivity } from "@/lib/activity";
import {
  CATEGORIES, FINAL, categoryOf, cleanPhone, clearPending, createBill, forgetRecipient, getBill, getCatalog, getPending, getSaved,
  guessNetwork, markPaid, maskCustomer, ngn, orderLooksRight, saveRecipient, setPending, toMicro, validateCustomer,
} from "@/lib/bills";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const BillIcon = {
  airtime: <svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></svg>,
  data: <svg viewBox="0 0 24 24"><path d="M3.5 9.5a12 12 0 0 1 17 0M6.5 12.5a7.5 7.5 0 0 1 11 0M9.5 15.5a3.3 3.3 0 0 1 5 0" /><circle cx="12" cy="18.5" r="1" /></svg>,
  electricity: <svg viewBox="0 0 24 24"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" /></svg>,
  cable: <svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" /><path d="m9 3 3 3 3-3M8 21h8" /></svg>,
  bills: <svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6M9 16h3" /></svg>,
};
const I = {
  close: <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>,
  back: <svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6" /></svg>,
  check: <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  chev: <svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></svg>,
};

let catalogCache = null; // { at, value }
async function loadCatalog() {
  if (catalogCache && Date.now() - catalogCache.at < 10 * 60_000) return catalogCache.value;
  const value = await getCatalog();
  catalogCache = { at: Date.now(), value };
  return value;
}

const summary = (o) => `${categoryOf(o.category)?.label ?? "Bill"} · ${o.billerName}`;

/* ---------- the Bills screen ---------- */
export default function Bills({ wallet, balance, fee, cfg, receiptOpen, onDone, onBuy, onOpenReceipt }) {
  const [sheet, setSheet] = useState(null); // { category, preset? }
  const [saved, setSaved] = useState([]);
  const [pending, setPendingList] = useState([]);
  // Re-read after any sheet or reopened receipt closes: a payment may have finished or a recipient been saved.
  useEffect(() => { setSaved(getSaved()); setPendingList(getPending()); }, [sheet, receiptOpen]);
  const off = !cfg?.enabled;

  return (
    <div className="narrow bills">
      <section className="bills-hero">
        <span className="lbl gold">Pay bills</span>
        <b>Airtime, data, power and TV from your naira</b>
        <small>{off ? "Bill payments are not available right now. Your balance is safe; try again shortly."
          : <>You pay in <Wsk /> at ₦{Number(cfg.rateNgnPerKesp).toLocaleString("en-NG")} each, held for {cfg.ttlMinutes} minutes while you pay.</>}</small>
      </section>

      {pending.length > 0 && (
        <div className="list">
          {pending.map((p) => (
            <button className="row" key={p.orderId} onClick={() => onOpenReceipt(p.orderId)}>
              <span className="ico">{BillIcon[p.category] ?? BillIcon.bills}</span>
              <div><b>{p.label}</b><small>{ngn(p.amountNgn)} · {maskCustomer(p.customer)} · in progress</small></div>{I.chev}
            </button>
          ))}
        </div>
      )}

      <div className="bill-grid">
        {CATEGORIES.map((c) => (
          <button key={c.id} className="bill-tile" disabled={off} onClick={() => setSheet({ category: c.id })}>
            <i>{BillIcon[c.id]}</i><b>{c.label}</b><small>{c.hint}</small>
          </button>
        ))}
      </div>

      <section className="panel">
        <div className="panel-head"><h2>Saved</h2></div>
        {saved.length ? (
          <div className="list flat">
            {saved.map((s) => (
              <div className="row saved-row" key={s.id}>
                <span className="ico">{BillIcon[s.category]}</span>
                <button className="saved-go" disabled={off} onClick={() => setSheet({ category: s.category, preset: s })}>
                  <b>{s.name || s.customerName || maskCustomer(s.customer)}</b><small>{categoryOf(s.category)?.label} · {s.billerShort} · {s.customer}</small>
                </button>
                <button className="link-btn" onClick={() => setSaved(forgetRecipient(s.id))} aria-label={`Forget ${s.customer}`}>Remove</button>
              </div>
            ))}
          </div>
        ) : <p className="hint pad">Numbers, meters and smartcards you save appear here for one-tap repeats.</p>}
      </section>

      {sheet && <BillSheet wallet={wallet} balance={balance} fee={fee} cfg={cfg} category={sheet.category} preset={sheet.preset} onBuy={onBuy}
        onClose={() => setSheet(null)} onDone={onDone} />}
    </div>
  );
}

/* ---------- one payment, from form to receipt ---------- */
export function BillSheet({ wallet, balance, fee, cfg, category: startCategory, preset, resumeOrderId, onClose, onDone, onBuy }) {
  const [view, setView] = useState(resumeOrderId ? "loading" : "form"); // loading|form|review|progress|done|failed|checking
  const [category] = useState(startCategory);
  const cat = categoryOf(category) || CATEGORIES[0];
  const [catalog, setCatalog] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [billerShort, setBillerShort] = useState(preset?.billerShort || "");
  const [pickedNet, setPickedNet] = useState(Boolean(preset)); // the person chose the network themselves
  const [itemCode, setItemCode] = useState(preset?.itemCode || "");
  const [customer, setCustomer] = useState(preset?.customer || "");
  const [amount, setAmount] = useState("");
  const [check, setCheck] = useState({ state: "idle" }); // idle|checking|ok|bad
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  const [savedIt, setSavedIt] = useState(false);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  const phoneish = category === "airtime" || category === "data";
  useEffect(() => { if (view === "form") loadCatalog().then(setCatalog).catch((e) => setLoadErr(e.message)); }, [view]);
  const billers = catalog?.[category] ?? [];
  const biller = billers.find((b) => b.short === billerShort) || null;
  const item = biller?.items.find((i) => i.code === itemCode) || null;

  // Pick sensible defaults as the catalog arrives: the first DisCo/provider, and prepaid / the only airtime item.
  useEffect(() => {
    if (!billers.length) return;
    if (!biller && !phoneish) setBillerShort(billers[0].short);
  }, [billers.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!biller) return;
    if (!biller.items.some((i) => i.code === itemCode) && (category === "airtime" || category === "electricity")) setItemCode(biller.items[0]?.code || "");
    if (!biller.items.some((i) => i.code === itemCode) && (category === "data" || category === "cable")) setItemCode("");
  }, [biller?.code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Suggest the network from the number until the person picks one themselves.
  useEffect(() => {
    if (!phoneish || pickedNet) return;
    const net = guessNetwork(customer);
    if (net && billers.some((b) => b.short === net)) setBillerShort(net);
  }, [customer, billers.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const cleanCustomer = phoneish ? cleanPhone(customer) : customer.replace(/\D/g, "");
  const customerOk = phoneish ? /^0[789][01]\d{8}$/.test(cleanCustomer) : category === "electricity" ? /^\d{6,13}$/.test(cleanCustomer) : /^\d{8,12}$/.test(cleanCustomer);
  const needsCheck = category === "electricity" || category === "cable";

  // Meters and smartcards: look up the name as soon as the number is complete, so the person sees whose it is.
  useEffect(() => {
    setCheck({ state: "idle" });
    if (!needsCheck || !customerOk || !biller || !itemCode) return;
    let on = true;
    const t = setTimeout(() => {
      setCheck({ state: "checking" });
      validateCustomer({ category, billerCode: biller.code, itemCode, customer: cleanCustomer })
        .then((r) => on && setCheck({ state: "ok", name: r.name, address: r.address, min: r.minimum, max: r.maximum }))
        .catch((e) => on && setCheck({ state: "bad", message: e.message }));
    }, 500);
    return () => { on = false; clearTimeout(t); };
  }, [cleanCustomer, biller?.code, itemCode]); // eslint-disable-line react-hooks/exhaustive-deps

  const fixed = item?.amountNgn ? Number(item.amountNgn) : null;
  const amt = fixed ?? (/^\d+(\.\d{1,2})?$/.test(amount) ? Number(amount) : 0);
  const minNgn = Math.max(cfg?.minNgn ?? 50, check.min ?? 0);
  const maxNgn = Math.min(cfg?.maxNgn?.[category] ?? Infinity, check.max ?? Infinity);
  const amountProblem = !fixed && amount && amt > 0 ? (amt < minNgn ? `The minimum is ${ngn(minNgn)}.` : amt > maxNgn ? `The maximum is ${ngn(maxNgn)}.` : "") : "";
  const feeNgn = Number(item?.feeNgn || 0);
  const estKesp = cfg?.rateNgnPerKesp && amt ? (amt + feeNgn) / Number(cfg.rateNgnPerKesp) : 0;
  const ready = biller && item && customerOk && amt > 0 && !amountProblem && (!needsCheck || check.state === "ok");

  const review = async () => {
    setBusy(true); setErr("");
    try {
      const o = await createBill({ category, billerCode: biller.code, itemCode, customer: cleanCustomer, amountNgn: fixed ? undefined : String(amt), wskAddress: wallet.address });
      if (!orderLooksRight(o)) throw new Error("This payment couldn't be set up safely. Nothing was taken. Try again.");
      setOrder({ ...o, billerShort: biller.short }); setNow(Date.now()); setView("review");
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  // Countdown on the review screen.
  useEffect(() => { if (view !== "review") return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [view]);
  const leftMs = order ? new Date(order.expiresAt).getTime() - now : 0;
  const expired = view === "review" && leftMs <= 15_000; // don't start a send that can't land in time
  const needMicro = order ? BigInt(order.amountMicro) + BigInt(fee) : 0n;
  const haveMicro = toMicro(balance ?? "0") ?? 0n;
  const short = order && haveMicro < needMicro ? needMicro - haveMicro : 0n;

  /* Follow an order to an end. Also used when a receipt is reopened. */
  const follow = async (o) => {
    setOrder(o);
    for (let i = 0; i < 300 && live.current; i++) { // about 20 minutes
      const s = await getBill(o.orderId).catch(() => null);
      if (s) {
        setOrder((prev) => ({ ...prev, ...s }));
        if (FINAL.includes(s.state) || s.state === "refunding") {
          finish(s);
          if (s.state !== "refunding") return;
        }
      }
      await wait(i < 15 ? 3000 : 5000);
    }
  };
  const finish = (s) => {
    const status = s.state === "delivered" ? "confirmed" : s.state === "refunded" ? "refunded" : s.state === "review" ? "review" : s.state === "expired" ? "expired" : "pending";
    updateActivity(`bill-${s.orderId}`, { status, token: s.token || undefined });
    if (FINAL.includes(s.state)) clearPending(s.orderId);
    setView(s.state === "delivered" ? "done" : s.state === "review" ? "checking" : s.state === "awaiting_transfer" || s.state === "processing" ? "progress" : "failed");
    if (s.state === "delivered" || s.state === "refunded") onDone?.();
  };

  const pay = async () => {
    if (!order || expired || short > 0n) return;
    setBusy(true); setErr("");
    let hash;
    try {
      ({ hash } = await wallet.transfer(order.payTo, order.amountKesp, { memo: order.memo, wait: false }));
    } catch (e) {
      setBusy(false);
      setErr(/insufficient/i.test(e.message) ? "You don't have enough to cover this and the network fee." : "The payment wasn't sent. Nothing was taken. Try again.");
      return;
    }
    const label = summary(order);
    setPending({ orderId: order.orderId, txHash: hash, category, label, amountNgn: order.amountNgn, customer: order.customer, at: Date.now() });
    addActivity({ id: `bill-${order.orderId}`, type: "bill", category, billId: order.orderId, amount: order.amountKesp, ngn: order.amountNgn, toLabel: `${label} · ${maskCustomer(order.customer)}`, hash, status: "pending" });
    setBusy(false); setView("progress");
    for (let i = 0; i < 5; i++) { if (await markPaid(order.orderId, hash).then(() => true).catch(() => false)) break; await wait(2000); }
    follow({ ...order, txHash: hash, state: "awaiting_transfer" });
  };

  // Reopening a receipt or a payment that was in flight.
  useEffect(() => {
    if (!resumeOrderId) return;
    const p = getPending().find((x) => x.orderId === resumeOrderId);
    (async () => {
      if (p?.txHash) await markPaid(resumeOrderId, p.txHash).catch(() => null);
      const s = await getBill(resumeOrderId).catch(() => null);
      if (!s) { setLoadErr("This bill couldn't be loaded. Check your connection."); setView("failed"); return; }
      setOrder(s);
      if (FINAL.includes(s.state)) finish(s);
      else { setView("progress"); follow(s); }
    })();
  }, [resumeOrderId]); // eslint-disable-line react-hooks/exhaustive-deps

  const doSave = () => {
    saveRecipient({ category: order.category, billerShort: order.billerShort || order.billerName, itemCode: order.category === "electricity" ? order.itemCode : undefined, customer: order.customer, customerName: order.customerName });
    setSavedIt(true);
  };
  const isSaved = order && getSaved().some((s) => s.category === order.category && s.customer === order.customer);
  const copyToken = () => { try { navigator.clipboard.writeText(order.token.replace(/\s/g, "")); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !busy) onClose(); };
    addEventListener("keydown", onKey); return () => removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const step = !order ? 0 : order.state === "processing" ? 2 : order.txHash ? 1 : 0;
  const steps = ["Sending your " + WSK_TEXT, "Confirming on Intertrain", `Paying ${order?.billerName ?? "the biller"}`];
  const mm = Math.max(0, Math.floor(leftMs / 60000)), ss = Math.max(0, Math.floor((leftMs % 60000) / 1000));

  const head = (title, back) => (
    <header className="sheet-head">
      {back ? <button className="sheet-btn" onClick={back} aria-label="Back">{I.back}</button> : <span className="sheet-btn ghost" aria-hidden="true" />}
      <h2 id="bill-title">{title}</h2>
      {view === "progress" ? <span className="sheet-btn ghost" aria-hidden="true" /> : <button className="sheet-btn" onClick={onClose} aria-label="Close">{I.close}</button>}
    </header>
  );

  return (
    <div className="sheet-scrim" onClick={() => !busy && view !== "progress" && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="bill-title" onClick={(e) => e.stopPropagation()}>
        <div className="grab" aria-hidden="true" />

        {view === "loading" ? (
          <>{head("Bill")}<div className="sheet-body center"><i className="spin" /><p className="muted">Loading…</p></div></>
        ) : view === "review" && order ? (
          <>
            {head("Review", () => setView("form"))}
            <div className="sheet-body">
              <div className="bill-sum">
                <span className="bill-ico">{BillIcon[order.category]}</span>
                <div><b>{ngn(order.amountNgn)}</b><small>{summary(order)}{order.itemName && order.category !== "airtime" ? ` · ${order.itemName}` : ""}</small></div>
              </div>
              <div className="list">
                <div className="row static"><div><b>For</b><small>{order.customerName ? `${order.customerName} · ` : ""}{order.customer}</small>{order.customerAddress && <small>{order.customerAddress}</small>}</div></div>
                {Number(order.feeNgn) > 0 && <div className="row static"><div><b>Service fee</b><small>{ngn(order.feeNgn, 2)}</small></div></div>}
                <div className="row static"><div><b>You pay</b><small>{order.amountKesp} {WSK_TEXT} at {ngn(order.rateNgnPerKesp, 2)} each</small></div></div>
                <div className="row static"><div><b>Network fee</b><small>{fromBase(BigInt(fee), 6)} {WSK_TEXT}</small></div></div>
              </div>
              <p className={expired ? "err" : "muted small"} aria-live="polite">{expired ? "This price has expired. Get a new one to continue." : `Price held for ${mm}:${String(ss).padStart(2, "0")}.`}</p>
              {short > 0n && !expired && (
                // Buying costs a little more per K-ESP than bills pay out (the spread runs both ways), so ask for 10% extra.
                <div className="notice">You need {fromBase(short, 6)} more {WSK_TEXT}. <button className="link-btn" onClick={() => onBuy?.(Math.ceil((Number(fromBase(short, 6)) * Number(order.rateNgnPerKesp) * 1.1) / 100) * 100)}>Buy with naira</button></div>
              )}
              {category === "airtime" || category === "data" ? <p className="muted small">Check the number and network. Airtime and data can't be taken back once sent.</p>
                : <p className="muted small">Check the name. Payments to a meter or smartcard can't be reversed.</p>}
              {err && <p className="err" role="alert">{err}</p>}
            </div>
            <footer className="sheet-foot">
              {expired ? <button className="btn" disabled={busy} onClick={review}>{busy ? "Getting a new price…" : "Get a new price"}</button>
                : <button className="btn" disabled={busy || short > 0n} onClick={pay}>{busy ? "Sending…" : `Pay ${ngn(Number(order.amountNgn) + Number(order.feeNgn))}`}</button>}
            </footer>
          </>
        ) : view === "progress" && order ? (
          <>
            {head("Paying")}
            <div className="sheet-body">
              <div className="bill-sum"><span className="bill-ico">{BillIcon[order.category]}</span><div><b>{ngn(order.amountNgn)}</b><small>{summary(order)} · {maskCustomer(order.customer)}</small></div></div>
              <ol className="stepper" aria-live="polite">
                {steps.map((s, i) => (
                  <li key={s} className={i < step ? "done" : i === step ? "now" : ""}><span className="dot">{i < step ? I.check : i === step ? <i className="spin" /> : null}</span><span>{s}</span></li>
                ))}
              </ol>
              <p className="muted small">Usually under a minute. You can close this; it keeps going, and the result shows in Pay bills and Activity.</p>
            </div>
            <footer className="sheet-foot"><button className="btn ghost" onClick={onClose}>Close for now</button></footer>
          </>
        ) : view === "done" && order ? (
          <>
            {head("Paid")}
            <div className="sheet-body center">
              <div className="ok">✓</div>
              <p className="big-line">{ngn(order.amountNgn)}<small>{summary(order)} for {order.customerName || order.customer}</small></p>
              {order.token && (
                <div className="token-box">
                  <span className="lbl">Your token</span>
                  <b className="mono">{order.token}</b>
                  {order.units && <small>{order.units}</small>}
                  <button className="btn ghost sm" onClick={copyToken}>{copied ? "Copied" : "Copy token"}</button>
                </div>
              )}
              {order.category === "electricity" && !order.token && <p className="muted small">Your token is on its way from the DisCo. Open this bill from Activity in a few minutes to see it.</p>}
              <p className="muted small mono">Ref {order.orderId.slice(0, 8)}</p>
            </div>
            <footer className="sheet-foot">
              {!isSaved && !savedIt && <button className="btn ghost" onClick={doSave}>Save {order.category === "electricity" ? "this meter" : order.category === "cable" ? "this smartcard" : "this number"}</button>}
              <button className="btn" onClick={onClose}>Done</button>
            </footer>
          </>
        ) : view === "checking" && order ? (
          <>
            {head("Checking")}
            <div className="sheet-body center">
              <p className="big-line">{ngn(order.amountNgn)}<small>{summary(order)} · {maskCustomer(order.customer)}</small></p>
              <p className="muted">We received your {WSK_TEXT} and are checking this payment by hand. Nothing is lost: it is either paid or returned to your wallet. Keep this reference if you contact support.</p>
              <p className="mono small">{order.orderId}</p>
            </div>
            <footer className="sheet-foot"><button className="btn" onClick={onClose}>Close</button></footer>
          </>
        ) : view === "failed" ? (
          <>
            {head(order?.state === "refunded" ? "Returned" : "Not paid")}
            <div className="sheet-body center">
              {loadErr ? <p className="err">{loadErr}</p>
                : order?.state === "refunded" ? <p className="muted">This bill couldn't be paid, so your {order.amountKesp} {WSK_TEXT} was sent back to your wallet.</p>
                : order?.state === "refunding" ? <p className="muted">This bill couldn't be paid. Your {order.amountKesp} {WSK_TEXT} is on its way back to your wallet.</p>
                : <p className="muted">This price expired before your {WSK_TEXT} arrived. {order?.txHash ? "If it left your wallet, it will be sent back." : "Nothing was taken."}</p>}
              {order && <p className="mono small">{order.orderId}</p>}
            </div>
            <footer className="sheet-foot"><button className="btn" onClick={onClose}>Close</button></footer>
          </>
        ) : (
          <>
            {head(cat.label)}
            <div className="sheet-body">
              {loadErr && !catalog && <p className="err" role="alert">{loadErr}</p>}
              {!catalog && !loadErr && <p className="muted">Loading providers…</p>}

              {catalog && (phoneish ? (
                <>
                  <div className="field">
                    <span className="flabel">{cat.customer}</span>
                    <div className={customer && !customerOk && cleanCustomer.length >= 11 ? "addrfield bad" : customerOk ? "addrfield good" : "addrfield"}>
                      <input inputMode="tel" autoComplete="tel" value={customer} onChange={(e) => setCustomer(cleanPhone(e.target.value))} placeholder="0803 123 4567" aria-label="Phone number" />
                      {customerOk && <i className="tick" aria-hidden="true">{I.check}</i>}
                    </div>
                  </div>
                  <div className="field">
                    <span className="flabel">Network</span>
                    <div className="seg">
                      {billers.map((b) => <button key={b.short} type="button" className={b.short === billerShort ? "on" : ""} onClick={() => { setBillerShort(b.short); setPickedNet(true); }}>{b.short}</button>)}
                    </div>
                    {billerShort && !pickedNet && guessNetwork(customer) === billerShort && <p className="muted small">Picked from the number. Change it if this line moved networks.</p>}
                  </div>
                </>
              ) : (
                <>
                  <div className="field">
                    <span className="flabel">{category === "electricity" ? "Electricity company" : "Provider"}</span>
                    {category === "electricity" ? (
                      <select value={billerShort} onChange={(e) => setBillerShort(e.target.value)} aria-label="Electricity company">
                        {billers.map((b) => <option key={b.short} value={b.short}>{b.short}</option>)}
                      </select>
                    ) : (
                      <div className="seg">{billers.map((b) => <button key={b.short} type="button" className={b.short === billerShort ? "on" : ""} onClick={() => setBillerShort(b.short)}>{b.short}</button>)}</div>
                    )}
                  </div>
                  {category === "electricity" && biller && biller.items.length > 1 && (
                    <div className="field">
                      <span className="flabel">Meter type</span>
                      <div className="seg">{biller.items.map((i) => <button key={i.code} type="button" className={i.code === itemCode ? "on" : ""} onClick={() => setItemCode(i.code)}>{i.name}</button>)}</div>
                    </div>
                  )}
                  <div className="field">
                    <span className="flabel">{cat.customer}</span>
                    <div className={check.state === "bad" ? "addrfield bad" : check.state === "ok" ? "addrfield good" : "addrfield"}>
                      <input inputMode="numeric" value={customer} onChange={(e) => setCustomer(e.target.value.replace(/\D/g, "").slice(0, 13))} placeholder={category === "electricity" ? "Meter number" : "Smartcard / IUC number"} aria-label={cat.customer} />
                      {check.state === "ok" && <i className="tick" aria-hidden="true">{I.check}</i>}
                    </div>
                    {category === "cable" && !itemCode && check.state !== "ok" && <p className="muted small">Choose a plan below; the name is checked once both are in.</p>}
                    {check.state === "checking" && <p className="muted small">Checking with {biller?.short}…</p>}
                    {check.state === "ok" && <p className="small cust-name"><b>{check.name}</b>{check.address && <small>{check.address}</small>}</p>}
                    {check.state === "bad" && <p className="err" role="alert">{check.message}</p>}
                  </div>
                </>
              ))}

              {catalog && (category === "data" || category === "cable") && biller && (
                <div className="field">
                  <span className="flabel">Plan</span>
                  <div className="plans" role="radiogroup" aria-label="Plan">
                    {biller.items.map((i) => (
                      <button key={i.code} type="button" role="radio" aria-checked={i.code === itemCode} className={i.code === itemCode ? "plan on" : "plan"} onClick={() => setItemCode(i.code)}>
                        <span><b>{i.name}</b>{i.validity && <small>{i.validity}</small>}</span><em>{ngn(i.amountNgn)}</em>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {catalog && (category === "data" || category === "cable") && !biller && <p className="muted small">{phoneish ? "Enter the number or pick the network to see its plans." : "Choose a provider."}</p>}

              {catalog && (category === "airtime" || category === "electricity") && (
                <div className="field">
                  <span className="flabel">Amount</span>
                  <div className="addrfield ngnfield"><span className="ngn-cur">₦</span><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0" aria-label="Amount in naira" /></div>
                  <div className="chips">{(category === "airtime" ? [100, 200, 500, 1000, 2000, 5000] : [1000, 2000, 5000, 10000, 20000]).map((p) => <button key={p} type="button" onClick={() => setAmount(String(p))}>{p.toLocaleString("en-NG")}</button>)}</div>
                  {amountProblem && <p className="err" role="alert">{amountProblem}</p>}
                </div>
              )}

              {ready && (
                <div className="est">
                  <span className="estl">You pay about</span>
                  <span className="estr"><b>{estKesp.toLocaleString(undefined, { maximumFractionDigits: 4 })} <Wsk /></b></span>
                </div>
              )}
              {feeNgn > 0 && ready && <p className="muted small">Includes the {biller.short} service fee of {ngn(feeNgn, 2)}.</p>}
              {err && <p className="err" role="alert">{err}</p>}
              <p className="muted small">Available {fmt(balance ?? "0")} <Wsk /> ≈ {ngn(Number(balance || 0) * Number(cfg?.rateNgnPerKesp || 0))}</p>
            </div>
            <footer className="sheet-foot"><button className="btn" disabled={!ready || busy} onClick={review}>{busy ? "Getting a price…" : "Continue"}</button></footer>
          </>
        )}
      </div>
    </div>
  );
}
