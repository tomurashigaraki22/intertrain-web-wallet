import { notConnected } from "@/api/not-connected";
import type {
  CallbackInput,
  CallbackRequest,
  Conversation,
  Language,
  NewMessage,
  Ticket,
  TicketInput,
} from "./schema";

export const getConversation = (_who: {
  firstName: string;
  language: Language;
}): Promise<Conversation> => notConnected("Support chat");
export const sendMessage = (_input: NewMessage): Promise<Conversation> =>
  notConnected("Support chat");
export const getTickets = (): Promise<Ticket[]> => notConnected("Support messages");
export const createTicket = (_input: TicketInput): Promise<Ticket> =>
  notConnected("Support messages");
export const getCallback = (): Promise<CallbackRequest | null> => notConnected("Call backs");
export const requestCallback = (_input: CallbackInput): Promise<CallbackRequest> =>
  notConnected("Call backs");
export const cancelCallback = (): Promise<null> => notConnected("Call backs");
