import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { balancesApi } from "../api";
import type { MoveInput } from "../api/schema";

const balancesQuery = queryOptions({
  queryKey: ["balances"],
  queryFn: () => balancesApi.getBalances(),
});

export function useBalances() {
  return useQuery(balancesQuery);
}

export function useMoveBalance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: MoveInput) => balancesApi.moveBalance(input),
    onSuccess: (next) => queryClient.setQueryData(balancesQuery.queryKey, next),
  });
}
