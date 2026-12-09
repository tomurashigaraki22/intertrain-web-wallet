// Vivid's globe as numbers, the same as the WorldStreet dashboards draw it: dots on a Fibonacci sphere,
// turning on a tipped axis, front half only, so they fade and crowd toward the rim.
const TAU = Math.PI * 2;
const TILT = 0.38;
const COS_T = Math.cos(TILT);
const SIN_T = Math.sin(TILT);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export const FIRST_TURN = 0.13;

// Vivid's own gold on every WorldStreet site; a canvas can't take token classes
const RIM = [234, 179, 8];
const FRONT = [254, 243, 199];
const SHADES = Array.from({ length: 32 }, (_, i) => {
  const c = RIM.map((v, k) => Math.round(v + ((FRONT[k]! - v) * i) / 31));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
});

export function dotsFor(across: number) {
  return Math.round(Math.PI * across * across);
}

export function globePoints(n: number) {
  const pts = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = GOLDEN * i;
    pts[i * 3] = Math.cos(a) * r;
    pts[i * 3 + 1] = y;
    pts[i * 3 + 2] = Math.sin(a) * r;
  }
  return pts;
}

export type GlobeFrame = {
  cx: number;
  cy: number;
  radius: number;
  dot: number;
  turn: number;
  level: number;
};

export function drawGlobe(ctx: CanvasRenderingContext2D, pts: Float32Array, f: GlobeFrame) {
  const a = f.turn * TAU;
  const cosA = Math.cos(a);
  const sinA = Math.sin(a);
  const radius = f.radius * (1 + f.level * 0.05);
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i]!;
    const y = pts[i + 1]!;
    const z = pts[i + 2]!;
    const x1 = x * cosA + z * sinA;
    const z1 = z * cosA - x * sinA;
    const y2 = y * COS_T - z1 * SIN_T;
    const d = y * SIN_T + z1 * COS_T;
    if (d <= 0) continue;
    ctx.globalAlpha = Math.min(1, 0.18 + 0.82 * d ** 0.7 + f.level * 0.3);
    ctx.fillStyle = SHADES[Math.min(31, Math.round(Math.min(1, d * d + f.level * 0.4) * 31))]!;
    ctx.beginPath();
    ctx.arc(
      f.cx + x1 * radius,
      f.cy - y2 * radius,
      f.dot * (0.45 + 0.55 * Math.sqrt(d)) * (1 + f.level * 0.8),
      0,
      TAU
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
