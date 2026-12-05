import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-icon-gap whitespace-nowrap press rounded-pill type-label transition-[color,background-color,scale] disabled:pointer-events-none disabled:opacity-disabled aria-invalid:border-error-border motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-icon-sm",
  {
    variants: {
      variant: {
        default:
          "bg-brand-solid text-brand-on-solid hover:bg-brand-solid-hover",
        destructive:
          "bg-error-solid text-error-on-solid hover:bg-error-solid/90",
        outline:
          "bg-surface-hover text-fg hover:bg-surface-strong",
        secondary: "bg-surface-hover text-fg hover:bg-surface-strong",
        // the neutral accent for actions that should not be gold: near white on dark, near black on light
        inverse: "bg-inverse-solid text-inverse-on-solid hover:bg-inverse-solid-hover",
        ghost: "text-fg hover:bg-surface-hover",
        link: "h-auto px-0 text-brand-text underline-offset-4 hover:underline",
      },
      size: {
        default: "h-control-md px-control-x",
        xs: "h-control-xs px-3 type-label-sm [&_svg:not([class*='size-'])]:size-glyph-xs",
        sm: "h-control-sm px-control-x-sm",
        lg: "h-control-lg px-control-x-lg",
        icon: "size-control-md rounded-control",
        "icon-xs":
          "size-control-xs rounded-sm [&_svg:not([class*='size-'])]:size-glyph-xs",
        "icon-sm": "size-control-sm rounded-control",
        "icon-lg": "size-control-lg rounded-control [&_svg:not([class*='size-'])]:size-icon-sm",
      },
    },
    // a link reads as text, so no size adds padding around it
    compoundVariants: [{ variant: "link", className: "px-0" }],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
