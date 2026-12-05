"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Approval } from "@/hooks/use-approve";
import { p2pApi } from "../api";
import type { Order, OrderInput, Rating, Side } from "../api/schema";

const ACTIVE = new Set<Order["status"]>(["awaiting-payment", "paid", "payment-sent"]);

export function usePayoutAccount() {
  return useQuery({ queryKey: ["p2p", "payout"], queryFn: () => p2pApi.getPayoutAccount() });
}

export function useOffers(side: Side) {
  return useQuery({ queryKey: ["p2p", "offers", side], queryFn: () => p2pApi.getOffers(side) });
}

export function useOrders() {
  return useQuery({
    queryKey: ["p2p", "orders"],
    queryFn: () => p2pApi.getOrders(),
    refetchInterval: (query) =>
      query.state.data?.some((order) => ACTIVE.has(order.status)) ? 3_000 : false,
  });
}

// an open order polls, so the merchant's moves show up without a refresh
export function useOrder(id: string | null) {
  return useQuery({
    queryKey: ["p2p", "order", id],
    queryFn: () => p2pApi.getOrder(id ?? ""),
    enabled: id !== null,
    refetchInterval: (query) =>
      query.state.data && ACTIVE.has(query.state.data.status) ? 1_500 : false,
  });
}

function useOrderMutation<T>(run: (input: T) => Promise<Order>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (order) => {
      queryClient.setQueryData(["p2p", "order", order.id], order);
      void queryClient.invalidateQueries({ queryKey: ["p2p", "orders"] });
      void queryClient.invalidateQueries({ queryKey: ["balances"] });
      void queryClient.invalidateQueries({ queryKey: ["activity"] });
    },
  });
}

export const useCreateOrder = () =>
  useOrderMutation(({ input, approval }: { input: OrderInput; approval: Approval | null }) =>
    p2pApi.createOrder(input, approval)
  );
export const useMarkPaid = () => useOrderMutation((id: string) => p2pApi.markPaid(id));
export const useRelease = () =>
  useOrderMutation(({ id, approval }: { id: string; approval: Approval | null }) =>
    p2pApi.release(id, approval)
  );
export const useCancelOrder = () =>
  useOrderMutation(({ id, reason }: { id: string; reason: string }) =>
    p2pApi.cancelOrder(id, reason)
  );
export const useSendMessage = () =>
  useOrderMutation(({ id, text }: { id: string; text: string }) => p2pApi.sendMessage(id, text));
export const useRateOrder = () =>
  useOrderMutation(({ id, rating }: { id: string; rating: Rating }) =>
    p2pApi.rateOrder(id, rating)
  );
export const useOpenDispute = () =>
  useOrderMutation(({ id, reason }: { id: string; reason: string }) =>
    p2pApi.openDispute(id, reason)
  );
