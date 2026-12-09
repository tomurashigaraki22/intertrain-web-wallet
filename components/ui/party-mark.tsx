import { ArrowsDownUpIcon } from "@worldstreet/icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { BRANDS, type BrandId } from "@/lib/brands";
import { cn } from "@/lib/utils";

export type Party =
  { type: "person"; username: string } | { type: "brand"; id: BrandId } | { type: "self" };

// who money goes to or comes from: a face for people, the company's own logo for companies
export function PartyMark({ party, className }: { party: Party; className?: string }) {
  if (party.type === "person") {
    return <UserAvatar seed={party.username} className={cn("size-11", className)} />;
  }
  if (party.type === "brand") {
    const brand: { logo: string; tile?: string } | { initials: string } = BRANDS[party.id];
    if ("initials" in brand) {
      return (
        <span
          aria-hidden
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-pill bg-surface-default type-label-sm font-semibold text-fg-secondary ring-1 ring-line-subtle ring-inset",
            className
          )}
        >
          {brand.initials}
        </span>
      );
    }
    return (
      <span
        aria-hidden
        className={cn(
          "grid size-11 shrink-0 place-items-center overflow-hidden rounded-pill bg-white ring-1 ring-line-subtle ring-inset",
          className
        )}
        style={brand.tile ? { backgroundColor: brand.tile } : undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static export serves files as-is */}
        <img src={brand.logo} alt="" draggable={false} className="size-2/3 object-contain" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn("grid size-11 place-items-center rounded-pill bg-hero text-hero-fg", className)}
    >
      <ArrowsDownUpIcon className="size-1/2" />
    </span>
  );
}
