import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { cancelCallback, createTicket, getCallback, getConversation, sendMessage } =
  await import("./live");

const ok = (data: unknown) =>
  Promise.resolve(new Response(JSON.stringify({ success: true, data })));

describe("live support", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("greets an empty chat in the person's language without storing it, and posts messages", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        calls.push(
          `${init?.method ?? "GET"} ${new URL(String(input)).pathname.replace("/v1", "")}`
        );
        if (init?.method === "POST")
          return ok({
            messages: [{ id: "m1", from: "you", text: "Hello", at: "2026-12-05T10:00:00.000Z" }],
          });
        return ok({ messages: [] });
      })
    );
    const chat = await getConversation({ firstName: "Tolu", language: "en" });
    expect(chat.messages).toHaveLength(1);
    expect(chat.messages[0]).toMatchObject({ id: "greeting", from: "agent" });
    expect(chat.messages[0]?.text).toContain("Tolu");
    expect((await sendMessage({ text: "Hello" })).messages[0]).toMatchObject({ from: "you" });
    expect(calls).toEqual(["GET /kash/support/chat", "POST /kash/support/chat"]);
  });

  it("checks a ticket before sending it, and reads and cancels a call back", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const methods: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
        methods.push(init?.method ?? "GET");
        return ok({ callback: null });
      })
    );
    await expect(createTicket({ topic: "payments", message: "short" })).rejects.toThrow();
    expect(methods).toEqual([]);
    expect(await getCallback()).toBeNull();
    expect(await cancelCallback()).toBeNull();
    expect(methods).toEqual(["GET", "DELETE"]);
  });
});
