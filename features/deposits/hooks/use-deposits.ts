"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue } from "react";
import { depositsApi } from "../api";
import type { DepositNetwork, DepositToken, OnrampQuote } from "../api/schema";

export function useDepositAccount(isEnabled: boolean) {
  return useQuery({
    queryKey: ["deposits", "account"],
    queryFn: () => depositsApi.getDepositAccount(),
    enabled: isEnabled,
    staleTime: Infinity,
  });
}

// follows the typed amount without asking on every keypress
export function useOnrampQuote(kobo: bigint) {
  const deferred = useDeferredValue(kobo);
  return useQuery({
    queryKey: ["deposits", "onramp-quote", String(deferred)],
    queryFn: () => depositsApi.getOnrampQuote(deferred),
    enabled: deferred > 0n,
    staleTime: 25_000,
    placeholderData: (previous) => previous,
  });
}

export function useReportBankTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (quote: OnrampQuote) => depositsApi.reportBankTransfer(quote),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["activity"] }),
  });
}

export function useDepositAddress(
  token: DepositToken | null,
  network: DepositNetwork["id"] | null
) {
  return useQuery({
    queryKey: ["deposits", "address", token, network],
    queryFn: () => depositsApi.getDepositAddress(token ?? "USDT", network ?? "base"),
    enabled: token !== null && network !== null,
    staleTime: Infinity,
  });
}
