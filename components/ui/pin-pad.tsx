"use client";

import { BackspaceIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

type PinPadProps = {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  label: string;
  isBusy?: boolean;
  extraKey?: ReactNode;
};

// the on-screen keypad Nigerian banking apps use; a hardware keyboard works too
export function PinPad({
  length = 4,
  value,
  onChange,
  error,
  label,
  isBusy,
  extraKey,
}: PinPadProps) {
  const reduced = useReducedMotion() ?? false;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isBusy) return;
      if (/^\d$/.test(event.key) && value.length < length) onChange(value + event.key);
      if (event.key === "Backspace") onChange(value.slice(0, -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [value, length, onChange, isBusy]);

  const press = (digit: string) => {
    if (!isBusy && value.length < length) onChange(value + digit);
  };

  return (
    <div className="flex w-full flex-col items-center gap-8 short:gap-4">
      <div className="flex flex-col items-center gap-3 short:gap-2">
        <motion.div
          role="img"
          aria-label={`${label}: ${value.length} of ${length} digits entered`}
          className="flex gap-4"
          key={error ?? "ok"}
          animate={error && !reduced ? { x: [0, -10, 9, -6, 4, 0] } : undefined}
          transition={{ duration: 0.4 }}
        >
          {Array.from({ length }, (_, index) => (
            <span
              key={index}
              className={cn(
                "size-3.5 rounded-pill transition-[background-color,scale] duration-fast",
                index < value.length
                  ? error
                    ? "scale-110 bg-error-solid"
                    : "scale-110 bg-fg"
                  : "bg-surface-strong"
              )}
            />
          ))}
        </motion.div>
        <p aria-live="polite" className="min-h-5 type-body-sm text-error-text">
          {error}
        </p>
      </div>

      <div className="grid w-full max-w-72 grid-cols-3 gap-x-6 gap-y-3 short:gap-y-1.5">
        {KEYS.map((digit) => (
          <Key key={digit} onPress={() => press(digit)} disabled={isBusy}>
            {digit}
          </Key>
        ))}
        <span className="grid place-items-center">{extraKey}</span>
        <Key onPress={() => press("0")} disabled={isBusy}>
          0
        </Key>
        <Key
          onPress={() => onChange(value.slice(0, -1))}
          disabled={isBusy || !value}
          label="Delete"
        >
          <BackspaceIcon aria-hidden className="size-icon-md" />
        </Key>
      </div>
    </div>
  );
}

function Key({
  children,
  onPress,
  disabled,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onPress}
      className="press grid h-16 cursor-pointer short:h-12 place-items-center rounded-pill font-sans text-24 font-normal text-fg tabular-nums transition-[background-color,scale] hover:bg-surface-default active:bg-surface-hover disabled:cursor-default disabled:opacity-disabled"
    >
      {children}
    </button>
  );
}
