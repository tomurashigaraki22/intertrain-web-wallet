"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { FIRST_TURN, dotsFor, drawGlobe, globePoints } from "../lib/globe-draw";

const TURN_IDLE = 26_000;
const TURN_ACTIVE = 9_000;
// the dashboards' dark disc behind a globe that floats over content
const STONE = "12,10,9";

// Vivid's mark: gold dots turning slowly, faster on a call, swelling with her voice
export function VividGlobe({
  size,
  active = false,
  swell = 0,
  getLevels,
  still = false,
  backdrop = false,
}: {
  size: number;
  active?: boolean;
  swell?: number;
  getLevels?: () => Uint8Array;
  still?: boolean;
  backdrop?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion() ?? false;
  const live = useRef({ active, swell, getLevels });
  useEffect(() => {
    live.current = { active, swell, getLevels };
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const across = Math.min(18, Math.max(7, 6 + size * 0.12));
    const pts = globePoints(dotsFor(across));
    const half = size / 2;
    const dot = (size / across) * (size < 32 ? 0.3 : 0.27);
    const radius = half - dot * 1.4 - 0.5;
    let turn = FIRST_TURN;
    let level = 0;
    let raf = 0;
    let last = 0;

    const sample = () => {
      const bins = live.current.getLevels?.();
      if (!bins?.length) return 0;
      let sum = 0;
      for (const bin of bins) sum += bin;
      return Math.min(1, (sum / bins.length / 255) * 2.2);
    };
    const draw = () => {
      ctx.clearRect(0, 0, size, size);
      if (backdrop) {
        const g = ctx.createRadialGradient(half, half, 0, half, half, half);
        g.addColorStop(0, `rgba(${STONE},0.94)`);
        g.addColorStop(0.86, `rgba(${STONE},0.94)`);
        g.addColorStop(1, `rgba(${STONE},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      }
      drawGlobe(ctx, pts, { cx: half, cy: half, radius, dot, turn, level });
    };
    const frame = (t: number) => {
      const dt = last ? Math.min(t - last, 100) : 16;
      last = t;
      turn = (turn + dt / (live.current.active ? TURN_ACTIVE : TURN_IDLE)) % 1;
      const target = live.current.active ? Math.max(live.current.swell, sample()) : 0;
      level += (target - level) * 0.12;
      draw();
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (raf || reduced || still || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const halt = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? halt() : run());
    draw();
    run();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      halt();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [size, backdrop, reduced, still]);

  return (
    <canvas ref={ref} aria-hidden style={{ width: size, height: size }} className="shrink-0" />
  );
}
