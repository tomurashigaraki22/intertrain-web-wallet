import { ArrowsDownUpIcon } from "@worldstreet/icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { BRANDS, type BrandId } from "@/lib/brands";
import { cn } from "@/lib/utils";

export type Party =
  { type: "person"; username: string } | { type: "brand"; id: BrandId } | { type: "self" };

// who money goes to or comes from: a face for people, the brand colours for companies
export function PartyMark({ party, className }: { party: Party; className?: string }) {
  if (party.type === "person") {
    return <UserAvatar seed={party.username} className={cn("size-11", className)} />;
  }
  if (party.type === "brand") {
    const brand = BRANDS[party.id];
    return (
      <span
        aria-hidden
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-pill text-12 font-semibold tracking-tight",
          className
        )}
        style={{ backgroundColor: brand.background, color: brand.color }}
      >
        {brand.label}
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
