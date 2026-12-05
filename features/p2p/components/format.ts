import { useEffect, useState } from "react";
import type { Order, PayMethod } from "../api/schema";

export const METHOD_LABEL: Record<PayMethod, string> = {
  bank: "Bank transfer",
  opay: "OPay",
  palmpay: "PalmPay",
  kuda: "Kuda",
  moniepoint: "Moniepoint",
};

export const STATUS_BADGE = {
  "awaiting-payment": "awaiting-confirmation",
  paid: "processing",
  "payment-sent": "processing",
  completed: "completed",
  disputed: "disputed",
  canceled: "canceled",
} as const satisfies Record<Order["status"], string>;

export const STATUS_TEXT: Record<Order["status"], string> = {
  "awaiting-payment": "Waiting for payment",
  paid: "Waiting for release",
  "payment-sent": "Buyer says they paid",
  completed: "Completed",
  disputed: "In dispute",
  canceled: "Canceled",
};

export const isActive = (order: Order) =>
  order.status === "awaiting-payment" || order.status === "paid" || order.status === "payment-sent";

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
