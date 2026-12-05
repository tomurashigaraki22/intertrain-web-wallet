import { mockCall } from "@/api/mock-call";
import { clearDevice, readDevice, writeDevice } from "@/api/mock-device";
import { greetingFor, replyFor } from "./replies";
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

const CHAT = "kash.mock.support.chat.v1";
const TICKETS = "kash.mock.support.tickets.v1";
const CALLBACK = "kash.mock.support.callback.v1";

// how long the agent "types" before a reply lands
export const REPLY_MS = 1400;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const id = (prefix: string) => `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e4)}`;

export function getConversation(who: {
  firstName: string;
  language: Language;
}): Promise<Conversation> {
  const saved = readDevice<Conversation>(CHAT);
  if (saved) return mockCall(conversationSchema.parse(saved));
  const started: Conversation = {
    messages: [
      {
        id: id("m"),
        from: "agent",
        text: greetingFor(who.language, who.firstName),
        at: new Date().toISOString(),
      },
    ],
  };
  writeDevice(CHAT, started);
  return mockCall(started);
}

export async function sendMessage(input: NewMessage): Promise<Conversation> {
  const message = newMessageSchema.parse(input);
  const saved = readDevice<Conversation>(CHAT) ?? { messages: [] };
  const withYours: Conversation = {
    messages: [
      ...saved.messages,
      {
        id: id("m"),
        from: "you",
        text: message.text,
        at: new Date().toISOString(),
        reference: message.reference?.toUpperCase(),
      },
    ],
  };
  writeDevice(CHAT, withYours);
  await wait(REPLY_MS);
  const answered: Conversation = {
    messages: [
      ...withYours.messages,
      {
        id: id("m"),
        from: "agent",
        text: replyFor(message.text, message.reference),
        at: new Date().toISOString(),
      },
    ],
  };
  writeDevice(CHAT, answered);
  return mockCall(answered);
}

export function getTickets(): Promise<Ticket[]> {
  return mockCall(readDevice<Ticket[]>(TICKETS) ?? [], []);
}

export async function createTicket(input: TicketInput): Promise<Ticket> {
  const details = ticketInputSchema.parse(input);
  const ticket = ticketSchema.parse({
    ...details,
    subject: details.subject || undefined,
    reference: details.reference?.toUpperCase(),
    id: `KSH-${String(10000 + (Date.now() % 90000)).padStart(5, "0")}`,
    createdAt: new Date().toISOString(),
    status: "open",
  });
  writeDevice(TICKETS, [ticket, ...(readDevice<Ticket[]>(TICKETS) ?? [])].slice(0, 20));
  return mockCall(ticket);
}

export function getCallback(): Promise<CallbackRequest | null> {
  return mockCall(readDevice<CallbackRequest>(CALLBACK), null);
}

export async function requestCallback(input: CallbackInput): Promise<CallbackRequest> {
  const details = callbackInputSchema.parse(input);
  const request = callbackSchema.parse({
    ...details,
    id: id("cb"),
    createdAt: new Date().toISOString(),
  });
  writeDevice(CALLBACK, request);
  return mockCall(request);
}

export async function cancelCallback(): Promise<null> {
  clearDevice(CALLBACK);
  return mockCall(null);
}
