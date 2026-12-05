import type { ComponentProps } from "react";
import { KashMark } from "@/components/ui/kash-mark";
import { cn } from "@/lib/utils";

type KashCardArtProps = ComponentProps<"div"> & { last4?: string; kind?: "Virtual" | "Physical" };

// the Kash Card face: greenback ink, a gold chip, our mark, and the Freedom network logo where Visa or Verve would sit
export function KashCardArt({
  last4 = "4821",
  kind = "Virtual",
  className,
  ...props
}: KashCardArtProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "hero-surface relative aspect-[1.586] overflow-hidden rounded-card text-hero-fg shadow-modal [container-type:inline-size]",
        className
      )}
      {...props}
    >
      <div className="absolute inset-0 flex flex-col justify-between p-[7cqw]">
        <div className="flex items-start justify-between">
          <KashMark className="size-[10cqw] text-brand-solid" />
          <span className="text-[4cqw] text-hero-muted">{kind}</span>
        </div>
        <span className="card-chip block h-[10cqw] w-[13cqw] rounded-[2cqw]" />
        <div className="flex items-end justify-between">
          <div className="flex flex-col leading-tight">
            <span className="font-display text-[6cqw] font-semibold">Kash</span>
            <span className="font-mono text-[4.4cqw] tracking-wider text-hero-muted">
              •••• {last4}
            </span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- static export serves images as-is */}
          <img
            src="/brand/freedom.svg"
            alt=""
            width={296}
            height={110}
            className="h-[7cqw] w-auto"
          />
        </div>
      </div>
    </div>
  );
}
