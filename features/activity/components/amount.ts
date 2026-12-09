import { kashParts, moneyParts, type MoneyParts } from "@/lib/money";
import type { CurrencyCode } from "@/lib/currency";
import type { Activity } from "../api/schema";

// the currency Spend is shown in, with both rates per Kash so naira converts at the same price
export type ShownIn = { currency: CurrencyCode; minorPerKash: bigint; koboPerKash: bigint } | null;

// naira in the chosen currency; naira until the rates load, so a figure never wears the wrong label
export function nairaShown(kobo: bigint, shownIn: ShownIn): MoneyParts {
  if (!shownIn || shownIn.currency === "NGN") return moneyParts("NGN", kobo);
  return moneyParts(shownIn.currency, (kobo * shownIn.minorPerKash) / shownIn.koboPerKash);
}

// Kash moves read as a quantity of Kash, the way the person typed them; everything else in Spend's currency
export function amountParts(item: Activity, shownIn: ShownIn = null): MoneyParts {
  return item.kash === undefined ? nairaShown(item.kobo, shownIn) : kashParts(item.kash);
}

export function amountUnit(item: Activity) {
  return item.kash === undefined ? undefined : "Kash";
}

// canceled and failed payments never moved money
export function didMove(item: Activity) {
  return item.status !== "failed" && item.status !== "canceled";
}
