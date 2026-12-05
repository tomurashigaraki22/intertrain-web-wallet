import Link from "next/link";
import type { ComponentType, SVGProps } from "react";

type GlassActionProps = {
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone?: "neutral" | "brand";
  href?: string;
  onClick?: () => void;
};

// a Glass icon button with its label under it, for quick actions over the balance card
export function GlassAction({
  label,
  icon: Icon,
  tone = "neutral",
  href,
  onClick,
}: GlassActionProps) {
  const body = (
    <>
      <span
        data-tone={tone}
        className="glass-button grid size-13 place-items-center rounded-pill text-hero-fg transition-[scale,box-shadow] duration-150"
      >
        <Icon aria-hidden className="size-icon-md" />
      </span>
      <span className="type-caption font-medium text-hero-fg">{label}</span>
    </>
  );
  const className =
    "group flex w-full cursor-pointer flex-col items-center gap-2 rounded-control outline-offset-4 [&:active>span:first-child]:scale-97";

  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" className={className} onClick={onClick}>
      {body}
    </button>
  );
}
