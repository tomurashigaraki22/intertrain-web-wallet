"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isCurrencyCode, type CurrencyCode } from "@/lib/currency";

// the markets where Spendable is held in local money
export const SPENDABLE_CURRENCIES: CurrencyCode[] = ["NGN", "KES", "GHS", "ZAR"];

const KEY = "kash.spendable-currency";
const EVENT = "kash:spendable-currency";
const FALLBACK: CurrencyCode = "NGN";
let memory: CurrencyCode = FALLBACK;

function read(): CurrencyCode {
  try {
    const stored = localStorage.getItem(KEY);
    return isCurrencyCode(stored) && SPENDABLE_CURRENCIES.includes(stored) ? stored : FALLBACK;
  } catch {
    return memory;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// the local money Spendable holds and Cash out lands in; separate from the display currency
export function useSpendableCurrency() {
  const currency = useSyncExternalStore(subscribe, read, () => FALLBACK);

  const setCurrency = useCallback((next: CurrencyCode) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      memory = next;
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { currency, setCurrency };
}
