import { z } from "zod";

export const languages = ["en", "pcm", "yo", "ha", "ig", "fr"] as const;
export type Language = (typeof languages)[number];

// a Kash reference, as shown on every receipt and transaction
const reference = z
  .string()
  .trim()
  .regex(/^KSH\d{6,}$/i, "References start with KSH, like KSH6493312726.");

const messageSchema = z.object({
  id: z.string().min(1),
  from: z.enum(["you", "agent"]),
  text: z.string().min(1),
  at: z.iso.datetime(),
  reference: z.string().optional(),
});

export const conversationSchema = z.object({ messages: z.array(messageSchema) });

export const newMessageSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Type a message first.")
    .max(1000, "Keep it under 1,000 characters."),
  reference: reference.optional(),
});

export const topics = ["payments", "card", "account", "security", "other"] as const;

export const ticketInputSchema = z.object({
  topic: z.enum(topics, { error: "Pick what it's about." }),
  subject: z.string().trim().max(80, "Keep the subject under 80 characters.").optional(),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little more, at least 20 characters.")
    .max(2000, "Keep it under 2,000 characters."),
  reference: reference.optional(),
});

export const ticketSchema = ticketInputSchema.extend({
  id: z.string().regex(/^KSH-\d{5}$/),
  createdAt: z.iso.datetime(),
  status: z.enum(["open", "answered"]),
});

export const callbackWindows = ["morning", "afternoon", "evening"] as const;
export const callbackReasons = ["payment", "card", "account", "other"] as const;

export const callbackInputSchema = z.object({
  phone: z.string().regex(/^0\d{10}$/, "Enter an 11-digit Nigerian number, like 0803 123 4567."),
  window: z.enum(callbackWindows, { error: "Pick a time that suits you." }),
  reason: z.enum(callbackReasons, { error: "Pick what the call is about." }),
});

export const callbackSchema = callbackInputSchema.extend({
  id: z.string().min(1),
  createdAt: z.iso.datetime(),
});

export type ChatMessage = z.infer<typeof messageSchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export type NewMessage = z.infer<typeof newMessageSchema>;
export type Topic = (typeof topics)[number];
export type TicketInput = z.infer<typeof ticketInputSchema>;
export type Ticket = z.infer<typeof ticketSchema>;
export type CallbackWindow = (typeof callbackWindows)[number];
export type CallbackReason = (typeof callbackReasons)[number];
export type CallbackInput = z.infer<typeof callbackInputSchema>;
export type CallbackRequest = z.infer<typeof callbackSchema>;
