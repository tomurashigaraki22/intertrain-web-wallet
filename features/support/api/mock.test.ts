import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice } from "@/api/mock-device";
import {
  cancelCallback,
  createTicket,
  getCallback,
  getConversation,
  getTickets,
  requestCallback,
  sendMessage,
} from "./mock";

describe("support mock", () => {
  beforeEach(() => {
    for (const key of ["chat", "tickets", "callback"]) clearDevice(`kash.mock.support.${key}.v1`);
  });

  it("starts the chat with a greeting and keeps it across visits", async () => {
    const first = await getConversation({ firstName: "Adaeze", language: "en" });
    expect(first.messages).toHaveLength(1);
    expect(first.messages[0]).toMatchObject({ from: "agent" });
    const again = await getConversation({ firstName: "Someone else", language: "fr" });
    expect(again.messages[0]?.text).toContain("Adaeze");
  });

  it("adds your message and the agent's answer", async () => {
    await getConversation({ firstName: "Adaeze", language: "en" });
    const after = await sendMessage({ text: "My transfer is pending" });
    expect(after.messages.map((message) => message.from)).toEqual(["agent", "you", "agent"]);
    expect(after.messages[2]?.text).toContain("Phoenix MFB");
  });

  it("refuses an empty message or a reference that isn't Kash's", async () => {
    await expect(sendMessage({ text: "   " })).rejects.toThrow("Type a message first.");
    await expect(sendMessage({ text: "hi", reference: "TX-1" })).rejects.toThrow("start with KSH");
  });

  it("opens a ticket with a KSH number and lists it", async () => {
    const ticket = await createTicket({
      topic: "payments",
      message: "My transfer to Phoenix has been pending since morning.",
    });
    expect(ticket.id).toMatch(/^KSH-\d{5}$/);
    expect(ticket.status).toBe("open");
    expect(await getTickets()).toHaveLength(1);
  });

  it("asks for more detail when the message is too short", async () => {
    await expect(createTicket({ topic: "card", message: "help" })).rejects.toThrow(
      "at least 20 characters"
    );
  });

  it("books a call back on a valid Nigerian number and can cancel it", async () => {
    await expect(
      requestCallback({ phone: "080312", window: "morning", reason: "payment" })
    ).rejects.toThrow("11-digit");
    await requestCallback({ phone: "08031234521", window: "evening", reason: "card" });
    expect(await getCallback()).toMatchObject({ window: "evening" });
    await cancelCallback();
    expect(await getCallback()).toBeNull();
  });
});
