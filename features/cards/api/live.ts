import { notConnected } from "@/api/not-connected";
import type { Approval } from "@/hooks/use-approve";
import type { Card, CardSecrets, CardSetting, CardTransaction, NewCard } from "./schema";

export const getCard = (): Promise<Card | null> => notConnected("Your Kash Card");
export const issueCard = (_input: NewCard): Promise<Card> => notConnected("Getting a card");
export const setFrozen = (_isFrozen: boolean): Promise<Card> => notConnected("Freezing your card");
export const setLimit = (_limit: bigint, _approval: Approval | null): Promise<Card> =>
  notConnected("Card limits");
export const setSetting = (_setting: CardSetting, _isOn: boolean): Promise<Card> =>
  notConnected("Card settings");
export const revealDetails = (_approval: Approval | null): Promise<CardSecrets> =>
  notConnected("Card details");
export const getCardTransactions = (): Promise<CardTransaction[]> => notConnected("Card activity");
export const removeCard = (): Promise<null> => notConnected("Removing your card");
