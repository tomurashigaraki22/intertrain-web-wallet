import { cn } from "@/lib/utils";

// official marks from the issuers' brand kits (Circle for USDC, Tether for USDT), served as files
const OFFICIAL: Record<string, string> = {
  USDC: "/brand/tokens/usdc.svg",
  USDT: "/brand/tokens/usdt.svg",
};

// tokens without a downloaded mark yet keep a brand-coloured glyph; colours are brand data, like lib/brands
const GLYPH: Record<string, { glyph: string; background: string; color: string }> = {
  ETH: { glyph: "Ξ", background: "#627EEA", color: "#FFFFFF" },
  BTC: { glyph: "₿", background: "#F7931A", color: "#FFFFFF" },
  SOL: { glyph: "◎", background: "#14141B", color: "#14F195" },
  BNB: { glyph: "B", background: "#F3BA2F", color: "#14151A" },
};

export function TokenLogo({ symbol, className }: { symbol: string; className?: string }) {
  const src = OFFICIAL[symbol];
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- static export serves images as-is
      <img
        src={src}
        alt=""
        aria-hidden
        width={40}
        height={40}
        className={cn("size-10 shrink-0 rounded-pill", className)}
      />
    );
  }
  const look = GLYPH[symbol] ?? {
    glyph: symbol.slice(0, 1),
    background: "#5B6D63",
    color: "#FFFFFF",
  };
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-pill fs-18 font-semibold",
        className
      )}
      style={{ backgroundColor: look.background, color: look.color }}
    >
      {look.glyph}
    </span>
  );
}
