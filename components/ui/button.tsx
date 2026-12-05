import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircleIcon } from "@worldstreet/icons";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

// Built to the WorldStreet Figma branch (Buttons & Badges), which is ahead of the published registry.
// When the registry catches up, diff against it before reinstalling.
const buttonVariants = cva(
  "btn-motion inline-flex shrink-0 cursor-pointer items-center justify-center rounded-pill font-medium tracking-button whitespace-nowrap select-none disabled:cursor-default aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "edge-solid bg-brand-solid text-brand-on-solid hover:bg-brand-solid-hover disabled:bg-surface-default disabled:text-fg-muted disabled:shadow-none",
        secondary:
          "edge-surface bg-surface-hover text-fg ring-1 ring-line-subtle ring-inset hover:bg-surface-strong disabled:bg-surface-default disabled:text-fg-muted disabled:shadow-none",
        outline:
          "edge-surface text-fg ring-1 ring-line ring-inset hover:bg-surface-hover disabled:text-fg-muted disabled:ring-line-subtle disabled:shadow-none",
        ghost: "text-fg hover:bg-surface-hover disabled:text-fg-muted",
        destructive:
          "edge-solid bg-error-solid text-error-on-solid hover:bg-error-solid/90 disabled:bg-surface-default disabled:text-fg-muted disabled:shadow-none",
        // the neutral accent for actions that should not be gold: near white on dark, near black on light
        inverse:
          "edge-solid bg-inverse-solid text-inverse-on-solid hover:bg-inverse-solid-hover disabled:bg-surface-default disabled:text-fg-muted disabled:shadow-none",
        link: "h-auto px-0 text-brand-text underline-offset-4 hover:underline",
      },
      size: {
        xs: "h-control-xs gap-1 px-2.5 text-12 [&_svg:not([class*='size-'])]:size-glyph-xs",
        sm: "h-control-sm gap-1.5 px-3 text-13 has-[>svg:first-child]:pl-2.5 has-[>svg:last-child]:pr-2.5 [&_svg:not([class*='size-'])]:size-glyph-md",
        default:
          "h-control-md gap-2 px-5 text-15 has-[>svg:first-child]:pl-4.5 has-[>svg:last-child]:pr-4.5 [&_svg:not([class*='size-'])]:size-glyph-sm",
        lg: "h-control-lg gap-2 px-6 text-17 has-[>svg:first-child]:pl-5.5 has-[>svg:last-child]:pr-5.5 [&_svg:not([class*='size-'])]:size-glyph-lg",
        xl: "h-control-xl gap-2.5 px-7 text-18 has-[>svg:first-child]:pl-6.5 has-[>svg:last-child]:pr-6.5 [&_svg:not([class*='size-'])]:size-icon-sm",
        "icon-xs": "size-control-xs [&_svg:not([class*='size-'])]:size-glyph-xs",
        "icon-sm": "size-control-sm [&_svg:not([class*='size-'])]:size-glyph-sm",
        icon: "size-control-md [&_svg:not([class*='size-'])]:size-icon-sm",
        "icon-lg": "size-control-lg [&_svg:not([class*='size-'])]:size-icon-md",
        "icon-xl": "size-control-xl [&_svg:not([class*='size-'])]:size-icon-md",
      },
    },
    // a link reads as text, so no size adds padding around it
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    iconStart?: React.ReactNode;
    iconEnd?: React.ReactNode;
    // a spinner takes the start icon's place, and presses are ignored until it clears
    isLoading?: boolean;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  iconStart,
  iconEnd,
  isLoading = false,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  const start = isLoading ? (
    <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
  ) : (
    iconStart
  );

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-busy={isLoading || undefined}
      onClick={
        isLoading ? (event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault() : onClick
      }
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {start}
          {children}
          {iconEnd}
        </>
      )}
    </Comp>
  );
}

export { Button, buttonVariants, type ButtonProps };
