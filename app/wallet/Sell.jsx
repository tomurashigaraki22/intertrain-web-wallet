"use client";

import { useEffect, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { fromBase, fmt } from "@/lib/chain";
import { addActivity, updateActivity } from "@/lib/activity";
import { checkArbitrumAddress, sellForUsdc, withdrawConfirmed, withdrawStatus } from "@/lib/withdraw";

const toMicro = (t) => { const s = String(t).trim(); if (!/^\d+(\.\d{0,6})?$/.test(s)) return null; const [w, f = ""] = s.split("."); return BigInt(w) * 1_000_000n + BigInt((f + "000000").slice(0, 6)); };

/* Sell K-ESP for USDC, paid to an Arbitrum address you control. */
export default function Sell({ wallet, balance, fee, onClose, onDone }) {
  const [amt, setAmt] = useState(""); const [to, setTo] = useState("");
  const [status, setStatus] = useState({ enabled: false, known: false, minMicro: 100000n });
  const [phase, setPhase] = useState("form"); // form | review | sending | waiting | done
  const [err, setErr] = useState(""); const [opId, setOpId] = useState(null);
  useEffect(() => { withdrawStatus().then(setStatus); }, []);

  const micro = toMicro(amt);
  const dest = to ? checkArbitrumAddress(to) : null;
  const balMicro = BigInt(Math.round(Number(balance) * 1e6));
  const feeMicro = BigInt(fee);
  const tooLow = micro != null && micro < status.minMicro;
  const tooHigh = micro != null && micro + feeMicro > balMicro;
  const valid = micro && !tooLow && !tooHigh && dest?.ok;

  const submit = async () => {
    setPhase("sending"); setErr("");
    try {
      const { operationId } = await sellForUsdc(wallet, micro, dest.address);
      setOpId(operationId);
      const logId = addActivity({ type: "sell", amount: amt, to: dest.address, status: "pending", id: `sell-${operationId}` });
      setPhase("waiting");
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 4000));
        const s = await withdrawConfirmed(operationId);
        if (s === "confirmed") { updateActivity(logId, { status: "confirmed" }); setPhase("done"); onDone?.(); return; }
        if (s === "reverted") throw new Error("The network refused this withdrawal. Nothing was taken from you.");
      }
      setPhase("done"); onDone?.();
    } catch (e) { setErr(e?.message || "Something went wrong."); setPhase("review"); }
  };

  const blocked = !status.enabled;
  return (
    <div className="scrim" onClick={phase === "sending" ? undefined : onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="mhead"><h2>Sell for USDC</h2><button className="x" onClick={onClose} aria-label="Close">×</button></div>

        {phase === "done" ? (
          <>
            <div className="ok">✓</div>
            <p className="muted" style={{ textAlign: "center" }}>{amt} USDC is on its way to your Arbitrum address. It usually arrives within a couple of minutes.</p>
            <a className="btn ghost" target="_blank" rel="noreferrer" href={`https://arbiscan.io/address/${dest?.address}`}>Watch it on Arbiscan</a>
            <button className="btn" onClick={onClose}>Done</button>
          </>
        ) : phase === "sending" || phase === "waiting" ? (
          <p className="muted">{phase === "sending" ? "Signing your withdrawal…" : "Confirmed on Intertrain soon. Your USDC is released on Arbitrum right after. You can close this window."}</p>
        ) : phase === "review" ? (
          <>
            <div className="list">
              <div className="row static"><div><b>You sell</b><small>{amt} {WSK_TEXT}</small></div></div>
              <div className="row static"><div><b>You receive</b><small>{amt} USDC on Arbitrum One</small></div></div>
              <div className="row static"><div><b>To</b><small className="mono">{dest.display}</small></div></div>
              <div className="row static"><div><b>Network fee</b><small>{fromBase(feeMicro, 6)} {WSK_TEXT}</small></div></div>
            </div>
            <p className="muted small">Check the address. USDC sent to a wrong address can't be recovered, and this can't be undone once confirmed.</p>
            {err && <p className="err">{err}</p>}
            <button className="btn" onClick={submit}>Confirm and sell</button>
            <button className="btn ghost" onClick={() => setPhase("form")}>Back</button>
          </>
        ) : (
          <>
            {blocked && <p className="notice">Selling opens with the next network upgrade. You can fill this in now to see how it works.</p>}
            <p className="muted small">Sell <Wsk /> and receive USDC on Arbitrum One at 1 <Wsk /> = 1 USDC. Send it to an address you control, such as your MetaMask.</p>
            <label>Amount<div className="amt"><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" /><button type="button" onClick={() => setAmt(fromBase(balMicro > feeMicro ? balMicro - feeMicro : 0n, 6))}>Max</button></div></label>
            <p className="muted small">Available {fmt(balance)} {WSK_TEXT} · Minimum {fromBase(status.minMicro, 6)} · Network fee {fromBase(feeMicro, 6)} {WSK_TEXT}</p>
            {tooLow && <p className="err">The minimum is {fromBase(status.minMicro, 6)}.</p>}
            {tooHigh && <p className="err">That is more than you have available.</p>}
            <label>Arbitrum address (0x…)<input value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" spellCheck={false} autoCapitalize="off" /></label>
            {dest && !dest.ok && <p className="err">{dest.problem}</p>}
            <button className="btn" disabled={!valid || blocked} onClick={() => setPhase("review")}>{blocked ? "Not open yet" : "Review"}</button>
          </>
        )}
      </div>
    </div>
  );
}
