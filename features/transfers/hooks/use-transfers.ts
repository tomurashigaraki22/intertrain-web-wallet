"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { transfersApi } from "../api";
import { ACCOUNT_NUMBER, type Recipient } from "../api/schema";

export function useBanks() {
  return useQuery({
    queryKey: ["transfers", "banks"],
    queryFn: () => transfersApi.getBanks(),
    staleTime: Infinity,
  });
}

export function useRecipients() {
  return useQuery({
    queryKey: ["transfers", "recipients"],
    queryFn: () => transfersApi.getRecipients(),
  });
}

// looks the name up as soon as there are ten digits and a bank
export function useResolveAccount(accountNumber: string, bankId: Recipient["bankId"] | null) {
  return useQuery({
    queryKey: ["transfers", "resolve", bankId, accountNumber],
    queryFn: () => transfersApi.resolveAccount({ accountNumber, bankId: bankId ?? "phoenix" }),
    enabled: bankId !== null && ACCOUNT_NUMBER.test(accountNumber),
    retry: false,
    staleTime: 60_000,
  });
}

export function useSaveRecipient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<Recipient, "id">) => transfersApi.saveRecipient(input),
    onSuccess: (recipients) => queryClient.setQueryData(["transfers", "recipients"], recipients),
  });
}
