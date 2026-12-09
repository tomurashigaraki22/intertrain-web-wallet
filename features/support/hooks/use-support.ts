"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supportApi } from "../api";
import { languages, type Conversation, type Language, type NewMessage } from "../api/schema";

const LANGUAGE_KEY = "kash.support-language";

// the Language setting stores this; older or missing values mean English
function readSupportLanguage(): Language {
  try {
    const raw = localStorage.getItem(LANGUAGE_KEY) ?? "";
    const value = raw.startsWith('"') ? (JSON.parse(raw) as string) : raw;
    return (languages as readonly string[]).includes(value) ? (value as Language) : "en";
  } catch {
    return "en";
  }
}

const chatKey = ["support", "chat"] as const;

export function useConversation(firstName: string) {
  return useQuery(
    queryOptions({
      queryKey: chatKey,
      queryFn: () => supportApi.getConversation({ firstName, language: readSupportLanguage() }),
      enabled: firstName !== "",
      // a person on the desk answers in their own time, so an open chat checks for replies
      refetchInterval: 15_000,
    })
  );
}

// your message shows at once; the agent's reply replaces the list when it lands
export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewMessage) => supportApi.sendMessage(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: chatKey });
      const before = queryClient.getQueryData<Conversation>(chatKey);
      if (before) {
        queryClient.setQueryData<Conversation>(chatKey, {
          messages: [
            ...before.messages,
            {
              id: `pending-${Date.now()}`,
              from: "you",
              text: input.text.trim(),
              at: new Date().toISOString(),
              reference: input.reference?.toUpperCase(),
            },
          ],
        });
      }
      return { before };
    },
    onError: (_error, _input, context) => {
      if (context?.before) queryClient.setQueryData(chatKey, context.before);
    },
    onSuccess: (conversation) => queryClient.setQueryData(chatKey, conversation),
  });
}

const ticketsKey = ["support", "tickets"] as const;

export function useTickets() {
  return useQuery({ queryKey: ticketsKey, queryFn: () => supportApi.getTickets() });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: supportApi.createTicket,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ticketsKey }),
  });
}

const callbackKey = ["support", "callback"] as const;

export function useCallbackRequest() {
  return useQuery({ queryKey: callbackKey, queryFn: () => supportApi.getCallback() });
}

export function useRequestCallback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: supportApi.requestCallback,
    onSuccess: (request) => queryClient.setQueryData(callbackKey, request),
  });
}

export function useCancelCallback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => supportApi.cancelCallback(),
    onSuccess: () => queryClient.setQueryData(callbackKey, null),
  });
}
