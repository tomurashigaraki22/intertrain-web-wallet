import { cn } from "@/lib/utils";
import type { Network, Token } from "../api/chains";

// token colours are brand data, like lib/brands
const TOKEN_LOOK: Record<Token["symbol"], { glyph: string; background: string; color: string }> = {
  USDT: { glyph: "₮", background: "#26A17B", color: "#FFFFFF" },
  USDC: { glyph: "$", background: "#2775CA", color: "#FFFFFF" },
  ETH: { glyph: "Ξ", background: "#627EEA", color: "#FFFFFF" },
  BTC: { glyph: "₿", background: "#F7931A", color: "#FFFFFF" },
  SOL: { glyph: "◎", background: "#14141B", color: "#14F195" },
  BNB: { glyph: "B", background: "#F3BA2F", color: "#14151A" },
};

export function TokenMark({ symbol, className }: { symbol: Token["symbol"]; className?: string }) {
  const look = TOKEN_LOOK[symbol];
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-pill text-18 font-semibold",
        className
      )}
      style={{ backgroundColor: look.background, color: look.color }}
    >
      {look.glyph}
    </span>
  );
}

export function NetworkMark({ network, className }: { network: Network; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-control bg-surface-hover type-label text-fg-secondary",
        className
      )}
    >
      {network.name.slice(0, 2)}
    </span>
  );
}
