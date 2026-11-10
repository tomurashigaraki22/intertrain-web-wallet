"use client";

import { useEffect, useState } from "react";
import { ARB, connect, inspect, approve, deposit, operationId, parseUsdc, fmtUsdc } from "@/lib/arbitrum";
import { client } from "@/lib/chain";
import { Wsk, WSK_TEXT } from "@/lib/symbol";
import { addActivity, updateActivity } from "@/lib/activity";

/* Add WSK: Arbitrum USDC in, native WSK out, 1:1, credited straight to this wallet. */
export default function AddWsk({ address, onClose, onCredited }) {
  const [amount, setAmount] = useState("");
  const [acct, setAcct] = useState(null);
  const [info, setInfo] = useState(null);
  const [phase, setPhase] = useState("form"); // form | working | waiting | done | error
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");
  const [tx, setTx] = useState(null);

  const run = async () => {
    setErr("");
    try {
      const value = parseUsdc(amount);
      setPhase("working"); setStep("Connecting your wallet to Arbitrum…");
      const account = acct ?? (await connect()); setAcct(account);
      const st = await inspect(account); setInfo(st);
      if (st.paused) throw new Error("The Arbitrum bridge is paused right now.");
      if (st.usdc < value) throw new Error(`You have ${fmtUsdc(st.usdc)} USDC on Arbitrum. You need ${fmtUsdc(value)}.`);
      if (st.allowance < value) { setStep("Approve USDC in your wallet (step 1 of 2)…"); await approve(account, value); }
      setStep(st.allowance < value ? "Confirm the deposit in your wallet (step 2 of 2)…" : "Confirm the deposit in your wallet…");
      const dep = await deposit(account, value, address);
      setTx(dep.hash); setPhase("waiting"); setStep(`Deposit confirmed on Arbitrum. Waiting for Intertrain to credit your ${WSK_TEXT}…`);
      const logId = addActivity({ type: "add", amount, hash: dep.hash, status: "pending" });
      const id = await operationId(dep.depositId);
      for (let i = 0; i < 180; i++) {
        await new Promise((r) => setTimeout(r, 4000));
        const s = await client.rpc("bridge_operation_status", { operation_id: id }).catch(() => null);
        if (s?.status === "confirmed") { updateActivity(logId, { status: "confirmed" }); setPhase("done"); onCredited?.(); return; }
      }
      setPhase("error"); setErr("Your deposit is safe on Arbitrum, but the credit is taking longer than expected. It will still arrive. Keep your transaction hash.");
    } catch (e) {
      setPhase(tx ? "error" : "form");
      setErr(e?.code === 4001 ? "You cancelled in your wallet." : e?.message || "Something went wrong.");
    }
  };

  return (
    <div className="scrim" onClick={phase === "working" ? undefined : onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="mhead"><h2>Add <Wsk /></h2><button className="x" onClick={onClose} aria-label="Close">×</button></div>

        {phase === "done" ? (
          <>
            <div className="ok">✓</div>
            <p className="muted" style={{ textAlign: "center" }}>{amount} {WSK_TEXT} was credited to your wallet.</p>
            {tx && <a className="btn ghost" target="_blank" rel="noreferrer" href={`${ARB.explorer}/tx/${tx}`}>View on Arbiscan</a>}
            <button className="btn" onClick={onClose}>Done</button>
          </>
        ) : phase === "working" || phase === "waiting" ? (
          <>
            <p className="muted">{step}</p>
            {tx && <a className="link-btn" target="_blank" rel="noreferrer" href={`${ARB.explorer}/tx/${tx}`}>Arbitrum transaction ↗</a>}
            {phase === "waiting" && <p className="muted small">This usually takes about a minute. You can close this window; your {WSK_TEXT} will still arrive.</p>}
          </>
        ) : (
          <>
            <p className="muted small">You are getting <Wsk />, the new name for WSK. Send USDC on {ARB.name} and receive the same amount of <Wsk /> on Intertrain, 1 USDC = 1 <Wsk />. It lands directly in this wallet.</p>
            <label>Amount (USDC)<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" /></label>
            <label>You receive at<input readOnly value={address} style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }} /></label>
            <p className="muted small">You'll need a little ETH on Arbitrum for network fees. Connected with MetaMask or any browser EVM wallet.</p>
            {err && <p className="err">{err}</p>}
            <button className="btn" disabled={!amount} onClick={run}>{acct ? "Deposit" : "Connect wallet & deposit"}</button>
          </>
        )}
        {phase === "error" && <><p className="err">{err}</p><button className="btn" onClick={onClose}>Close</button></>}
      </div>
    </div>
  );
}
