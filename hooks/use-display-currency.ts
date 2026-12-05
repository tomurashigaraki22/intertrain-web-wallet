import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_CURRENCY, isCurrencyCode, type CurrencyCode } from "@/lib/currency";

const KEY = "kash.display-currency";
const EVENT = "kash:display-currency";
let memory: CurrencyCode = DEFAULT_CURRENCY;

function read(): CurrencyCode {
  try {
    const stored = localStorage.getItem(KEY);
    return isCurrencyCode(stored) ? stored : DEFAULT_CURRENCY;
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

// the currency balances are shown in on this device; Kash itself is always dollars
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
