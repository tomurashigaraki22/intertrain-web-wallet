import { kashParts, moneyParts, type MoneyParts } from "@/lib/money";
import type { Activity } from "../api/schema";

// Kash moves read as a quantity of Kash, the way the person typed them; everything else in naira
export function amountParts(item: Activity): MoneyParts {
  return item.kash === undefined ? moneyParts("NGN", item.kobo) : kashParts(item.kash);
}

export function amountUnit(item: Activity) {
  return item.kash === undefined ? undefined : "Kash";
}

// canceled and failed payments never moved money
export function didMove(item: Activity) {
  return item.status !== "failed" && item.status !== "canceled";
}
