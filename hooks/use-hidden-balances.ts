import { useStoredFlag } from "./use-stored-flag";

export function useHiddenBalances() {
  const { isOn, setOn } = useStoredFlag("kash.balances.hidden");
  return { isHidden: isOn, toggle: () => setOn(!isOn) };
}
