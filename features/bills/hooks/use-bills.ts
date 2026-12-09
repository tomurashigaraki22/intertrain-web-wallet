import { useQuery } from "@tanstack/react-query";
import { billsApi } from "../api";
import type { Network } from "../api/schema";

export function useRecentNumbers() {
  return useQuery({
    queryKey: ["bills", "recent-numbers"],
    queryFn: () => billsApi.getRecentNumbers(),
  });
}

export function useDataPlans(network: Network | null) {
  return useQuery({
    queryKey: ["bills", "data-plans", network],
    queryFn: () => billsApi.getDataPlans(network ?? "mtn"),
    enabled: network !== null,
  });
}

export function useAirtimeBill(network: Network | null) {
  return useQuery({
    queryKey: ["bills", "airtime-bill", network],
    queryFn: () => billsApi.getAirtimeBill(network ?? "mtn"),
    enabled: network !== null,
    staleTime: 10 * 60_000,
  });
}
