import { ISSUE_FEE } from "../constants";
import { FEE_DETAIL } from "../api/fee";
import type { NewCard } from "../api/schema";

// only the physical card has a fee; a free card skips the payment and is approved on its own
export function issueFeeRequest(order: NewCard) {
  const fee = ISSUE_FEE[order.kind];
  if (fee === 0n) return null;
  return {
    kind: "card" as const,
    pocket: "kash" as const,
    title: "Kash Card",
    detail: FEE_DETAIL,
    party: { type: "self" as const },
    amount: { unit: "kash" as const, value: fee },
    rows: [
      ["Card", order.kind === "physical" ? "Physical, delivered" : "Virtual"],
      ["Name on card", order.nameOnCard.toUpperCase()],
      ...(order.address
        ? ([
            ["Deliver to", `${order.address.line}, ${order.address.city}, ${order.address.state}`],
          ] as [string, string][])
        : []),
    ] as [string, string][],
  };
}
