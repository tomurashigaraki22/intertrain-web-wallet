"use client";

import { useEffect, useRef, useState } from "react";
import { Wsk, WSK_TEXT } from "@/lib/symbol";

/* A transfer, told by scroll. One card travels the whole way:
   composed -> signed on the device (the key never leaves) -> broadcast -> sealed into a block.
   Scroll position IS the animation timeline, so it can be scrubbed both ways. */

const clamp = (x) => Math.min(1, Math.max(0, x));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const SIG = "9f3a61c07be4d2158a6c0e93f7b5214d80ce6a39b1f47d25";

const STEPS = [
  { t: "Compose", d: "Choose an address and an amount. The fee is shown before you commit." },
  { t: "Sign on your device", d: "Your Ed25519 key signs the transfer inside the browser. The key itself never leaves it." },
  { t: "Broadcast", d: "Only the finished signature goes to the network, nonce-ordered and fee-paying." },
  { t: "Sealed", d: "A two-thirds validator quorum finalises the block. That is final, not probable." },
];

export default function TransferStory() {
  const box = useRef(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = box.current; if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setP(0.97); return; }
    let raf = 0;
    const calc = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      setP(clamp(-r.top / (r.height - innerHeight)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);

  const flipIn = ease(seg(p, 0.2, 0.38)), flipOut = ease(seg(p, 0.5, 0.64));
  const rotY = flipIn * 180 - flipOut * 180;
  const lay = ease(seg(p, 0.52, 0.8));
  const seal = ease(seg(p, 0.82, 0.96));
  const sigChars = Math.round(seg(p, 0.26, 0.42) * SIG.length);
  const active = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.78 ? 2 : 3;
  const mix = Math.round(seal * 100);

  const cardStyle = {
    transform: `translate3d(${lay * 198}px, ${lay * 286}px, ${-lay * 40}px) rotateX(${lay * 66}deg) rotateY(${rotY}deg) scale(${1 - lay * 0.42})`,
  };

  return (
    <section className="story" ref={box} id="wallet">
      <div className="story-pin">
        <div className="story-copy">
          <p className="eyebrow">How a transfer moves</p>
          <h2>Signed here.<br />Final there.</h2>
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.t} className={i === active ? "on" : i < active ? "done" : ""}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div><b>{s.t}</b><p>{s.d}</p></div>
              </li>
            ))}
          </ol>
        </div>

        <div className="story-stage" aria-hidden>
          <div className="rail">
            {[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ "--k": i }} />)}
            <i className="slot" style={{ background: `color-mix(in srgb, #f2b51d ${mix}%, transparent)`, borderColor: mix > 5 ? "#ffe08a" : undefined }} />
          </div>

          <div className="vault" style={{ opacity: seg(p, 0.12, 0.22) * (1 - seg(p, 0.62, 0.72)) }}>
            <b>Key</b><span>stays in this browser</span>
          </div>

          <div className="card" style={cardStyle}>
            <div className="face front" style={{ background: `linear-gradient(160deg, color-mix(in srgb, #f2b51d ${mix}%, #1d1809), color-mix(in srgb, #d99a0a ${mix}%, #100d06))`, borderColor: mix > 5 ? "#ffe08a" : undefined }}>
              <small style={{ color: mix > 50 ? "#4a3302" : undefined }}>Transfer · <Wsk /></small>
              <div className="row"><span>To</span><b style={{ color: mix > 50 ? "#2b1f02" : undefined }}>wsk1q8j2…tudtp7</b></div>
              <div className="row"><span>Amount</span><b style={{ color: mix > 50 ? "#2b1f02" : undefined }}>25.00 <Wsk /></b></div>
              <div className="row"><span>Fee</span><b style={{ color: mix > 50 ? "#2b1f02" : undefined }}>network minimum</b></div>
              <img src="/wsk.png" alt="" className="seal" style={{ opacity: seal }} />
            </div>
            <div className="face back">
              <small>Ed25519 signature · example</small>
              <code>{SIG.slice(0, sigChars)}<u /></code>
              <span className="lock">Signed on this device</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
