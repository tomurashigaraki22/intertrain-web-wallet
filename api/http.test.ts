import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { apiCall, setSessionProvider } = await import("./http");

const answer = (status: number, body: unknown) =>
  vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

describe("the Kash API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    setSessionProvider(null);
  });

  it("unwraps data and sends the session token", async () => {
    const fetch = answer(200, { success: true, data: { a: 1 } });
    vi.stubGlobal("fetch", fetch);
    setSessionProvider(() => Promise.resolve("tok"));
    expect(await apiCall("/kash/me")).toEqual({ a: 1 });
    const init = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer tok");
  });

  it("passes the server's own sentence on, but not raw validation output", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    vi.stubGlobal(
      "fetch",
      answer(422, {
        success: false,
        error: { code: "KESP_BELOW_MINIMUM", message: "The minimum purchase is ₦1500" },
      })
    );
    await expect(apiCall("/x")).rejects.toThrow("The minimum purchase is ₦1500");
    vi.stubGlobal(
      "fetch",
      answer(400, {
        success: false,
        error: { code: "INVALID_REQUEST", message: "Request validation failed" },
      })
    );
    await expect(apiCall("/x")).rejects.toThrow("Something went wrong. Try again.");
  });

  it("says when it can't connect, and when the wallet is locked", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch")))
    );
    await expect(apiCall("/x", { auth: false })).rejects.toThrow("couldn't reach Kash");
    await expect(apiCall("/x")).rejects.toThrow("Unlock Kash again");
  });
});
