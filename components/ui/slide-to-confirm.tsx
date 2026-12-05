"use client";

import { ArrowRightIcon, CheckIcon } from "@worldstreet/icons";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const THUMB = 48;
const PAD = 4;

// drag the thumb across to confirm; Enter or Space on the thumb does the same for keyboards.
// Give it a new key to reset it, for example after the approval is cancelled.
// After Kokonut UI's slide-to-confirm, rebuilt with our tokens, icons and motion.
export function SlideToConfirm({
  label,
  onConfirm,
  disabled,
  className,
}: {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion() ?? false;
  const track = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const x = useMotionValue(0);
  const fill = useTransform(x, (value) => value + THUMB + PAD);
  const hint = useTransform(x, [0, Math.max(max * 0.6, 1)], [1, 0]);

  useEffect(() => {
    const measure = () => setMax((track.current?.clientWidth ?? 0) - THUMB - PAD * 2);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const confirm = () => {
    if (disabled || isDone) return;
    setIsDone(true);
    animate(x, max, reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 });
    onConfirm();
  };

  return (
    <div
      ref={track}
      className={cn(
        "relative flex h-control-xl w-full items-center overflow-hidden rounded-pill bg-brand-bg-subtle p-1 ring-1 ring-brand-border ring-inset select-none",
        disabled && "opacity-disabled",
        className
      )}
    >
      <motion.span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-pill bg-brand-solid/25"
        style={{ width: fill }}
      />
      <motion.span
        aria-hidden
        style={{ opacity: hint }}
        className="pointer-events-none absolute inset-0 grid place-items-center pl-12 type-label text-brand-text"
      >
        {isDone ? "" : label}
      </motion.span>
      <motion.button
        type="button"
        aria-label={label}
        disabled={disabled}
        drag={disabled || isDone ? false : "x"}
        dragConstraints={{ left: 0, right: max }}
        dragElastic={0}
        dragMomentum={false}
        style={{ x }}
        onDragEnd={() => {
          if (x.get() > max * 0.82) confirm();
          else animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            confirm();
          }
        }}
        className="relative z-1 grid size-12 shrink-0 cursor-grab place-items-center rounded-pill bg-brand-solid text-brand-on-solid shadow-raised edge-solid active:cursor-grabbing disabled:cursor-default"
      >
        {isDone ? (
          <CheckIcon aria-hidden className="size-icon-sm" />
        ) : (
          <ArrowRightIcon aria-hidden className="size-icon-sm" />
        )}
      </motion.button>
    </div>
  );
}
