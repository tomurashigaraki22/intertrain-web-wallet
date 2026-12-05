import { cn } from "@/lib/utils";
import type { DepositToken } from "../api/schema";

// token colours are brand data, like lib/brands
const LOOK: Record<DepositToken, { glyph: string; background: string }> = {
  USDT: { glyph: "₮", background: "#26A17B" },
  USDC: { glyph: "$", background: "#2775CA" },
};

export function TokenMark({ token, className }: { token: DepositToken; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-pill text-18 font-semibold text-white",
        className
      )}
      style={{ backgroundColor: LOOK[token].background }}
    >
      {LOOK[token].glyph}
    </span>
  );
}
