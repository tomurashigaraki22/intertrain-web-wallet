"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cardsApi } from "../api";
import type { CardAction, LiveCardAccount } from "../api/schema";

const cardQuery = queryOptions({
  queryKey: ["card"],
  queryFn: () => cardsApi.getCardAccount(),
});

export function useCardAccount() {
  return useQuery(cardQuery);
}

export function useCardAction(account: LiveCardAccount) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: CardAction) => cardsApi.runCardAction(action, account),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cardQuery.queryKey }),
  });
}

export function useTopUpCard(account: LiveCardAccount) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (amountMicro: bigint) => cardsApi.topUpCard(amountMicro, account),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cardQuery.queryKey }),
  });
}
