"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useDeferredValue, useState } from "react";
import { depositsApi } from "../api";
import {
  ONRAMP_MIN_KOBO,
  SPEND_DEPOSIT_MIN_KOBO,
  type CardCharge,
  type CardDeposit,
  type CardStep,
  type GiftRequest,
} from "../api/schema";

// follows the typed amount without asking on every keypress; the server refuses amounts under the minimum
export function useOnrampQuote(kobo: bigint) {
  const deferred = useDeferredValue(kobo);
  return useQuery({
    queryKey: ["deposits", "onramp-quote", String(deferred)],
    queryFn: () => depositsApi.getOnrampQuote(deferred),
    enabled: deferred >= ONRAMP_MIN_KOBO,
    staleTime: 25_000,
    placeholderData: (previous) => previous,
  });
}

// the Kash price of a dollar (Onswitch rate plus our markup), read from a quote for a fixed amount
const RATE_PROBE_KOBO = 1_000_000n;

export function useDollarRate(isOn: boolean) {
  return useQuery({
    queryKey: ["deposits", "dollar-rate"],
    queryFn: async () => (await depositsApi.getOnrampQuote(RATE_PROBE_KOBO)).rate,
    enabled: isOn,
    staleTime: 25_000,
  });
}

export function useCardQuote(kobo: bigint) {
  const deferred = useDeferredValue(kobo);
  return useQuery({
    queryKey: ["deposits", "card-quote", String(deferred)],
    queryFn: () => depositsApi.getCardQuote(deferred),
    enabled: deferred >= SPEND_DEPOSIT_MIN_KOBO,
    staleTime: 25_000,
    placeholderData: (previous) => previous,
  });
}

// card details must not sit in a mutation cache, so these calls skip useMutation; errors reach the caller
export function useCardCharge() {
  const queryClient = useQueryClient();
  const [isPending, setIsPending] = useState(false);
  const run = useCallback(
    async (call: () => Promise<CardStep>) => {
      setIsPending(true);
      try {
        const step = await call();
        if (step.next === "done") {
          void queryClient.invalidateQueries({ queryKey: ["balances"] });
          void queryClient.invalidateQueries({ queryKey: ["activity"] });
        }
        return step;
      } finally {
        setIsPending(false);
      }
    },
    [queryClient]
  );
  return {
    isPending,
    start: (charge: CardCharge) => run(() => depositsApi.startCardCharge(charge)),
    submitPin: (depositId: string, pin: string) =>
      run(() => depositsApi.submitCardPin(depositId, pin)),
    submitOtp: (depositId: string, otp: string) =>
      run(() => depositsApi.submitCardOtp(depositId, otp)),
  };
}

// follows the deposit until the money lands, then refreshes balances and activity
export function useCardDeposit(depositId: string | null, initial?: CardDeposit) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["deposits", "card", depositId],
    queryFn: async () => {
      const deposit = await depositsApi.getCardDeposit(depositId ?? "");
      if (deposit.state === "delivered") {
        void queryClient.invalidateQueries({ queryKey: ["balances"] });
        void queryClient.invalidateQueries({ queryKey: ["activity"] });
      }
      return deposit;
    },
    enabled: depositId !== null,
    initialData: initial,
    refetchInterval: (query) => (query.state.data?.state === "charging" ? 3_000 : false),
  });
}

export function useCreateGift() {
  return useMutation({ mutationFn: (request: GiftRequest) => depositsApi.createGift(request) });
}

export function useMarkGiftPaid() {
  return useMutation({ mutationFn: (giftId: string) => depositsApi.markGiftPaid(giftId) });
}
