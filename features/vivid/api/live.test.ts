import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { startChat } = await import("./live");

describe("Vivid chat through the Kash backend", () => {
  afterEach(() => vi.unstubAllGlobals());

  // the backend passes the main app's reply through as it is, with no data envelope
  it("starts a chat from the main app's own reply", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              conversation: { _id: "6b1596f8f26ffd546bfded61", title: "Kash chat" },
            }),
            { status: 201, headers: { "content-type": "application/json" } }
          )
        )
      )
    );
    await expect(startChat()).resolves.toBe("6b1596f8f26ffd546bfded61");
  });
});
