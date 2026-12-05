import type { ComponentProps } from "react";
import type { MoneyParts } from "@/lib/money";
import { cn } from "@/lib/utils";

type AmountProps = ComponentProps<"span"> & {
  parts: MoneyParts;
  isHidden?: boolean;
  fractionClassName?: string;
  // trailing word for amounts that are a quantity, such as Kash
  unit?: string;
};

export function Amount({
  parts,
  isHidden = false,
  className,
  fractionClassName,
  unit,
  ...props
}: AmountProps) {
  if (isHidden) {
    return (
      <span className={cn("tabular-nums", className)} {...props}>
        <span aria-hidden>
          {parts.symbol}••••••{unit && ` ${unit}`}
        </span>
        <span className="sr-only">Hidden</span>
      </span>
    );
  }
  return (
    <span className={cn("tabular-nums", className)} {...props}>
      {parts.sign}
      {parts.whole}
      <span className={cn("text-fg-muted", fractionClassName)}>{parts.fraction}</span>
      {unit && ` ${unit}`}
    </span>
  );
}
