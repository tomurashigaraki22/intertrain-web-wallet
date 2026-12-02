"use client";

import { useEffect, useRef, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { addActivity } from "@/lib/activity";
import { getQuote, createOrder, getOrder, instructionRows, ngn } from "@/lib/kesp";

const MIN = 1500;
const PRESETS = [5000, 10000, 25000, 50000];
/** "6462494" micro-units -> "6.462494". */
const micro = (v) => { const n = BigInt(v || 0); const f = (n % 1000000n).toString().padStart(6, "0").replace(/0+$/, ""); return (n / 1000000n).toString() + (f ? "." + f : ""); };

/* Buy K-ESP with naira: bank transfer in, settled as USDC, then K-ESP minted 1:1 against that USDC to this wallet. */
export default function BuyNaira({ address, initialNgn, onClose, onCredited, onUsdc }) {
  // Opened from a bill that is short: start at what is missing (never under the minimum).
  const [amount, setAmount] = useState(initialNgn ? String(Math.max(MIN, Math.ceil(initialNgn))) : "");
  const [quote, setQuote] = useState(null);
  const [phase, setPhase] = useState("form"); // form | paying | done | expired | error
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [order, setOrder] = useState(null);
  const [state, setState] = useState("");
  const [settlement, setSettlement] = useState("");
  const seq = useRef(0);

  const valid = /^\d+(\.\d{1,2})?$/.test(amount) && Number(amount) >= MIN;
  const [copied, setCopied] = useState("");
  const [got, setGot] = useState("");

  // Reopening the sheet picks up an order that is still open, instead of starting a second one.
  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem("kesp-order") || "null"); } catch {}
    if (!saved?.id) return;
    getOrder(saved.id).then((o) => {
      const open = o.state === "awaiting_payment" && o.paymentInstructions && new Date(o.expiresAt) > new Date();
      if (!open && !["paid", "delivering"].includes(o.state)) { try { localStorage.removeItem("kesp-order"); } catch {} return; }
      setOrder({ orderId: o.orderId, quote: { amountNgn: o.amountNgn, amountKesp: micro(o.promisedMicro) }, paymentInstructions: o.paymentInstructions || {}, expiresAt: o.expiresAt });
      setState(o.state); setSettlement(o.settlement || ""); setPhase("paying");
    }).catch(() => {});
  }, []);

  const copy = (k, v) => { try { navigator.clipboard.writeText(v); setCopied(k); setTimeout(() => setCopied(""), 1500); } catch {} };

  useEffect(() => {
    setQuote(null);
    if (!valid) return;
    const mine = ++seq.current;
    const t = setTimeout(() => getQuote(amount).then((q) => mine === seq.current && (setQuote(q), setErr(""))).catch((e) => mine === seq.current && setErr(e.message)), 450);
    return () => clearTimeout(t);
  }, [amount, valid]);

  const start = async () => {
    setBusy(true); setErr("");
    try {
      const created = await createOrder(amount, address);
      setOrder(created); setPhase("paying");
      try { localStorage.setItem("kesp-order", JSON.stringify({ id: created.orderId, amount })); } catch {}
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  useEffect(() => {
    if (phase !== "paying" || !order) return;
    let stop = false;
    const tick = async () => {
      const o = await getOrder(order.orderId).catch(() => null);
      if (stop || !o) return;
      setState(o.state); setSettlement(o.settlement || "");
      if (o.state === "delivered") {
        const got = o.mintedMicro ? micro(o.mintedMicro) : order.quote.amountKesp;
        setGot(got);
        addActivity({ type: "add", amount: got, hash: o.mintOperationId || o.depositTx, status: "confirmed" });
        try { localStorage.removeItem("kesp-order"); } catch {}
        setPhase("done"); onCredited?.();
      }
      else if (o.state === "expired") setPhase("expired");
      else if (["failed", "review", "needs_review", "refunded", "underpaid"].includes(o.state)) setPhase("error");
    };
    const iv = setInterval(tick, 5000); tick();
    return () => { stop = true; clearInterval(iv); };
  }, [phase, order]);

  const rows = order ? instructionRows(order.paymentInstructions) : [];
  const left = order?.expiresAt ? Math.max(0, Math.round((new Date(order.expiresAt) - Date.now()) / 60000)) : null;
  const status = state === "paid" && settlement === "converting" ? "Payment received. Settling it as USDC…"
    : { paid: "Payment received. Minting your " + WSK_TEXT + "…", delivering: (settlement === "usdc" ? "Settled as USDC. " : "") + "Minting your " + WSK_TEXT + "…" }[state] || "Waiting for your transfer…";

  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="mhead"><h2>Buy <Wsk /> with naira</h2><button className="x" onClick={onClose} aria-label="Close">×</button></div>

        {phase === "done" ? (
          <>
            <div className="ok">✓</div>
            <p className="muted" style={{ textAlign: "center" }}>{got || order.quote.amountKesp} {WSK_TEXT} was added to your wallet.</p>
            <button className="btn" onClick={onClose}>Done</button>
          </>
        ) : phase === "paying" ? (
          <>
            <div className="kesp-due"><small>Transfer exactly</small><b>{ngn(order.quote.amountNgn)}</b><small>You get {order.quote.amountKesp} <Wsk /></small></div>
            <div className="kesp-rows">
              {rows.length ? rows.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}{/number/i.test(k) && <button type="button" className="link-btn" style={{ marginLeft: 8 }} onClick={() => copy(k, v)}>{copied === k ? "Copied" : "Copy"}</button>}</b></div>) : <p className="muted small">Payment details are on their way. Keep this window open.</p>}
            </div>
            <p className="muted small">{status}{left !== null && state === "awaiting_payment" ? ` This order is open for about ${left} min.` : ""} Pay from your own bank app. Your {WSK_TEXT} arrives on its own, you can close this window.</p>
          </>
        ) : phase === "expired" ? (
          <><p className="err">This order expired before a payment arrived. If you already paid, contact support with order {order.orderId}.</p><button className="btn" onClick={onClose}>Close</button></>
        ) : phase === "error" ? (
          <><p className="err">We received your payment but need to check this order by hand. Nothing is lost. Keep order id {order.orderId} and contact support.</p><button className="btn" onClick={onClose}>Close</button></>
        ) : (
          <>
            <p className="muted small">Pay in naira by bank transfer. It settles as USDC and your <Wsk /> is minted 1:1 against it, straight to this wallet. No account needed.</p>
            <label>Amount (NGN)<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder={`From ${MIN.toLocaleString()}`} /></label>
            <div className="chips">{PRESETS.map((p) => <button key={p} type="button" onClick={() => setAmount(String(p))}>{p.toLocaleString()}</button>)}</div>
            {quote && <div className="kesp-quote"><span>You receive</span><b>{quote.amountKesp} <Wsk /></b><small>1 <Wsk /> = {ngn(quote.sellRateNgnPerKesp)}</small></div>}
            {amount && !valid && <p className="muted small">Minimum is {ngn(MIN)}.</p>}
            {err && <p className="err">{err}</p>}
            <button className="btn" disabled={!valid || !quote || busy} onClick={start}>{busy ? "Creating order…" : "Continue"}</button>
            <button className="link-btn" onClick={onUsdc}>Have USDC on Arbitrum? Deposit it instead</button>
          </>
        )}
      </div>
    </div>
  );
}
