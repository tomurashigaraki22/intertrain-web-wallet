import { z } from "zod";
import { apiStream, apiText } from "@/api/http";
import { askSchema, conversationSchema } from "./schema";
import { readAnswer } from "./sse";

// the backend passes Vivid's replies through untouched, without the usual data envelope
export async function startChat(): Promise<string> {
  const text = await apiText("/kash/vivid/chat", { method: "POST", body: { title: "Kash chat" } });
  const body = conversationSchema.parse(JSON.parse(text));
  return body.conversation._id;
}

export async function ask(chatId: string, content: string, onToken: (text: string) => void) {
  const body = askSchema.parse({ content });
  return readAnswer(await apiStream(`/kash/vivid/chat/${chatId}/messages`, body), onToken);
}

const voiceTokenSchema = z.object({ token: z.string().min(10) });

export async function startVoice(userName: string): Promise<string> {
  const text = await apiText("/kash/vivid/voice/token", {
    method: "POST",
    body: userName ? { userName } : {},
  });
  return voiceTokenSchema.parse(JSON.parse(text)).token;
}

export async function connectVoice(token: string, offer: string): Promise<string> {
  return apiText("/kash/vivid/voice/connect", {
    method: "POST",
    raw: { body: offer, contentType: "application/sdp" },
    headers: { "x-voice-token": token },
  });
}
