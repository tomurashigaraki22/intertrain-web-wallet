"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import { vaultApi } from "../api";
import { AUTO_LOCK_MS, idleDecision } from "./idle";
import { USERNAME_RULE, type NewWallet, type RestoredWallet, type VaultState } from "../api/schema";

const vaultQuery = queryOptions({
  queryKey: ["vault"],
  queryFn: () => vaultApi.getVaultState(),
  staleTime: Infinity,
});

export function useVault() {
  return useQuery(vaultQuery);
}

function useVaultMutation<T>(run: (input: T) => Promise<VaultState>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (state) => queryClient.setQueryData(vaultQuery.queryKey, state),
  });
}

export const useCreateWallet = () =>
  useVaultMutation((input: NewWallet) => vaultApi.createWallet(input));
export const useRestoreWallet = () =>
  useVaultMutation((input: RestoredWallet) => vaultApi.restoreWallet(input));
export const useFindWallet = () =>
  useMutation({ mutationFn: (phrase: string) => vaultApi.findWallet(phrase) });
export const useUnlockWithPin = () =>
  useVaultMutation((pin: string) => vaultApi.unlockWithPin(pin));
export const useUnlockWithPasskey = () => useVaultMutation(() => vaultApi.unlockWithPasskey());
export const useConfirmBackup = () => useVaultMutation(() => vaultApi.confirmBackup());
export const useSetPasskey = () => useVaultMutation((isOn: boolean) => vaultApi.setPasskey(isOn));
export const useLock = () => useVaultMutation(() => vaultApi.lock());
export const useForgetWallet = () => useVaultMutation(() => vaultApi.forgetWallet());
export const useChangePin = () =>
  useVaultMutation(({ current, next }: { current: string; next: string }) =>
    vaultApi.changePin(current, next)
  );

export const useApproveWithPin = () =>
  useMutation({ mutationFn: (pin: string) => vaultApi.approveWithPin(pin) });
export const useApproveWithPasskey = () =>
  useMutation({ mutationFn: () => vaultApi.approveWithPasskey() });

export function useEnablePasskey() {
  return useMutation({ mutationFn: () => vaultApi.enablePasskey() });
}

export function useRecoveryPhrase(isEnabled: boolean) {
  return useQuery({
    queryKey: ["vault", "phrase"],
    queryFn: () => vaultApi.getRecoveryPhrase(),
    enabled: isEnabled,
    staleTime: 0,
    gcTime: 0,
  });
}

export function useUsernameCheck(username: string) {
  const deferred = useDeferredValue(username);
  const isWellFormed = USERNAME_RULE.test(deferred);
  const check = useQuery({
    queryKey: ["vault", "username", deferred],
    queryFn: () => vaultApi.checkUsername(deferred),
    enabled: isWellFormed,
  });
  return { ...check, isWellFormed, isSettled: deferred === username };
}

export const isValidPhrase = (phrase: string) => vaultApi.isValidPhrase(phrase);

const ACTIVITY = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

// locks after five minutes without a tap, key or scroll, or five minutes in the background;
// returns the seconds left while the "Still there?" warning should show
export function useAutoLock() {
  const queryClient = useQueryClient();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const lastActive = useRef(0);

  const stillHere = useCallback(() => {
    lastActive.current = Date.now();
    setSecondsLeft(null);
  }, []);

  useEffect(() => {
    lastActive.current = Date.now();
    let hiddenAt: number | null = null;
    const lockNow = () => {
      setSecondsLeft(null);
      void vaultApi.lock().then((state) => queryClient.setQueryData(vaultQuery.queryKey, state));
    };
    const onActivity = () => {
      lastActive.current = Date.now();
      setSecondsLeft((current) => (current === null ? current : null));
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > AUTO_LOCK_MS) lockNow();
      hiddenAt = null;
    };
    const timer = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      const decision = idleDecision(Date.now() - lastActive.current);
      if (decision.action === "lock") lockNow();
      else setSecondsLeft(decision.action === "warn" ? decision.secondsLeft : null);
    }, 1_000);

    for (const event of ACTIVITY) window.addEventListener(event, onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      for (const event of ACTIVITY) window.removeEventListener(event, onActivity);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [queryClient]);

  return { secondsLeft, stillHere };
}
