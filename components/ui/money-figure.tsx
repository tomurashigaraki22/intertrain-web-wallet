import { AnimatedNumber } from "@/components/ui/animated-number";
import type { MoneyParts } from "@/lib/money";
import { cn } from "@/lib/utils";

type MoneyFigureProps = {
  parts: MoneyParts;
  isHidden?: boolean;
  className?: string;
  mutedClassName?: string;
};

// the hero number: a small raised symbol, a large light whole part, quiet decimals
export function MoneyFigure({
  parts,
  isHidden = false,
  className,
  mutedClassName = "text-fg-muted",
}: MoneyFigureProps) {
  const whole = parts.whole.slice(parts.symbol.length);
  return (
    <p className={cn("flex items-start font-sans leading-none tabular-nums", className)}>
      <span className={cn("mt-1.5 mr-0.5 text-24 font-normal", mutedClassName)}>
        {parts.sign}
        {parts.symbol}
      </span>
      {isHidden ? (
        <>
          <span aria-hidden className="text-48 font-light tracking-tighter">
            ••••••
          </span>
          <span className="sr-only">Hidden</span>
        </>
      ) : (
        <>
          <AnimatedNumber value={whole} className="text-48 font-light tracking-tighter" />
          <span className={cn("mt-1.5 text-24 font-light", mutedClassName)}>{parts.fraction}</span>
        </>
      )}
    </p>
  );
}
