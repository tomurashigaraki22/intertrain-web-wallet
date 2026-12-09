import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { getRecents, getWalletNetworks, getWalletPrice } = await import("./live");

const ok = (data: unknown) =>
  Promise.resolve(new Response(JSON.stringify({ success: true, data })));

describe("live send", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads recent people", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const asked: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = new URL(String(input));
        asked.push(`${url.pathname.replace("/v1", "")}${url.search}`);
        if (url.pathname.endsWith("/recents"))
          return ok({ recents: [{ username: "tolu", firstName: "Tolu" }] });
        return ok({});
      })
    );
    expect(await getRecents()).toEqual([{ username: "tolu", firstName: "Tolu" }]);
    expect(asked).toEqual(["/kash/recents"]);
  });

  it("reads wallet networks with the minimum in Kash base units, and prices a token", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const asked: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = new URL(String(input));
        asked.push(`${url.pathname.replace("/v1", "")}${url.search}`);
        if (url.pathname.endsWith("/networks"))
          return ok({
            minKash: "5.5",
            networks: [
              {
                chainId: 728126428,
                name: "Tron",
                family: "tron",
                tokens: [{ symbol: "USDT", name: "Tether USD", native: false }],
              },
            ],
          });
        return ok({ perKash: 0.998, networkCost: 0.9, minutes: 2 });
      })
    );
    const networks = await getWalletNetworks();
    expect(networks.minKash).toBe(5_500_000n);
    expect(networks.networks[0]?.name).toBe("Tron");
    expect(await getWalletPrice(728126428, "USDT")).toEqual({
      perKash: 0.998,
      networkCost: 0.9,
      minutes: 2,
    });
    expect(asked).toEqual([
      "/kash/send/wallet/networks",
      "/kash/send/wallet/quote?chainId=728126428&token=USDT",
    ]);
  });
});
