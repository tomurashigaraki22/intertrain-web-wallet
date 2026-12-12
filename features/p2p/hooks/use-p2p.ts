"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { p2pApi } from "../api";
import type { BankInput, Order, OrderInput, P2pProfile, Rating, Side } from "../api/schema";

const ACTIVE = new Set<Order["status"]>([
  "awaiting-escrow",
  "awaiting-payment",
  "paid",
  "payment-sent",
]);

export function useP2pProfile() {
  return useQuery({ queryKey: ["p2p", "profile"], queryFn: () => p2pApi.getProfile() });
}

export function useBanks(enabled: boolean) {
  return useQuery({ queryKey: ["p2p", "banks"], queryFn: () => p2pApi.getBanks(), enabled });
}

export function useSaveEspeesWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (wallet: string) => p2pApi.saveEspeesWallet(wallet),
    onSuccess: (profile) => queryClient.setQueryData(["p2p", "profile"], profile),
  });
}

export function useSaveBank() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BankInput) => p2pApi.saveBank(input),
    onSuccess: (bank) =>
      queryClient.setQueryData<P2pProfile>(["p2p", "profile"], (profile) => ({
        espeesWallet: profile?.espeesWallet ?? null,
        bank,
      })),
  });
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

// an open order polls, so the other side's moves show up without a refresh; while a seller's
// Espees are being locked it asks Espees about the payment instead
export function useOrder(id: string | null) {
  return useQuery({
    queryKey: ["p2p", "order", id],
    queryFn: async () => {
      const order = await p2pApi.getOrder(id ?? "");
      return order.status === "awaiting-escrow" && order.side === "sell"
        ? p2pApi.checkDeposit(order.id)
        : order;
    },
    enabled: id !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "awaiting-escrow") return 4_000;
      return status && ACTIVE.has(status) ? 1_500 : false;
    },
  });
}

function useOrderMutation<T>(run: (input: T) => Promise<Order>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (order) => {
      queryClient.setQueryData(["p2p", "order", order.id], order);
      void queryClient.invalidateQueries({ queryKey: ["p2p", "orders"] });
    },
  });
}

export const useCreateOrder = () =>
  useOrderMutation((input: OrderInput) => p2pApi.createOrder(input));
export const useCheckDeposit = () => useOrderMutation((id: string) => p2pApi.checkDeposit(id));
export const useNewPayLink = () => useOrderMutation((id: string) => p2pApi.newPayLink(id));
export const useMarkPaid = () => useOrderMutation((id: string) => p2pApi.markPaid(id));
export const useRelease = () => useOrderMutation((id: string) => p2pApi.release(id));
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
