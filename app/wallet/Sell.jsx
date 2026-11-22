"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { fromBase, fmt } from "@/lib/chain";
import { addActivity, updateActivity } from "@/lib/activity";
import { checkArbitrumAddress, sellForUsdc, withdrawConfirmed, withdrawStatus } from "@/lib/withdraw";
import { getCatalog, getQuote, getDestination, getSends, looksLikeAddress, FAMILY_HINT } from "@/lib/crosschain";
import { AssetIcon, ChainIcon } from "@/lib/chainIcons";
import { getSellConfig, getBanks, verifyAccount, getSellQuote, createSellOrder, getSellOrder, reportBurn, ngn, BANKS_CHANGED } from "@/lib/kesp";

const toMicro = (t) => { const s = String(t).trim(); if (!/^\d+(\.\d{0,6})?$/.test(s)) return null; const [w, f = ""] = s.split("."); return BigInt(w) * 1_000_000n + BigInt((f + "000000").slice(0, 6)); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shortAddr = (a) => (a && a.length > 20 ? `${a.slice(0, 10)}…${a.slice(-8)}` : a || "");
const amountText = (v) => Number(v).toLocaleString(undefined, { maximumFractionDigits: 6 });

const I = {
  close: <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>,
  back: <svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6" /></svg>,
  chev: <svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></svg>,
  check: <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  search: <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>,
  paste: <svg viewBox="0 0 24 24"><rect x="6" y="5" width="12" height="15" rx="2" /><path d="M9 5V4h6v1M9 11h6M9 15h4" /></svg>,
};

/** Arbitrum USDC (the original 1:1 payout) is just one more choice in the list. */
const DIRECT = { id: "direct", chainId: 42161, chainName: "Arbitrum", symbol: "USDC", family: "evm", direct: true };
/** Naira to a Nigerian bank account, paid out by the naira provider from the USDC the bridge releases. */
const NAIRA = { id: "naira", chainId: "NG", chainName: "your bank", symbol: "NGN", naira: true };

/* Sell K-ESP: a bottom sheet. Pick where the money goes, how much, and to which address. */
export default function Sell({ wallet, balance, fee, onClose, onDone }) {
  const [view, setView] = useState("form"); // form | pick | review | progress | done
  const [amt, setAmt] = useState(""); const [to, setTo] = useState("");
  const [status, setStatus] = useState({ enabled: false, known: false, minMicro: 100000n });
  const [catalog, setCatalog] = useState(undefined); // undefined = loading, null = Arbitrum only
  const [pick, setPick] = useState(DIRECT);
  const [q, setQ] = useState("");
  const [quote, setQuote] = useState(null); const [quoting, setQuoting] = useState(false);
  const [step, setStep] = useState(0); const [err, setErr] = useState("");
  const [result, setResult] = useState(null);
  const [nairaCfg, setNairaCfg] = useState({ enabled: false });
  const [banks, setBanks] = useState([]); const [bankList, setBankList] = useState(""); const [bankCode, setBankCode] = useState(""); const [acct, setAcct] = useState("");
  const [acctName, setAcctName] = useState(""); const [acctState, setAcctState] = useState(""); // "" | checking | bad
  const amtRef = useRef(null);

  useEffect(() => { withdrawStatus().then(setStatus); getCatalog().then(setCatalog); getSellConfig().then(setNairaCfg); }, []);
  const loadBanks = () => getBanks().then((d) => { setBanks(d.banks || []); setBankList(d.bankList || ""); }).catch(() => {});
  useEffect(() => { if (pick.naira && !banks.length) loadBanks(); }, [pick, banks.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // The naira provider was switched while this form was open: its bank codes may differ, so pick the bank again.
  const banksChanged = (e) => { if (e?.code !== BANKS_CHANGED) return false; setBankCode(""); setBanks([]); loadBanks(); return true; };
  // Check the account name as soon as a bank and 10 digits are in, so the seller sees whose account it is.
  useEffect(() => {
    setAcctName(""); setAcctState("");
    if (!pick.naira || !bankCode || !/^\d{10}$/.test(acct)) return;
    let live = true; setAcctState("checking");
    verifyAccount(bankCode, acct, bankList).then((r) => live && (setAcctName(r.accountName), setAcctState(""))).catch((e) => live && !banksChanged(e) && setAcctState("bad"));
    return () => { live = false; };
  }, [pick, bankCode, acct]);
  useEffect(() => { if (view === "form") amtRef.current?.focus({ preventScroll: true }); }, [view]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && view !== "progress") (view === "pick" ? setView("form") : onClose()); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [view, onClose]);

  const options = useMemo(() => {
    const groups = [{ chainId: 42161, name: "Arbitrum", items: [DIRECT] }];
    if (nairaCfg.enabled) groups.unshift({ chainId: "NG", name: "Naira", items: [NAIRA] });
    for (const c of catalog?.chains ?? []) groups.push({ chainId: c.chainId, name: c.name, items: c.tokens.map((t) => ({ id: `${c.chainId}:${t.symbol}`, chainId: c.chainId, chainName: c.name, symbol: t.symbol, family: c.family, native: t.native })) });
    return groups;
  }, [catalog, nairaCfg]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return options;
    return options.map((g) => ({ ...g, items: g.items.filter((o) => `${o.symbol} ${o.chainName}`.toLowerCase().includes(s)) })).filter((g) => g.items.length);
  }, [options, q]);

  const direct = !!pick.direct;
  const naira = !!pick.naira;
  const bankName = banks.find((b) => b.code === bankCode)?.name || "";
  const micro = toMicro(amt);
  const balMicro = BigInt(Math.round(Number(balance) * 1e6));
  const feeMicro = BigInt(fee);
  const maxMicro = balMicro > feeMicro ? balMicro - feeMicro : 0n;
  const minMicro = direct ? status.minMicro : naira ? toMicro(nairaCfg.minKesp ?? "2") : toMicro(catalog?.minAmount ?? "5");
  const maxSale = naira && nairaCfg.maxKesp ? toMicro(nairaCfg.maxKesp) : null;
  const availMicro = catalog?.available != null ? toMicro(catalog.available) : null;
  const dest = naira ? (acctName ? { ok: true, address: acct, display: `${acctName} · ${bankName} ••${acct.slice(-4)}` } : null)
    : !to ? null : direct ? checkArbitrumAddress(to)
    : looksLikeAddress(pick.family, to) ? { ok: true, address: to.trim(), display: to.trim() } : { ok: false, problem: `That doesn't look like a ${pick.chainName} address.` };
  const tooLow = micro != null && micro > 0n && micro < minMicro;
  const tooHigh = micro != null && micro + feeMicro > balMicro;
  const overBridge = micro != null && ((availMicro != null && micro > availMicro) || (maxSale != null && micro > maxSale));
  const valid = micro && !tooLow && !tooHigh && !overBridge && dest?.ok && (direct || (quote && !quoting));
  const blocked = !status.enabled;
  const label = naira ? "naira to your bank" : `${pick.symbol} on ${pick.chainName}`;

  useEffect(() => {
    setQuote(null);
    if (direct || !micro || tooLow || overBridge) return;
    let live = true;
    setQuoting(true);
    const ask = naira ? getSellQuote(fromBase(micro, 6)).then((r) => ({ estimatedOut: r.receiveNgn, rate: r.rateNgnPerKesp }))
      : getQuote({ chainId: pick.chainId, symbol: pick.symbol, amount: amt, address: dest?.ok ? dest.address : undefined });
    const t = setTimeout(() => ask
      .then((r) => live && (setQuote(r), setErr("")))
      .catch(() => live && setQuote(null))
      .finally(() => live && setQuoting(false)), 500);
    return () => { live = false; clearTimeout(t); };
  }, [pick, amt, naira ? "" : to]); // eslint-disable-line react-hooks/exhaustive-deps

  const setPct = (p) => { const m = (maxMicro * BigInt(p)) / 100n; setAmt(m > 0n ? fromBase(m, 6) : ""); };
  const doPaste = async () => { try { const t = await navigator.clipboard.readText(); if (t) setTo(t.trim()); } catch { /* the field is still typeable */ } };

  /* Naira: open the provider's payout, burn exactly that much K-ESP to its Arbitrum address, then follow the payout. */
  const submitNaira = async () => {
    setView("progress"); setStep(0); setErr("");
    let logId;
    try {
      const order = await createSellOrder({ amountKesp: fromBase(micro, 6), wskAddress: wallet.address, bankCode, accountNumber: acct, bankList });
      // The provider needs the exact amount; the bridge releases exactly what is burned. Never send anything else.
      if (BigInt(order.sendMicro) !== micro || !/^0x[0-9a-f]{40}$/.test(order.depositAddress)) throw new Error("The payout couldn't be set up safely. Nothing was taken from you. Try again.");
      if (new Date(order.expiresAt).getTime() - Date.now() < 10 * 60_000) throw new Error("The payout window is too short right now. Nothing was taken from you. Try again.");
      const { operationId } = await sellForUsdc(wallet, micro, order.depositAddress);
      reportBurn(order.orderId, operationId);
      logId = addActivity({ type: "sell", amount: amt, to: `${acctName} ••${acct.slice(-4)}`, toLabel: "Naira", status: "pending", id: `sell-${operationId}` });
      try { localStorage.setItem("kesp-sell", JSON.stringify({ id: order.orderId, at: Date.now() })); } catch {}
      setStep(1);
      for (let i = 0; i < 75; i++) {
        await wait(4000);
        const s = await withdrawConfirmed(operationId);
        if (s === "confirmed") break;
        if (s === "reverted") throw new Error("The network refused this withdrawal. Nothing was taken from you.");
      }
      setStep(2);
      for (let i = 0; i < 240; i++) { // about 20 minutes
        await wait(5000);
        const o = await getSellOrder(order.orderId).catch(() => null);
        if (!o) continue;
        if (o.status === "processing") setStep(3);
        if (o.status === "paid_out") { updateActivity(logId, { status: "confirmed" }); try { localStorage.removeItem("kesp-sell"); } catch {} setResult({ naira: o }); setView("done"); onDone?.(); return; }
        if (["failed", "refunded", "expired"].includes(o.status)) throw new Error(`The bank payout didn't go through. Your money is safe; contact support with order ${order.orderId}.`);
      }
      setResult({ slow: true }); setView("done"); onDone?.();
    } catch (e) {
      if (!logId && banksChanged(e)) { setErr(e.message); setView("form"); return; } // nothing was burned yet
      setErr(e?.message || "Something went wrong."); setView("review"); if (logId) updateActivity(logId, { status: "confirmed" });
    }
  };

  const submit = async () => {
    if (naira) return submitNaira();
    setView("progress"); setStep(0); setErr("");
    let logId;
    try {
      let target = dest.address, destId = null;
      if (!direct) { const d = await getDestination({ wskAddress: wallet.address, chainId: pick.chainId, symbol: pick.symbol, address: dest.address }); target = d.depositAddress; destId = d.id; }
      const startedAt = Date.now();
      const { operationId } = await sellForUsdc(wallet, micro, target);
      logId = addActivity({ type: "sell", amount: amt, to: dest.address, toLabel: label, status: "pending", id: `sell-${operationId}` });
      setStep(1);
      let burned = false;
      for (let i = 0; i < 75 && !burned; i++) {
        await wait(4000);
        const s = await withdrawConfirmed(operationId);
        if (s === "confirmed") burned = true;
        else if (s === "reverted") throw new Error("The network refused this withdrawal. Nothing was taken from you.");
      }
      setStep(2);
      if (direct) { updateActivity(logId, { status: "confirmed" }); setResult({ direct: true }); setView("done"); onDone?.(); return; }
      for (let i = 0; i < 150; i++) { // about 12 minutes
        await wait(5000);
        const sends = await getSends(destId).catch(() => []);
        const mine = sends.filter((s) => s.createdAt && new Date(s.createdAt).getTime() >= startedAt - 60_000).pop();
        if (!mine) continue;
        if (mine.status === "delivered") { updateActivity(logId, { status: "confirmed" }); setResult({ send: mine }); setView("done"); onDone?.(); return; }
        if (mine.status === "failed" || mine.status === "refunded") throw new Error("The delivery could not be completed and your money was returned. Contact support with your withdrawal time and amount.");
      }
      setResult({ slow: true }); setView("done"); onDone?.();
    } catch (e) { setErr(e?.message || "Something went wrong."); setView("review"); if (logId) updateActivity(logId, { status: "confirmed" }); }
  };

  const steps = naira
    ? ["Withdrawal signed", "Confirmed on Intertrain", "Settled as USDC with our payout partner", "Paying your bank"]
    : direct
    ? ["Withdrawal signed", "Confirmed on Intertrain", "USDC sent to your address"]
    : ["Withdrawal signed", "Confirmed on Intertrain", `Delivering to ${pick.chainName}`, "Delivered"];
  const busy = view === "progress";

  return (
    <div className="sheet-scrim" onClick={busy ? undefined : onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sell-title" onClick={(e) => e.stopPropagation()}>
        <div className="grab" aria-hidden="true" />

        {view === "pick" ? (
          <>
            <header className="sheet-head">
              <button className="sheet-btn" onClick={() => setView("form")} aria-label="Back">{I.back}</button>
              <h2 id="sell-title">Receive as</h2>
              <span className="sheet-btn ghost" aria-hidden="true" />
            </header>
            <div className="sheet-body">
              <label className="searchbox"><i>{I.search}</i><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a chain or token" spellCheck={false} autoCapitalize="off" aria-label="Search a chain or token" /></label>
              {filtered.length === 0 && <p className="muted" style={{ textAlign: "center", padding: "24px 0" }}>Nothing matches “{q}”.</p>}
              {filtered.map((g) => (
                <section key={g.chainId} className="pgroup">
                  <h3><ChainIcon chainId={g.chainId} size={18} />{g.name}</h3>
                  <div className="plist">
                    {g.items.map((o) => {
                      const on = o.id === pick.id;
                      return (
                        <button key={o.id} className={on ? "prow on" : "prow"} onClick={() => { setPick(o); setTo(""); setQuote(null); setView("form"); }} aria-pressed={on}>
                          <AssetIcon chainId={o.chainId} symbol={o.symbol} size={44} />
                          <span className="ptxt"><b>{o.symbol}</b><small>{o.direct ? "Arbitrum · 1:1, no swap" : o.naira ? "Nigerian bank account" : o.chainName}</small></span>
                          {on && <i className="tick">{I.check}</i>}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </>
        ) : view === "review" ? (
          <>
            <header className="sheet-head">
              <button className="sheet-btn" onClick={() => setView("form")} aria-label="Back">{I.back}</button>
              <h2 id="sell-title">Review</h2>
              <span className="sheet-btn ghost" aria-hidden="true" />
            </header>
            <div className="sheet-body">
              <div className="swap">
                <div><small>You sell</small><b>{amountText(amt)} <Wsk /></b></div>
                <i className="swap-arrow">{I.chev}</i>
                <div className="swap-r"><small>{direct ? "You receive" : "You receive about"}</small><b>{direct ? `${amountText(amt)} ${pick.symbol}` : naira ? ngn(quote?.estimatedOut) : `${amountText(quote?.estimatedOut)} ${pick.symbol}`}</b></div>
              </div>
              <div className="to-chip"><AssetIcon chainId={pick.chainId} symbol={pick.symbol} size={36} /><span><b>{naira ? "Naira" : pick.symbol}</b><small>{naira ? `to ${bankName}` : `on ${pick.chainName}`}</small></span></div>
              <div className="list">
                <div className="row static"><div><b>To</b><small className={naira ? undefined : "mono"}>{dest.display}</small></div></div>
                <div className="row static"><div><b>Network fee</b><small>{fromBase(feeMicro, 6)} {WSK_TEXT}</small></div></div>
              </div>
              {naira ? <p className="muted small">Your {WSK_TEXT} settles as USDC and is paid to this account in naira, usually within a few minutes. The naira amount is an estimate at today's rate.</p>
                : <>{!direct && <p className="muted small">The amount is an estimate. Network costs on {pick.chainName} can move it slightly. Delivery usually takes a few minutes.</p>}
              <p className="muted small">Check the address. Funds sent to a wrong address can't be recovered, and this can't be undone once confirmed.</p></>}
              {err && <p className="err" role="alert">{err}</p>}
            </div>
            <footer className="sheet-foot"><button className="btn" onClick={submit}>Confirm and sell</button></footer>
          </>
        ) : view === "progress" ? (
          <>
            <header className="sheet-head"><span className="sheet-btn ghost" aria-hidden="true" /><h2 id="sell-title">Selling</h2><span className="sheet-btn ghost" aria-hidden="true" /></header>
            <div className="sheet-body">
              <div className="to-chip big"><AssetIcon chainId={pick.chainId} symbol={pick.symbol} size={52} /><span><b>{amountText(amt)} {WSK_TEXT}</b><small>to {label}</small></span></div>
              <ol className="stepper" aria-live="polite">
                {steps.map((s, i) => (
                  <li key={s} className={i < step ? "done" : i === step ? "now" : ""}>
                    <span className="dot">{i < step ? I.check : i === step ? <i className="spin" /> : null}</span><span>{s}</span>
                  </li>
                ))}
              </ol>
              <p className="muted small">This usually takes a few minutes. You can close this window. It will still arrive.</p>
            </div>
            <footer className="sheet-foot"><button className="btn ghost" onClick={onClose}>Close for now</button></footer>
          </>
        ) : view === "done" ? (
          <>
            <header className="sheet-head"><span className="sheet-btn ghost" aria-hidden="true" /><h2 id="sell-title">{result?.slow ? "On its way" : result?.direct ? "Sent" : result?.naira ? "Paid" : "Delivered"}</h2><span className="sheet-btn ghost" aria-hidden="true" /></header>
            <div className="sheet-body center">
              <div className="ok">✓</div>
              <AssetIcon chainId={pick.chainId} symbol={pick.symbol} size={48} />
              {result?.naira ? <p className="big-line">{ngn(result.naira.receiveNgn || 0)}<small>paid to {result.naira.accountName} ••{result.naira.accountLast4}</small></p>
                : result?.send ? <p className="big-line">{amountText(result.send.amountOut)} {pick.symbol}<small>delivered on {pick.chainName}</small></p>
                : result?.slow ? <p className="muted" style={{ textAlign: "center" }}>Your withdrawal is confirmed. {naira ? "The bank payout is taking longer than usual and will still arrive. Check your bank in a few minutes." : `Delivery to ${pick.chainName} is taking longer than usual and will still arrive. Check your wallet in a few minutes.`}</p>
                : <p className="big-line">{amountText(amt)} USDC<small>on its way to your Arbitrum address, usually within a couple of minutes</small></p>}
              {result?.send?.explorerUrl && <a className="btn ghost" target="_blank" rel="noreferrer" href={result.send.explorerUrl}>View the delivery</a>}
              {result?.direct && <a className="btn ghost" target="_blank" rel="noreferrer" href={`https://arbiscan.io/address/${dest?.address}`}>Watch it on Arbiscan</a>}
            </div>
            <footer className="sheet-foot"><button className="btn" onClick={onClose}>Done</button></footer>
          </>
        ) : (
          <>
            <header className="sheet-head">
              <span className="sheet-btn ghost" aria-hidden="true" />
              <h2 id="sell-title">Sell <Wsk /></h2>
              <button className="sheet-btn" onClick={onClose} aria-label="Close">{I.close}</button>
            </header>
            <div className="sheet-body">
              {blocked && <p className="notice">Selling opens with the next network upgrade. You can fill this in now to see how it works.</p>}

              <div className="amtbig">
                <div className="amtbig-row">
                  <input ref={amtRef} inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0" aria-label="Amount to sell" style={{ width: `${Math.max(1, amt.length || 1) + 0.35}ch`, fontSize: amt.length > 9 ? 38 : amt.length > 6 ? 46 : undefined }} />
                  <span className="unit"><Wsk /></span>
                </div>
                <div className="amtbig-meta">
                  <span>Available {fmt(balance)} <Wsk /></span>
                  <span className="chips"><button type="button" onClick={() => setPct(25)}>25%</button><button type="button" onClick={() => setPct(50)}>50%</button><button type="button" onClick={() => setPct(100)}>Max</button></span>
                </div>
                {tooLow && <p className="err" role="alert">The minimum is {fromBase(minMicro, 6)}.</p>}
                {tooHigh && <p className="err" role="alert">That is more than you have available.</p>}
                {overBridge && !tooHigh && <p className="err" role="alert">Right now at most {fmt(maxSale != null && (availMicro == null || maxSale < availMicro) ? nairaCfg.maxKesp : catalog?.available)} can be paid out at once. Try a smaller amount.</p>}
              </div>

              <div className="field">
                <span className="flabel">You receive on</span>
                <button className="assetrow" onClick={() => { setQ(""); setView("pick"); }} aria-label={`Receive as ${label}. Change`}>
                  <AssetIcon chainId={pick.chainId} symbol={pick.symbol} size={46} />
                  <span className="ptxt"><b>{naira ? "Naira" : pick.symbol}</b><small>{naira ? "to a Nigerian bank account" : `on ${pick.chainName}${direct ? " · 1:1" : ""}`}</small></span>
                  <i className="chevr">{I.chev}</i>
                </button>
              </div>

              {naira ? (
                <div className="field">
                  <span className="flabel">Bank account</span>
                  <select value={bankCode} onChange={(e) => setBankCode(e.target.value)} aria-label="Bank">
                    <option value="">{banks.length ? "Choose your bank" : "Loading banks…"}</option>
                    {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
                  </select>
                  <div className={acctState === "bad" ? "addrfield bad" : acctName ? "addrfield good" : "addrfield"}>
                    <input inputMode="numeric" value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit account number" aria-label="Account number" />
                    {acctName && <i className="tick" aria-label="Account verified">{I.check}</i>}
                  </div>
                  {acctState === "checking" && <p className="muted small">Checking the account…</p>}
                  {acctName && <p className="small"><b>{acctName}</b></p>}
                  {acctState === "bad" && <p className="err" role="alert">We couldn't verify that account. Check the number and bank.</p>}
                </div>
              ) : (
              <div className="field">
                <span className="flabel">{direct ? "Arbitrum address" : `${pick.chainName} address`}</span>
                <div className={dest && !dest.ok ? "addrfield bad" : dest?.ok ? "addrfield good" : "addrfield"}>
                  <input value={to} onChange={(e) => setTo(e.target.value)} placeholder={direct ? "0x…" : FAMILY_HINT[pick.family] ?? ""} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label={`${pick.chainName} address`} />
                  {dest?.ok ? <i className="tick" aria-label="Valid address">{I.check}</i> : <button type="button" className="pastebtn" onClick={doPaste}>{I.paste}Paste</button>}
                </div>
                {dest && !dest.ok && <p className="err" role="alert">{dest.problem}</p>}
              </div>
              )}

              {!direct && micro && !tooLow && !overBridge && (
                <div className="est" aria-live="polite">
                  {quoting ? <span className="muted">Estimating what you'll receive…</span>
                    : quote ? <><span className="estl">You'll receive about</span><span className="estr"><AssetIcon chainId={pick.chainId} symbol={pick.symbol} size={26} /><b>{naira ? ngn(quote.estimatedOut) : `${amountText(quote.estimatedOut)} ${pick.symbol}`}</b></span></>
                    : <span className="muted">Couldn't get an estimate. Try again.</span>}
                </div>
              )}
              {!direct && quote && <p className="muted small">{naira ? `Estimated at 1 ${WSK_TEXT} ≈ ${ngn(quote.rate)}. Usually paid in a few minutes.` : "Estimated. Usually delivered in a few minutes."}</p>}
              {err && <p className="err" role="alert">{err}</p>}
            </div>
            <footer className="sheet-foot"><button className="btn" disabled={!valid || blocked} onClick={() => setView("review")}>{blocked ? "Not open yet" : "Review"}</button></footer>
          </>
        )}
      </div>
    </div>
  );
}
