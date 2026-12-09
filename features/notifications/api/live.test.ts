import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { getNotifications, markAllRead, markRead } = await import("./live");

const note = {
  id: "n1",
  kind: "money_in",
  title: "@tolu sent you $5.00",
  body: "It's in your Kash ESP balance.",
  at: "2026-12-05T10:00:00.000Z",
  href: "/activity/detail/?id=recv%3Ap1",
  isRead: false,
  party: { type: "person", username: "tolu" },
};

describe("live notifications", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists, marks one read and marks all read", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        calls.push(
          `${init?.method ?? "GET"} ${new URL(String(input)).pathname.replace("/v1", "")}`
        );
        const read = init?.method === "POST";
        return Promise.resolve(
          new Response(
            JSON.stringify({ success: true, data: { notifications: [{ ...note, isRead: read }] } })
          )
        );
      })
    );
    expect((await getNotifications())[0]).toMatchObject({
      title: "@tolu sent you $5.00",
      isRead: false,
    });
    expect((await markRead("n1"))[0]?.isRead).toBe(true);
    await markAllRead();
    expect(calls).toEqual([
      "GET /kash/notifications",
      "POST /kash/notifications/n1/read",
      "POST /kash/notifications/read-all",
    ]);
  });
});
