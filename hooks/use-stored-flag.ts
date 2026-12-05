import { useCallback, useSyncExternalStore } from "react";

const EVENT = "kash:stored-flag";
const memory = new Map<string, boolean>();

function read(key: string) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return memory.get(key) ?? false;
  }
}

function write(key: string, isOn: boolean) {
  try {
    if (isOn) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    memory.set(key, isOn);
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

// a per-device preference; when storage is blocked it lasts until the page reloads
export function useStoredFlag(key: string) {
  const isOn = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => false
  );

  const setOn = useCallback(
    (next: boolean) => {
      write(key, next);
      window.dispatchEvent(new Event(EVENT));
    },
    [key]
  );

  return { isOn, setOn };
}
