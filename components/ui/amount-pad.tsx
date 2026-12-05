"use client";

import { BackspaceIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

type AmountPadProps = {
  // a leading sign such as ₦, or a trailing unit such as Kash for amounts that are a quantity
  symbol?: string;
  unit?: string;
  // what has been typed: digits and at most one dot
  value: string;
  onChange: (value: string) => void;
  decimals?: number;
  maxDigits?: number;
  presets?: { label: string; value: string }[];
  // a line under the amount: the balance, a conversion, or the error
  hint?: ReactNode;
  error?: string | null;
};

function group(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// the big amount and the keypad that fills it, as banking apps do; a hardware keyboard works too
export function AmountPad({
  symbol = "",
  unit,
  value,
  onChange,
  decimals = 2,
  maxDigits = 9,
  presets = [],
  hint,
  error,
}: AmountPadProps) {
  const reduced = useReducedMotion() ?? false;
  const [whole = "", fraction] = value.split(".");

  const press = (key: string) => {
    if (key === ".") {
      if (decimals === 0 || value.includes(".")) return;
      onChange(value ? `${value}.` : "0.");
      return;
    }
    if (fraction !== undefined && fraction.length >= decimals) return;
    if (fraction === undefined && whole.length >= maxDigits) return;
    onChange(value === "0" ? key : value + key);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
        return;
      if (/^\d$/.test(event.key) || event.key === ".") press(event.key);
      if (event.key === "Backspace") onChange(value.slice(0, -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const isEmpty = value === "";
  const length = whole.length + (fraction?.length ?? 0);
  const size =
    length > 7 ? "text-40" : length > 5 ? "text-48 short:text-40" : "text-60 short:text-48";

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4 short:gap-1.5 short:py-0">
        <motion.p
          key={error ? `e-${value}` : "ok"}
          animate={error && !reduced ? { x: [0, -8, 7, -4, 2, 0] } : undefined}
          transition={{ duration: 0.35 }}
          aria-live="polite"
          aria-label={`${symbol}${isEmpty ? "0" : value}${unit ? ` ${unit}` : ""}`}
          className={cn(
            "flex items-start font-sans leading-none tracking-tighter tabular-nums",
            error ? "text-error-text" : isEmpty ? "text-fg-muted" : "text-fg"
          )}
        >
          {symbol && (
            <span className="mt-1.5 mr-1 text-24 font-normal text-fg-muted">{symbol}</span>
          )}
          <span className={cn("font-light transition-[font-size] duration-fast", size)}>
            {isEmpty ? "0" : group(whole || "0")}
          </span>
          {fraction !== undefined && (
            <span className={cn("font-light text-fg-muted", size)}>.{fraction}</span>
          )}
          {unit && <span className="mt-1.5 ml-2 text-24 font-normal text-fg-muted">{unit}</span>}
        </motion.p>
        <div className="min-h-6 text-center type-body-sm">
          {error ? <span className="text-error-text">{error}</span> : hint}
        </div>
        {presets.length > 0 && (
          <div className="grid w-full max-w-80 grid-cols-3 gap-2 pt-1 short:pt-0">
            {presets.map((preset) => (
              <button
                key={preset.value}
                type="button"
                aria-pressed={preset.value === value}
                onClick={() => onChange(preset.value)}
                className={cn(
                  "press h-9 cursor-pointer rounded-pill px-3.5 type-label-sm tabular-nums transition-[background-color,color,scale]",
                  preset.value === value
                    ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
                    : "bg-surface-hover text-fg hover:bg-surface-strong"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mx-auto grid w-full max-w-80 grid-cols-3 gap-x-4 gap-y-1 short:gap-y-0">
        {KEYS.map((key) => (
          <Key key={key} onPress={() => press(key)}>
            {key}
          </Key>
        ))}
        {decimals > 0 ? (
          <Key onPress={() => press(".")} label="Decimal point">
            .
          </Key>
        ) : (
          <span />
        )}
        <Key onPress={() => press("0")}>0</Key>
        <Key onPress={() => onChange(value.slice(0, -1))} label="Delete" disabled={isEmpty}>
          <BackspaceIcon aria-hidden className="size-icon-md" />
        </Key>
      </div>
    </div>
  );
}

function Key({
  children,
  onPress,
  label,
  disabled,
}: {
  children: ReactNode;
  onPress: () => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onPress}
      className="press grid h-14 cursor-pointer place-items-center short:h-11 rounded-pill font-sans text-24 font-normal text-fg tabular-nums transition-[background-color,scale] hover:bg-surface-hover active:bg-surface-strong disabled:cursor-default disabled:opacity-disabled"
    >
      {children}
    </button>
  );
}
