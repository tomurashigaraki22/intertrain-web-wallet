"use client";

import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue } from "react";
import { sendApi } from "../api";

export function usePeopleSearch(query: string) {
  const deferred = useDeferredValue(query.trim().replace(/^@/, ""));
  const search = useQuery({
    queryKey: ["send", "people", deferred.toLowerCase()],
    queryFn: () => sendApi.findPeople(deferred),
    enabled: deferred.length > 0,
    staleTime: 30_000,
  });
  return { ...search, term: deferred, isSettled: deferred === query.trim().replace(/^@/, "") };
}

export function useTags() {
  return useQuery({ queryKey: ["send", "tags"], queryFn: () => sendApi.getTags() });
}

export function useAddTag() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: sendApi.addTag,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["send", "tags"] }),
  });
}

export function useRemoveTag() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: sendApi.removeTag,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["send", "tags"] }),
  });
}

export function useWalletNetworks() {
  return useQuery({
    queryKey: ["send", "wallet-networks"],
    queryFn: () => sendApi.getWalletNetworks(),
    staleTime: 5 * 60_000,
  });
}

export function useWalletPrice(target: { chainId: number; token: string } | null) {
  return useQuery({
    queryKey: ["send", "wallet-price", target?.chainId, target?.token],
    queryFn: target ? () => sendApi.getWalletPrice(target.chainId, target.token) : skipToken,
    staleTime: 30_000,
  });
}
