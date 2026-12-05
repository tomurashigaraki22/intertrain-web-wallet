"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useEffect } from "react";
import { vaultApi } from "../api";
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

const AUTO_LOCK_MS = 5 * 60_000;

// locks the wallet when the app comes back after five minutes in the background
export function useAutoLock() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let hiddenAt: number | null = null;
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > AUTO_LOCK_MS) {
        void vaultApi.lock().then((state) => queryClient.setQueryData(vaultQuery.queryKey, state));
      }
      hiddenAt = null;
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [queryClient]);
}
