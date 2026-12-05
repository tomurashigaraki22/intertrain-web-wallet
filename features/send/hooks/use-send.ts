"use client";

import { useQuery } from "@tanstack/react-query";
import { useDeferredValue } from "react";
import { sendApi } from "../api";
import type { Network, Token } from "../api/chains";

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

export function useWalletQuote(token: Token["symbol"] | null, network: Network["id"] | null) {
  return useQuery({
    queryKey: ["send", "wallet-quote", token, network],
    queryFn: () => sendApi.getWalletQuote(token ?? "USDT", network ?? "base"),
    enabled: token !== null && network !== null,
    staleTime: 20_000,
  });
}
