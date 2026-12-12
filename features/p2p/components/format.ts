import { useEffect, useState } from "react";
import { formatEspees } from "@/lib/money";
import type { Merchant, Order, PayMethod } from "../api/schema";

export const METHOD_LABEL: Record<PayMethod, string> = {
  bank: "Bank transfer",
};

export const STATUS_BADGE = {
  "awaiting-escrow": "awaiting-confirmation",
  "awaiting-payment": "awaiting-confirmation",
  paid: "processing",
  "payment-sent": "processing",
  completed: "completed",
  disputed: "disputed",
  canceled: "canceled",
  refunded: "canceled",
} as const satisfies Record<Order["status"], string>;

export const STATUS_TEXT: Record<Order["status"], string> = {
  "awaiting-escrow": "Waiting for Espees to lock",
  "awaiting-payment": "Waiting for payment",
  paid: "Waiting for release",
  "payment-sent": "Buyer says they paid",
  completed: "Completed",
  disputed: "In dispute",
  canceled: "Canceled",
  refunded: "Refunded to seller",
};

export const isActive = (order: Order) =>
  order.status === "awaiting-escrow" ||
  order.status === "awaiting-payment" ||
  order.status === "paid" ||
  order.status === "payment-sent";

// a trader with no finished trades has no figures yet, and says so rather than showing zero
export const minutesText = (minutes: number | null) =>
  minutes === null ? "New" : `~${minutes} min`;
export const percentText = (value: number | null) => (value === null ? "New" : `${value}%`);

export function lastSeenText(merchant: Pick<Merchant, "lastSeenAt">, now = Date.now()) {
  if (!merchant.lastSeenAt) return "a while ago";
  const minutes = Math.max(1, Math.round((now - new Date(merchant.lastSeenAt).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.round(hours / 24)} d ago`;
}

export const sinceText = (since: string | null) =>
  since ? String(new Date(since).getUTCFullYear()) : null;

// limits read cleaner without ".00"
export const espeesWhole = (cents: bigint) => formatEspees(cents).replace(".00", "");

// buyers can appeal once the merchant has had this long to release after payment
const APPEAL_AFTER_MINUTES = 10;

export function appealOpensAt(order: Pick<Order, "side" | "status" | "paidAt">) {
  if (order.side !== "buy" || order.status !== "paid" || !order.paidAt) return null;
  return new Date(new Date(order.paidAt).getTime() + APPEAL_AFTER_MINUTES * 60_000).toISOString();
}

export function secondsLeft(deadline: string, now: number) {
  return Math.max(0, Math.ceil((new Date(deadline).getTime() - now) / 1_000));
}

export function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// seconds left until the deadline, ticking each second
export function useCountdown(deadline: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [deadline]);
  return deadline ? secondsLeft(deadline, now) : null;
}
