import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_CURRENCY,
  KASH_VALUE_CURRENCIES,
  isCurrencyCode,
  type CurrencyCode,
} from "@/lib/currency";

const KEY = "kash.display-currency";
const EVENT = "kash:display-currency";
let memory: CurrencyCode = DEFAULT_CURRENCY;

function read(): CurrencyCode {
  try {
    const stored = localStorage.getItem(KEY);
    return isCurrencyCode(stored) && KASH_VALUE_CURRENCIES.includes(stored)
      ? stored
      : DEFAULT_CURRENCY;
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

// the currency Kash's value is shown in on this device; Kash itself is shown as a quantity
export function useDisplayCurrency() {
  const currency = useSyncExternalStore(subscribe, read, () => DEFAULT_CURRENCY);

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
