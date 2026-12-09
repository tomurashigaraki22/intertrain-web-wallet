"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { businessApi } from "../api";
import type { BusinessChange, TillChange } from "../api/schema";

const listQuery = queryOptions({
  queryKey: ["business"],
  queryFn: () => businessApi.getBusinesses(),
});
const oneQuery = (id: string) =>
  queryOptions({
    queryKey: ["business", id],
    queryFn: () => businessApi.getBusiness(id),
    enabled: id !== "",
  });

export function useBusinesses() {
  return useQuery(listQuery);
}

export function useBusiness(id: string) {
  return useQuery(oneQuery(id));
}

function useRefresh() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: listQuery.queryKey });
}

export function useRegisterBusiness() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: businessApi.registerBusiness, onSuccess: refresh });
}

export function useUpdateBusiness(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (change: BusinessChange) => businessApi.updateBusiness(id, change),
    onSuccess: refresh,
  });
}

export function useAddTill(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (label: string) => businessApi.addTill(id, label),
    onSuccess: refresh,
  });
}

export function useNewPairCode() {
  return useMutation({ mutationFn: (tillId: string) => businessApi.newPairCode(tillId) });
}

export function useUpdateTill() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ tillId, change }: { tillId: string; change: TillChange }) =>
      businessApi.updateTill(tillId, change),
    onSuccess: refresh,
  });
}

export function useWithdrawBusiness(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (amount: string) => businessApi.withdrawBusiness(id, amount),
    onSuccess: refresh,
  });
}

export function usePairTill() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: businessApi.pairTill, onSuccess: refresh });
}

export function useCharge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: businessApi.charge,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["business"] }),
  });
}
