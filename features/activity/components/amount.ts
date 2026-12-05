import { moneyParts, type MoneyParts } from "@/lib/money";
import type { Activity } from "../api/schema";

const CENTS_PER_KASH_BASE = 10_000n;

// Kash moves read in dollars, the way the person typed them; everything else in naira
export function amountParts(item: Activity): MoneyParts {
  return item.kash === undefined
    ? moneyParts("NGN", item.kobo)
    : moneyParts("USD", item.kash / CENTS_PER_KASH_BASE);
}

// canceled and failed payments never moved money
export function didMove(item: Activity) {
  return item.status !== "failed" && item.status !== "canceled";
}
