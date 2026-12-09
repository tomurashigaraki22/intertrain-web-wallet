"use client";

import { useRef, useState } from "react";
import { vividApi } from "../api";
import type { VividMessage } from "../api/schema";

// one chat per visit: Vivid keeps the thread on its side, the screen keeps what was said here
export function useVividChat() {
  const chatId = useRef<string | null>(null);
  const [messages, setMessages] = useState<VividMessage[]>([]);
  const [answering, setAnswering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || answering) return;
    const replyId = crypto.randomUUID();
    setError(null);
    setAnswering(true);
    setMessages((list) => [
      ...list,
      { id: crypto.randomUUID(), from: "you", text: question },
      { id: replyId, from: "vivid", text: "" },
    ]);
    const append = (piece: string) =>
      setMessages((list) =>
        list.map((m) => (m.id === replyId ? { ...m, text: m.text + piece } : m))
      );
    try {
      chatId.current ??= await vividApi.startChat();
      await vividApi.ask(chatId.current, question, append);
    } catch (failure) {
      setMessages((list) => list.filter((m) => m.id !== replyId));
      setError(failure instanceof Error ? failure.message : "Vivid didn't answer. Try again.");
    } finally {
      setAnswering(false);
    }
  }

  return { messages, answering, error, ask };
}
