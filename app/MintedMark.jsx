"use client";

import { useEffect, useRef, useState } from "react";

/* The Intertrain mark, struck as a solid: stacked layers of the same artwork give it
   real thickness, so the edge catches light as it turns. Scroll turns it; the pointer
   adds a little lean. */

const clamp = (x) => Math.min(1, Math.max(0, x));
const LAYERS = 26, STEP = 1.5;

export default function MintedMark() {
  const ref = useRef(null);
  const [rot, setRot] = useState({ y: -50, x: 8 });
  const lean = useRef({ x: 0, y: 0 });
  const scroll = useRef(0);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setRot({ y: -20, x: 8 }); return; }
    let raf = 0;
    const apply = () => { raf = 0; setRot({ y: -70 + scroll.current * 100 + lean.current.x * 14, x: 10 - lean.current.y * 8 }); };
    const queue = () => { if (!raf) raf = requestAnimationFrame(apply); };
    const onScroll = () => { const r = el.getBoundingClientRect(); scroll.current = clamp(1 - r.top / innerHeight); queue(); };
    const onMove = (e) => { lean.current = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; queue(); };
    onScroll(); addEventListener("scroll", onScroll, { passive: true }); addEventListener("pointermove", onMove);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="minted" ref={ref}>
      <div className="mint-stage" aria-hidden>
        <div className="coin3d" style={{ transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}>
          {Array.from({ length: LAYERS }, (_, i) => {
            const t = i / (LAYERS - 1);                    // 0 = back, 1 = front
            return <img key={i} src="/logo.png" alt="" draggable={false}
              style={{ transform: `translateZ(${(i - LAYERS / 2) * STEP}px)`, filter: `brightness(${0.32 + 0.68 * t}) saturate(${0.7 + 0.5 * t})` }} />;
          })}
        </div>
        <i className="floor" />
      </div>
      <h2>Open your Intertrain wallet.</h2>
      <p className="lead">Free, in your browser, and yours alone. No account and no email.</p>
      <div className="cta">
        <a className="btn" href="/wallet">Create wallet <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10m0 0L9 4m4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
        <a className="btn ghost" href="/wallet#import">Import existing</a>
      </div>
    </section>
  );
}
