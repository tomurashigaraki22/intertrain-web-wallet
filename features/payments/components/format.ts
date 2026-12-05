import { formatKashDollars, formatMoney } from "@/lib/money";
import type { PaymentRequest } from "../api/schema";

export function formatAmount(unit: PaymentRequest["amount"]["unit"], value: bigint) {
  return unit === "kobo" ? formatMoney("NGN", value) : formatKashDollars(value);
}
