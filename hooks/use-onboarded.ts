import { useStoredFlag } from "./use-stored-flag";

export function useOnboarded() {
  const { isOn, setOn } = useStoredFlag("kash.onboarded");
  return { isOnboarded: isOn, setOnboarded: setOn };
}
