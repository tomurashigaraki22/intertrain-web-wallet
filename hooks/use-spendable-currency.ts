"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isCurrencyCode, type CurrencyCode } from "@/lib/currency";

// what Spend can be shown in: dollars by default, or local money
export const SPENDABLE_CURRENCIES: CurrencyCode[] = ["USD", "NGN", "KES", "GHS", "ZAR"];

// a new key: phones that saved naira back when it was the only choice start in dollars once
const KEY = "kash.spend-shown-in";
const OLD_KEY = "kash.spendable-currency";
const EVENT = "kash:spendable-currency";
const FALLBACK: CurrencyCode = "USD";
let memory: CurrencyCode = FALLBACK;

function read(): CurrencyCode {
  try {
    localStorage.removeItem(OLD_KEY);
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

// the local money Spend holds and Cash out lands in; separate from the display currency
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
