import { cn } from "@/lib/utils";

// official marks from each network's brand resources (Base, Arbitrum, Ethereum, Polygon, TRON)
const OFFICIAL: Record<string, string> = {
  base: "/brand/networks/base.svg",
  arbitrum: "/brand/networks/arbitrum.svg",
  ethereum: "/brand/networks/ethereum.svg",
  polygon: "/brand/networks/polygon.svg",
  tron: "/brand/networks/tron.svg",
};

export function NetworkLogo({
  id,
  name,
  className,
}: {
  id: string;
  name: string;
  className?: string;
}) {
  const src = OFFICIAL[id];
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center overflow-hidden rounded-control bg-surface-elevated ring-1 ring-line-subtle ring-inset",
        className
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- static export serves images as-is
        <img src={src} alt="" width={28} height={28} className="size-7 object-contain" />
      ) : (
        <span className="type-label text-fg-secondary">{name.slice(0, 2)}</span>
      )}
    </span>
  );
}
