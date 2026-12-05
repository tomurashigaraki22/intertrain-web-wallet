"use client";

import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const HOLD_MS = 1_200;

// press and hold to confirm something hard to undo; letting go early drains the fill.
// After Kokonut UI's hold-button, rebuilt with our tokens and motion. Keyboard: hold Enter or Space.
export function HoldButton({
  children,
  onConfirm,
  tone = "danger",
  icon,
  className,
}: {
  children: ReactNode;
  onConfirm: () => void;
  tone?: "danger" | "brand";
  icon?: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion() ?? false;
  const progress = useMotionValue(0);
  const run = useRef<ReturnType<typeof animate> | null>(null);
  const isDone = useRef(false);

  const start = () => {
    if (isDone.current) return;
    run.current?.stop();
    run.current = animate(progress, 1, {
      duration: ((1 - progress.get()) * HOLD_MS) / 1000,
      ease: "linear",
      onComplete: () => {
        isDone.current = true;
        if (!reduced) navigator.vibrate?.(20);
        onConfirm();
      },
    });
  };
  const stop = () => {
    if (isDone.current) return;
    run.current?.stop();
    run.current = animate(progress, 0, { duration: 0.25, ease: "easeOut" });
  };

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(event) => {
        if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
          event.preventDefault();
          start();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === "Enter" || event.key === " ") stop();
      }}
      onContextMenu={(event) => event.preventDefault()}
      className={cn(
        "relative flex h-control-xl w-full cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-pill fs-18 font-medium tracking-button select-none touch-none [-webkit-touch-callout:none]",
        tone === "danger"
          ? "bg-error-bg-subtle text-error-text ring-1 ring-error-border ring-inset"
          : "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset",
        className
      )}
    >
      <motion.span
        aria-hidden
        className={cn(
          "absolute inset-0 origin-left",
          tone === "danger" ? "bg-error-solid/20" : "bg-brand-solid/30"
        )}
        style={{ scaleX: progress }}
      />
      <span className="relative flex items-center gap-2.5 [&_svg]:size-icon-sm">
        {icon}
        {children}
      </span>
    </button>
  );
}
