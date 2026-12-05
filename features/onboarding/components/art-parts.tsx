"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

// shared paint for the intro art: one light from the top left, gold, greenback ink and paper
export function ArtDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FDE68A" />
        <stop offset="0.5" stopColor="#EAB308" />
        <stop offset="1" stopColor="#B8890F" />
      </linearGradient>
      <linearGradient id={`${id}-gold-edge`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8A6508" />
        <stop offset="0.45" stopColor="#C9970C" />
        <stop offset="1" stopColor="#7A5806" />
      </linearGradient>
      <linearGradient id={`${id}-ink`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#1F5A45" />
        <stop offset="1" stopColor="#0B2A20" />
      </linearGradient>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F7FAF8" />
        <stop offset="1" stopColor="#DFE9E2" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
        <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="8" />
      </filter>
    </defs>
  );
}

export function GroundShadow({
  id,
  cx,
  cy,
  rx,
  opacity = 0.45,
}: {
  id: string;
  cx: number;
  cy: number;
  rx: number;
  opacity?: number;
}) {
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={rx * 0.16}
      fill="#000"
      opacity={opacity}
      filter={`url(#${id}-soft)`}
    />
  );
}

// a layer that drifts on its own beat, so the scene feels held rather than pasted
export function Drift({
  children,
  delay = 0,
  distance = 6,
}: {
  children: ReactNode;
  delay?: number;
  distance?: number;
}) {
  const reduced = useReducedMotion() ?? false;
  return (
    <motion.g
      animate={reduced ? undefined : { y: [0, -distance, 0] }}
      transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay }}
    >
      {children}
    </motion.g>
  );
}

export function Guilloche({
  x,
  y,
  width,
  height,
  opacity = 0.14,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  opacity?: number;
}) {
  const lines = Array.from({ length: 9 }, (_, row) => {
    const base = y + (height / 10) * (row + 1);
    const points = Array.from({ length: 25 }, (_, step) => {
      const px = x + (width / 24) * step;
      const py = base + Math.sin(step / 2.2 + row * 0.6) * 4;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    });
    return (
      <polyline
        key={row}
        points={points.join(" ")}
        fill="none"
        stroke="#A6C4B6"
        strokeWidth="0.8"
      />
    );
  });
  return <g opacity={opacity}>{lines}</g>;
}

export function Tick({ cx, cy, r, id }: { cx: number; cy: number; r: number; id: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-gold)`} />
      <path
        d={`M${cx - r * 0.42} ${cy + r * 0.02}l${r * 0.3} ${r * 0.3} ${r * 0.56}-${r * 0.6}`}
        fill="none"
        stroke="#1C1917"
        strokeWidth={r * 0.22}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}
