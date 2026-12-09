import { mockCall } from "@/api/mock-call";
import type { Limits } from "./schema";

// the day resets at midnight in Lagos, an hour ahead of UTC
function nextLagosMidnight() {
  const local = Date.now() + 3_600_000;
  return new Date(local - (local % 86_400_000) + 86_400_000 - 3_600_000).toISOString();
}

function limits(): Limits {
  const row = (
    kind: Limits["limits"][number]["kind"],
    unit: "kobo" | "micro",
    daily: bigint,
    used: bigint
  ) => ({
    kind,
    unit,
    on: true,
    daily,
    used,
    remaining: daily - used,
  });
  return {
    resetsAt: nextLagosMidnight(),
    limits: [
      row("bank_transfer", "kobo", 50_000_000n, 4_500_000n),
      row("bill", "kobo", 20_000_000n, 350_000n),
      row("wallet", "micro", 2_000_000_000n, 0n),
      row("person", "micro", 5_000_000_000n, 25_000_000n),
    ],
  };
}

export function getLimits(): Promise<Limits> {
  return mockCall(limits());
}
