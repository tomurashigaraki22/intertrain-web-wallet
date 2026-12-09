"use client";

import { useCallback, useState } from "react";
import {
  listSavedCards,
  removeSavedCard,
  saveCard,
  type CardOnFile,
  type SavedCard,
} from "../lib/saved-cards";

// cards saved on this phone; the static build has no storage, and the list only shows on a later step
export function useSavedCards() {
  const [cards, setCards] = useState<SavedCard[]>(() =>
    typeof window === "undefined" ? [] : listSavedCards()
  );

  const remove = useCallback((id: string) => {
    removeSavedCard(id);
    setCards(listSavedCards());
  }, []);

  const save = useCallback(async (card: CardOnFile) => {
    await saveCard(card);
    setCards(listSavedCards());
  }, []);

  return { cards, remove, save };
}
