"use client";

import { useEffect, useRef, useState } from "react";
import { client } from "@/lib/chain";
import { Wsk, WSK_TEXT } from "@/lib/symbol";

/* Mechanical counter: every digit is a drum that rolls to its value, so a new
   block reads as the chain physically advancing rather than text swapping. */
function Drum({ value }) {
  const text = value == null ? "" : Number(value).toLocaleString("en-US");
  return (
    <span className="odo" role="img" aria-label={text || "loading"}>
      {text === "" ? <span className="odo-dash">—</span> : [...text].map((ch, i) =>
        /\d/.test(ch)
          ? <span className="drum" aria-hidden="true" key={text.length - i}><span className="reel" style={{ transform: `translateY(${-Number(ch) * 10}%)` }}>{"0123456789".split("").map((d) => <i key={d}>{d}</i>)}</span></span>
          : <span className="sep" key={text.length - i}>{ch}</span>)}
    </span>
  );
}

function Pips({ total, on }) {
  return <span className="pips" aria-hidden>{Array.from({ length: total }, (_, i) => <i key={i} className={i < on ? "on" : ""} />)}</span>;
}

export default function LiveStats() {
  const [s, setS] = useState(null);
  const [online, setOnline] = useState(null);
  const wrap = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const [info, vals] = await Promise.all([client.chainInfo(), client.rpc("validator_set")]);
        if (!live) return;
        setS({ chain: info.chain_id, height: info.latest_height, finalized: info.finalized_height, validators: vals?.validators?.length ?? null, asset: info.native_asset });
        setOnline(true);
      } catch { if (live) setOnline(false); }
    };
    load(); const t = setInterval(load, 2500);
    return () => { live = false; clearInterval(t); };
  }, []);

  // plates stand up from the floor when scrolled into view; then follow the pointer
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el);
    if (reduce) return () => io.disconnect();
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--ry", `${x * 10}deg`); el.style.setProperty("--rx", `${-y * 8}deg`);
    };
    const reset = () => { el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg"); };
    el.addEventListener("pointermove", onMove); el.addEventListener("pointerleave", reset);
    return () => { io.disconnect(); el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerleave", reset); };
  }, []);

  const quorum = s?.validators ? Math.floor((s.validators * 2) / 3) + 1 : 0;
  const behind = s ? Number(s.height) - Number(s.finalized) : null;

  return (
    <section className={`stats ${shown ? "up" : ""}`} aria-label="Live network stats" ref={wrap}>
      <div className="stats-head">
        <span className={`sdot ${online ? "on" : ""}`} />
        <b>{online === null ? "Connecting to network" : online ? "Live on mainnet" : "Network unreachable"}</b>
        {s?.chain && <em>{s.chain}</em>}
      </div>
      <div className="plates">
        <div className="plate" style={{ "--i": 0 }}>
          <small>Height</small>
          <Drum value={s?.height} />
          <span className="cap">latest block</span>
        </div>
        <div className="plate" style={{ "--i": 1 }}>
          <small>Finalized</small>
          <Drum value={s?.finalized} />
          <span className="cap">{behind != null ? `${behind} blocks behind latest` : "two-thirds quorum"}</span>
        </div>
        <div className="plate" style={{ "--i": 2 }}>
          <small>Validators</small>
          <Drum value={s?.validators} />
          <span className="cap"><Pips total={s?.validators ?? 4} on={quorum} />{quorum ? `${quorum} of ${s.validators} must sign` : "signing votes"}</span>
        </div>
        <div className="plate" style={{ "--i": 3 }}>
          <small>Native asset</small>
          <span className="odo asset"><img src="/wsk.png" alt="" /><Wsk /></span>
          <span className="cap">{s?.asset?.decimals ?? 6} decimals</span>
        </div>
      </div>
    </section>
  );
}
