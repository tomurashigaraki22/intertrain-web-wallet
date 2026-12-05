import type { ComponentProps } from "react";
import { KashMark } from "@/components/ui/kash-mark";
import { cn } from "@/lib/utils";

type KashCardArtProps = ComponentProps<"div"> & {
  last4?: string;
  kind?: "Virtual" | "Physical";
  holder?: string;
};

// the Kash Card face, flat: greenback ink, a large cropped mark as the pattern, our own card mark bottom right
export function KashCardArt({
  last4 = "4821",
  kind = "Virtual",
  holder,
  className,
  ...props
}: KashCardArtProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "hero-surface relative aspect-[1.586] overflow-hidden rounded-card text-hero-fg [container-type:inline-size]",
        className
      )}
      {...props}
    >
      <KashMark className="absolute top-[-18cqw] right-[-20cqw] size-[78cqw] text-hero-fg opacity-5" />
      <div className="absolute inset-0 flex flex-col justify-between p-[7cqw]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-[2cqw]">
            <KashMark className="size-[8cqw] text-brand-solid" />
            <span className="font-display text-[6.4cqw] font-semibold tracking-tight">Kash</span>
          </span>
          <span className="rounded-pill bg-hero-tile px-[2.6cqw] py-[0.8cqw] text-[3.4cqw] font-medium text-hero-fg">
            {kind}
          </span>
        </div>
        <div className="flex items-end justify-between">
          <div className="flex flex-col gap-[1cqw] leading-tight">
            {holder && (
              <span className="text-[3.6cqw] font-medium tracking-wide text-hero-muted uppercase">
                {holder}
              </span>
            )}
            <span className="font-mono text-[5cqw] tracking-widest">•••• {last4}</span>
          </div>
          <span className="flex flex-col items-end gap-[1.2cqw] leading-none">
            <KashMark className="size-[7cqw] text-brand-solid" />
            <span className="font-display text-[3.4cqw] font-semibold tracking-[0.18em] uppercase">
              Kash <span className="font-normal text-hero-muted">Card</span>
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
