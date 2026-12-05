import { CheckIcon } from "@worldstreet/icons";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// one option in a single-choice row; reads as a radio to screen readers
export function ChoiceChip({
  isOn,
  onClick,
  children,
}: {
  isOn: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isOn}
      onClick={onClick}
      className={cn(
        "press flex h-10 cursor-pointer items-center gap-1.5 rounded-pill px-4 type-label-sm transition-[background-color,color,scale,box-shadow]",
        isOn
          ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
          : "bg-surface-hover text-fg hover:bg-surface-strong"
      )}
    >
      {isOn && <CheckIcon aria-hidden className="size-glyph-sm" />}
      {children}
    </button>
  );
}
