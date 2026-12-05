import { cva, type VariantProps } from "class-variance-authority";
import { ArrowDownRightIcon, ArrowUpRightIcon, RefreshCwIcon } from "@worldstreet/icons";
import { Slot } from "radix-ui";
import * as React from "react";
import { TRANSACTION_STATES, type TransactionStatus } from "@/lib/transaction-states";
import { cn } from "@/lib/utils";

// Built to the WorldStreet Figma branch (Buttons & Badges): tone carries meaning, variant carries emphasis.
const TONES = {
  neutral: {
    outline: "bg-surface-default text-fg-secondary ring-line",
    filled: "bg-surface-strong text-fg",
    subtle: "bg-surface-default/60 text-fg-secondary",
  },
  brand: {
    outline: "bg-brand-bg-subtle text-brand-text ring-brand-border",
    filled: "bg-brand-solid text-brand-on-solid",
    subtle: "bg-brand-bg-subtle/60 text-brand-text",
  },
  success: {
    outline: "bg-success-bg-subtle text-success-text ring-success-border",
    filled: "bg-success-solid text-success-on-solid",
    subtle: "bg-success-bg-subtle/60 text-success-text",
  },
  warning: {
    outline: "bg-warning-bg-subtle text-warning-text ring-warning-border",
    filled: "bg-warning-solid text-warning-on-solid",
    subtle: "bg-warning-bg-subtle/60 text-warning-text",
  },
  error: {
    outline: "bg-error-bg-subtle text-error-text ring-error-border",
    filled: "bg-error-solid text-error-on-solid",
    subtle: "bg-error-bg-subtle/60 text-error-text",
  },
  processing: {
    outline: "bg-processing-bg-subtle text-processing-text ring-processing-border",
    filled: "bg-processing-solid text-processing-on-solid",
    subtle: "bg-processing-bg-subtle/60 text-processing-text",
  },
  info: {
    outline: "bg-info-bg-subtle text-info-text ring-info-border",
    filled: "bg-info-solid text-info-on-solid",
    subtle: "bg-info-bg-subtle/60 text-info-text",
  },
  dispute: {
    outline: "bg-dispute-bg-subtle text-dispute-text ring-dispute-border",
    filled: "bg-dispute-solid text-dispute-on-solid",
    subtle: "bg-dispute-bg-subtle/60 text-dispute-text",
  },
  gain: {
    outline: "bg-gain-bg-subtle text-gain-text ring-gain-border",
    filled: "bg-gain-solid text-gain-on-solid",
    subtle: "bg-gain-bg-subtle/60 text-gain-text",
  },
  loss: {
    outline: "bg-loss-bg-subtle text-loss-text ring-loss-border",
    filled: "bg-loss-solid text-loss-on-solid",
    subtle: "bg-loss-bg-subtle/60 text-loss-text",
  },
} as const;

type Tone = keyof typeof TONES;
type Emphasis = "outline" | "filled" | "subtle";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-pill leading-snug font-medium whitespace-nowrap tabular-nums [&>svg]:pointer-events-none [&>svg]:shrink-0",
  {
    variants: {
      size: {
        xs: "min-h-5 px-2 text-12 [&>svg]:size-glyph-xs",
        sm: "min-h-6 px-2 text-12 [&>svg]:size-glyph-xs",
        md: "min-h-7 px-3 text-13 [&>svg]:size-glyph-md",
        lg: "min-h-8 px-3 text-14 [&>svg]:size-glyph-sm",
      },
    },
    defaultVariants: { size: "md" },
  }
);

const EDGE: Record<Emphasis, string> = {
  outline: "ring-1 ring-inset edge-surface",
  filled: "edge-solid",
  subtle: "",
};

type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    tone?: Tone;
    variant?: Emphasis;
    // picks the shared label and tone for a transaction state
    status?: TransactionStatus;
    // a change in value: the arrow follows the sign, the label keeps it
    movement?: "gain" | "loss";
    icon?: React.ReactNode;
    motion?: "live" | "processing";
    asChild?: boolean;
  };

function Badge({
  tone,
  variant = "outline",
  size,
  status,
  movement,
  icon,
  motion,
  asChild = false,
  className,
  children,
  ...props
}: BadgeProps) {
  const preset = status ? TRANSACTION_STATES[status] : null;
  const resolvedTone: Tone = movement ?? tone ?? preset?.tone ?? "neutral";
  const Comp = asChild ? Slot.Root : "span";

  const glyph =
    motion === "live" ? (
      <span aria-hidden className="size-1.5 rounded-pill bg-current motion-safe:animate-live-dot" />
    ) : motion === "processing" ? (
      <RefreshCwIcon aria-hidden className="motion-safe:animate-spin" />
    ) : movement === "gain" ? (
      <ArrowUpRightIcon aria-hidden />
    ) : movement === "loss" ? (
      <ArrowDownRightIcon aria-hidden />
    ) : (
      icon
    );

  return (
    <Comp
      data-slot="badge"
      data-tone={resolvedTone}
      className={cn(
        badgeVariants({ size }),
        TONES[resolvedTone][variant],
        EDGE[variant],
        className
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {glyph}
          {children ?? preset?.label}
        </>
      )}
    </Comp>
  );
}

export { Badge };
