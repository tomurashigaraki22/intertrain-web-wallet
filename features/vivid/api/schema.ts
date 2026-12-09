import { z } from "zod";

export const conversationSchema = z.object({ conversation: z.object({ _id: z.string() }) });

export const streamEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("token"), content: z.string() }),
  z.object({ type: z.literal("done") }).loose(),
  z.object({ type: z.literal("error"), message: z.string() }),
  z.object({ type: z.literal("title") }).loose(),
  z.object({ type: z.literal("tool") }).loose(),
  z.object({ type: z.literal("card") }).loose(),
]);

export const askSchema = z.object({ content: z.string().trim().min(1).max(4000) });

export type VividMessage = { id: string; from: "you" | "vivid"; text: string };
