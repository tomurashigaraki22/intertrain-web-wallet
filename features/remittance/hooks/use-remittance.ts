"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { remittanceApi } from "../api";
import type { CorridorId, NewAbroadRecipient } from "../api/schema";

export function useCorridors() {
  return useQuery({
    queryKey: ["remittance", "corridors"],
    queryFn: () => remittanceApi.getCorridors(),
    staleTime: Infinity,
  });
}

export function useRates() {
  return useQuery({
    queryKey: ["remittance", "rates"],
    queryFn: () => remittanceApi.getRates(),
    staleTime: 60_000,
  });
}

export function useAbroadRecipients() {
  return useQuery({
    queryKey: ["remittance", "recipients"],
    queryFn: () => remittanceApi.getAbroadRecipients(),
  });
}

// keeps the last figure on screen while the next one loads, so "They get" never blinks empty
export function useAbroadQuote(corridor: CorridorId, kobo: bigint) {
  return useQuery({
    queryKey: ["remittance", "quote", corridor, kobo.toString()],
    queryFn: () => remittanceApi.getAbroadQuote({ corridor, kobo }),
    enabled: kobo > 0n,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: false,
  });
}

export function useSaveAbroadRecipient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewAbroadRecipient) => remittanceApi.saveAbroadRecipient(input),
    onSuccess: (recipients) => queryClient.setQueryData(["remittance", "recipients"], recipients),
  });
}
