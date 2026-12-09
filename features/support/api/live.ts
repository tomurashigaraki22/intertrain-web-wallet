import { z } from "zod";
import { apiCall } from "@/api/http";
import { greetingFor } from "./replies";
import {
  callbackInputSchema,
  callbackSchema,
  conversationSchema,
  newMessageSchema,
  ticketInputSchema,
  ticketSchema,
  type CallbackInput,
  type CallbackRequest,
  type Conversation,
  type Language,
  type NewMessage,
  type Ticket,
  type TicketInput,
} from "./schema";

const callbackBody = z.object({ callback: callbackSchema.nullable() });

// a chat nobody has written in yet opens with a greeting in their language, shown here, never stored
function withGreeting(chat: Conversation, who: { firstName: string; language: Language }) {
  if (chat.messages.length > 0) return chat;
  const greeting = {
    id: "greeting",
    from: "agent" as const,
    text: greetingFor(who.language, who.firstName),
    at: new Date().toISOString(),
  };
  return { messages: [greeting] };
}

export async function getConversation(who: {
  firstName: string;
  language: Language;
}): Promise<Conversation> {
  return withGreeting(conversationSchema.parse(await apiCall("/kash/support/chat")), who);
}

export async function sendMessage(input: NewMessage): Promise<Conversation> {
  const body = newMessageSchema.parse(input);
  return conversationSchema.parse(await apiCall("/kash/support/chat", { method: "POST", body }));
}

export async function getTickets(): Promise<Ticket[]> {
  const body = z
    .object({ tickets: z.array(ticketSchema) })
    .parse(await apiCall("/kash/support/tickets"));
  return body.tickets;
}

export async function createTicket(input: TicketInput): Promise<Ticket> {
  const body = ticketInputSchema.parse(input);
  return ticketSchema.parse(await apiCall("/kash/support/tickets", { method: "POST", body }));
}

export async function getCallback(): Promise<CallbackRequest | null> {
  return callbackBody.parse(await apiCall("/kash/support/callback")).callback;
}

export async function requestCallback(input: CallbackInput): Promise<CallbackRequest> {
  const body = callbackInputSchema.parse(input);
  const saved = callbackBody.parse(
    await apiCall("/kash/support/callback", { method: "POST", body })
  );
  if (!saved.callback) throw new Error("We couldn't book the call back. Try again.");
  return saved.callback;
}

export async function cancelCallback(): Promise<null> {
  callbackBody.parse(await apiCall("/kash/support/callback", { method: "DELETE" }));
  return null;
}
