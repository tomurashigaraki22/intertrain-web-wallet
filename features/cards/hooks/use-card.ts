"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Approval } from "@/hooks/use-approve";
import { cardsApi } from "../api";
import type { Card, CardSetting, NewCard } from "../api/schema";

const cardQuery = queryOptions({ queryKey: ["card"], queryFn: () => cardsApi.getCard() });

export function useCard() {
  return useQuery(cardQuery);
}

export function useCardTransactions(isEnabled: boolean) {
  return useQuery({
    queryKey: ["card", "transactions"],
    queryFn: () => cardsApi.getCardTransactions(),
    enabled: isEnabled,
  });
}

function useCardMutation<T>(run: (input: T) => Promise<Card>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (card) => queryClient.setQueryData(cardQuery.queryKey, card),
  });
}

export const useIssueCard = () => useCardMutation((input: NewCard) => cardsApi.issueCard(input));
export const useSetFrozen = () =>
  useCardMutation((isFrozen: boolean) => cardsApi.setFrozen(isFrozen));
export const useSetLimit = () =>
  useCardMutation(({ limit, approval }: { limit: bigint; approval: Approval }) =>
    cardsApi.setLimit(limit, approval)
  );
export const useSetSetting = () =>
  useCardMutation(({ setting, isOn }: { setting: CardSetting; isOn: boolean }) =>
    cardsApi.setSetting(setting, isOn)
  );

export function useRevealDetails() {
  return useMutation({ mutationFn: (approval: Approval) => cardsApi.revealDetails(approval) });
}
