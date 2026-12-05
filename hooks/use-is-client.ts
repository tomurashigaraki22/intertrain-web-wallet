import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// false while the static html hydrates, true after, so client-only values never cause a mismatch
export function useIsClient() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
