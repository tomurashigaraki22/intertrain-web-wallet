"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

// past 15 digits a double can no longer hold every whole number exactly
const MAX_INTEGER_DIGITS = 15;

type Format = {
  symbol: string;
  symbolAfter: boolean;
  group: string;
  decimal: string;
  fraction: number;
};

function readFormat(locale: string, currency: string): Format {
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  });
  const parts = formatter.formatToParts(1234567.5);
  const find = (type: Intl.NumberFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  const types = parts.map((part) => part.type);

  return {
    symbol: find("currency") ?? currency,
    symbolAfter: types.indexOf("currency") > types.indexOf("integer"),
    group: find("group") ?? ",",
    decimal: find("decimal") ?? ".",
    fraction: formatter.resolvedOptions().maximumFractionDigits ?? 2,
  };
}

// raw is digits with an optional "." decimal point, e.g. "1234.5"
function sanitize(text: string, format: Format) {
  let whole = "";
  let fraction = "";
  let hasDecimal = false;

  for (const char of text) {
    if (char >= "0" && char <= "9") {
      if (!hasDecimal) whole += char;
      else if (fraction.length < format.fraction) fraction += char;
    } else if (char === format.decimal) {
      hasDecimal = true;
    }
  }

  whole = whole.replace(/^0+(?=\d)/, "").slice(0, MAX_INTEGER_DIGITS);
  if (!hasDecimal || format.fraction === 0) return whole;
  return `${whole || "0"}.${fraction}`;
}

function display(raw: string, format: Format) {
  const [whole, fraction] = raw.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, format.group);
  return fraction === undefined ? grouped : `${grouped}${format.decimal}${fraction}`;
}

function toRaw(value: number | null | undefined, format: Format) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "";
  return Math.abs(value).toFixed(format.fraction).replace(/\.0+$/, "");
}

function toValue(raw: string) {
  return raw === "" ? null : Number.parseFloat(raw);
}

function significantBefore(text: string, index: number, format: Format) {
  let count = 0;
  for (const char of text.slice(0, index)) {
    if ((char >= "0" && char <= "9") || char === format.decimal) count++;
  }
  return count;
}

function caretAfter(text: string, count: number, format: Format) {
  if (count === 0) return 0;
  let seen = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if ((char >= "0" && char <= "9") || char === format.decimal) seen++;
    if (seen === count) return index + 1;
  }
  return text.length;
}

type AmountInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "type" | "size"
> & {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  currency?: string;
  locale?: string;
  // a word in place of the currency sign, like a currency code, for quantities such as Kash
  unit?: string;
  size?: "md" | "xl";
};

function AmountInput({
  value,
  defaultValue,
  onValueChange,
  currency = "NGN",
  locale = "en-NG",
  unit,
  size = "md",
  className,
  style,
  onChange,
  onBlur,
  onKeyDown,
  ref,
  ...props
}: AmountInputProps) {
  const format = React.useMemo(() => {
    const base = readFormat(locale, currency);
    return unit ? { ...base, symbol: unit, symbolAfter: false } : base;
  }, [locale, currency, unit]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const pendingCaret = React.useRef<number | null>(null);

  const [raw, setRaw] = React.useState(() => toRaw(value ?? defaultValue, format));
  const [syncedValue, setSyncedValue] = React.useState(value);

  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== undefined && value !== toValue(raw)) setRaw(toRaw(value, format));
  }

  const text = display(raw, format);

  React.useLayoutEffect(() => {
    if (pendingCaret.current === null || !inputRef.current) return;
    inputRef.current.setSelectionRange(pendingCaret.current, pendingCaret.current);
    pendingCaret.current = null;
  }, [text]);

  const setRefs = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  const symbolSpace = `calc(var(--spacing-control-x) + ${format.symbol.length}ch + var(--spacing) * 2)`;

  return (
    <div
      data-slot="amount-input"
      data-size={size}
      className={cn("group/amount relative w-full", className)}
    >
      <span
        aria-hidden
        data-slot="amount-input-symbol"
        className={cn(
          "pointer-events-none absolute inset-y-0 flex items-center text-fg-muted",
          format.symbolAfter ? "right-control-x" : "left-control-x",
          size === "xl" ? "type-heading-2" : "type-body md:type-body-sm",
        )}
      >
        {format.symbol}
      </span>
      <input
        {...props}
        ref={setRefs}
        type="text"
        inputMode={format.fraction > 0 ? "decimal" : "numeric"}
        autoComplete="off"
        value={text}
        style={{
          ...(format.symbolAfter
            ? { paddingInlineEnd: symbolSpace }
            : { paddingInlineStart: symbolSpace }),
          ...style,
        }}
        className={cn(
          "w-full min-w-0 rounded-control bg-surface-hover px-control-x text-fg tabular-nums transition-colors placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled aria-invalid:bg-error-bg-subtle aria-invalid:rounded-b-none aria-invalid:border-b-2 aria-invalid:border-error-default motion-reduce:transition-none",
          size === "xl"
            ? "h-control-xl type-heading-2"
            : "h-control-md type-body md:type-body-sm",
        )}
        onKeyDown={(event) => {
          const input = event.currentTarget;
          const start = input.selectionStart ?? 0;
          const end = input.selectionEnd ?? 0;
          // step over a separator so backspace and delete remove the digit beside it
          if (start === end) {
            if (event.key === "Backspace" && start > 0 && text[start - 1] === format.group) {
              input.setSelectionRange(start - 1, start - 1);
            } else if (event.key === "Delete" && text[start] === format.group) {
              input.setSelectionRange(start + 1, start + 1);
            }
          }
          onKeyDown?.(event);
        }}
        onChange={(event) => {
          const input = event.currentTarget;
          const caret = input.selectionStart ?? input.value.length;
          const next = sanitize(input.value, format);
          const typed = significantBefore(input.value, caret, format);
          // a leading decimal point gets a 0 in front, which shifts the caret one place
          const count = next.startsWith("0.") && input.value.trimStart().startsWith(format.decimal) ? typed + 1 : typed;

          pendingCaret.current = caretAfter(display(next, format), count, format);
          setRaw(next);
          if (toValue(next) !== toValue(raw)) onValueChange?.(toValue(next));
          onChange?.(event);
        }}
        onBlur={(event) => {
          if (raw.includes(".")) {
            const [whole, fraction] = raw.split(".");
            setRaw(fraction ? `${whole}.${fraction.padEnd(format.fraction, "0")}` : whole);
          }
          onBlur?.(event);
        }}
      />
    </div>
  );
}

export { AmountInput, type AmountInputProps };
