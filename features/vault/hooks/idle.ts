export const AUTO_LOCK_MS = 5 * 60_000;
export const WARN_MS = 30_000;

// what the app should do after this long without a tap, key or scroll
export function idleDecision(
  idleMs: number
): { action: "ok" } | { action: "warn"; secondsLeft: number } | { action: "lock" } {
  if (idleMs >= AUTO_LOCK_MS) return { action: "lock" };
  if (idleMs >= AUTO_LOCK_MS - WARN_MS) {
    return { action: "warn", secondsLeft: Math.ceil((AUTO_LOCK_MS - idleMs) / 1000) };
  }
  return { action: "ok" };
}
