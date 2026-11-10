"use client";

import { useEffect, useRef, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";

/* One address, every asset — as an exploded view.
   The stack separates as the section reaches the middle of the screen, the way an
   engineering diagram pulls a part apart, because on Intertrain assets really are
   separate layers (explicit AssetId in state) under a single address. */

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (t) => 1 - Math.pow(1 - t, 3);

const LAYERS = [
  { k: "addr", name: "Address", id: "wsk1q8j2g5v5…tudtp7fl", note: "one Bech32m identity", cls: "l-addr" },
  { k: "wsk", name: <Wsk />, id: "worldstreet:MNA:native", note: "settlement and fee asset", cls: "l-wsk" },
  { k: "tok", name: "Your tokens", id: "one token id each", note: "created, minted, frozen on-chain", cls: "l-tok" },
  { k: "usdc", name: "wUSDC", id: "bridged from Ethereum", note: <>1 USDC = 1 <Wsk /></>, cls: "l-usdc" },
];

export default function AddressStack() {
  const ref = useRef(null);
  const [e, setE] = useState(0);
  const [hot, setHot] = useState(-1);
  const [yaw, setYaw] = useState(0);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setE(1); return; }
    let raf = 0;
    const calc = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      setE(ease(clamp(1 - Math.abs(mid - innerHeight * 0.52) / (innerHeight * 0.55))));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);

  const GAP = 14 + e * 92;  // collapsed to exploded

  return (
    <section className="astack" id="tokens" ref={ref}>
      <div className="astack-copy">
        <p className="eyebrow">One address, every asset</p>
        <h2>One identity.<br />Separate layers.</h2>
        <p className="lead">Native <Wsk />, tokens you create and wrapped USDC all live under a single <code>wsk1…</code> address. The state layer keeps each one apart by an explicit asset id, so there is nothing to juggle and nothing that can be mistaken for another.</p>
        <ul className="facts">
          <li><b>Native token standard</b><span>Create, mint, burn, transfer, freeze and pause are protocol operations, enforced in consensus.</span></li>
          <li><b>USDC bridge is live</b><span>Deposit USDC from Ethereum and receive <Wsk /> at a fixed 1 USDC = 1 <Wsk />.</span></li>
        </ul>
      </div>

      <div className="astack-stage" onPointerMove={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); setYaw(((ev.clientX - r.left) / r.width - 0.5) * 16); }} onPointerLeave={() => setYaw(0)}>
        <div className="iso" style={{ transform: `rotateX(58deg) rotateZ(${-34 + yaw}deg)` }}>
          {LAYERS.map((l, i) => (
            <div key={l.k} className={`plate3 ${l.cls} ${hot === i ? "hot" : ""}`}
              style={{ transform: `translateZ(${(LAYERS.length - 1 - i) * GAP}px) translateZ(${hot === i ? 18 : 0}px)` }}
              onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(-1)}>
              {l.k === "wsk" && <img src="/wsk.png" alt="" />}
              <b>{l.name}</b><code>{l.id}</code><span>{l.note}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
