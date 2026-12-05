"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Approval } from "@/hooks/use-approve";
import { paymentsApi } from "../api";
import type { PaymentRequest, Quote } from "../api/schema";

// bigint can't go in a query key, so the key spells the amount out
const quoteKey = (request: PaymentRequest) => [
  "quote",
  request.kind,
  request.title,
  request.detail,
  request.amount.unit,
  String(request.amount.value),
];

export function useQuote(request: PaymentRequest) {
  return useQuery({
    queryKey: quoteKey(request),
    queryFn: () => paymentsApi.getQuote(request),
    staleTime: 25_000,
    gcTime: 0,
  });
}

export function usePay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      request,
      quote,
      approval,
    }: {
      request: PaymentRequest;
      quote: Quote;
      approval: Approval;
    }) => paymentsApi.pay(request, quote, approval),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["balances"] });
      void queryClient.invalidateQueries({ queryKey: ["activity"] });
    },
  });
}
