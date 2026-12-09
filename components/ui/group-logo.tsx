import { cn } from "@/lib/utils";

const MARK = "url(/brand/worldstreet-phoenix-mark.png)";

// the group's wordmark used as a mask, so it takes the text colour in light and dark
export function GroupLogo({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="WorldStreet Phoenix & Cap"
      className={cn("inline-block bg-current", className)}
      style={{
        aspectRatio: "1007 / 244",
        maskImage: MARK,
        WebkitMaskImage: MARK,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
      }}
    />
  );
}
