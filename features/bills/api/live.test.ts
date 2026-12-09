import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { liveCatalog } from "./catalog.fixture";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { forgetCatalog } = await import("./catalog");
const { getAirtimeBill, getDataPlans, getRecentNumbers } = await import("./live");
const { getCablePackages, verifyMeter, verifySmartcard } = await import("./utilities/live");

const ok = (data: unknown) =>
  Promise.resolve(new Response(JSON.stringify({ success: true, data })));
let calls: { path: string; body: unknown }[];

function backend(answers: Record<string, () => Promise<Response>>) {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const path = url.pathname.replace("/v1", "") + url.search;
      calls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null });
      const answer = answers[path];
      if (!answer) throw new Error(`unexpected call ${path}`);
      return answer();
    })
  );
}

describe("live bills", () => {
  beforeEach(() => {
    calls = [];
    forgetCatalog();
    setSessionProvider(() => Promise.resolve("tok"));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("finds the airtime biller and item for a network, reading the catalog once", async () => {
    backend({ "/kash/bills/catalog": () => ok(liveCatalog) });
    expect(await getAirtimeBill("glo")).toEqual({ billerCode: "BIL102", itemCode: "AT133" });
    expect(await getAirtimeBill("mtn")).toEqual({ billerCode: "BIL099", itemCode: "AT099" });
    expect(calls).toHaveLength(1);
    await expect(getAirtimeBill("airtel")).rejects.toThrow(/airtel airtime isn't available/i);
  });

  it("turns catalog data items into plans with their codes, size, days and price", async () => {
    backend({ "/kash/bills/catalog": () => ok(liveCatalog) });
    const plans = await getDataPlans("mtn");
    expect(plans.map((p) => [p.size, p.days, p.validity, p.kobo, p.bill.itemCode])).toEqual([
      ["100 MB", null, "Other", 10_000n, "MD141"],
      ["1GB", 1, "Daily", 50_000n, "MD489"],
      ["6GB", 7, "Weekly", 250_000n, "MD490"],
      ["1.2GB+2GB Youtube", 30, "Monthly", 150_000n, "MD501"],
      ["400GB", 90, "Other", 9_000_000n, "MD777"],
    ]);
    expect(plans[0]?.bill).toEqual({ billerCode: "BIL108", itemCode: "MD141" });
    expect(await getDataPlans("glo")).toEqual([]);
  });

  it("lists saved phone numbers", async () => {
    backend({
      "/kash/recipients?kind=phone": () =>
        ok({
          recipients: [
            {
              id: "r1",
              kind: "phone",
              account: "08031234567",
              fields: { network: "mtn" },
              nickname: "Mum",
            },
            { id: "r2", kind: "phone", account: "09021187744", fields: {} },
          ],
        }),
    });
    expect(await getRecentNumbers()).toEqual([
      { phone: "08031234567", name: "Mum", network: "mtn" },
    ]);
  });

  it("checks a meter with the company's prepaid or postpaid item and keeps the codes for paying", async () => {
    backend({
      "/kash/bills/catalog": () => ok(liveCatalog),
      "/kash/bills/validate": () =>
        ok({ customer: "45001234567", name: "ADA OBI", address: "14 Allen Avenue" }),
    });
    const customer = await verifyMeter({
      disco: "ikedc",
      meterType: "postpaid",
      meterNumber: "45001234567",
    });
    expect(calls.at(-1)?.body).toEqual({
      category: "electricity",
      billerCode: "BIL113",
      itemCode: "UB160",
      customer: "45001234567",
    });
    expect(customer).toEqual({
      name: "ADA OBI",
      address: "14 Allen Avenue",
      owedKobo: 0n,
      bill: { billerCode: "BIL113", itemCode: "UB160" },
    });
  });

  it("shows the backend's message when a meter isn't found", async () => {
    backend({
      "/kash/bills/catalog": () => ok(liveCatalog),
      "/kash/bills/validate": () =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              success: false,
              error: {
                code: "BILLS_CUSTOMER_NOT_FOUND",
                message: "That meter number was not found for this company and meter type.",
              },
            }),
            { status: 422 }
          )
        ),
    });
    await expect(
      verifyMeter({ disco: "ikedc", meterType: "prepaid", meterNumber: "45001234567" })
    ).rejects.toThrow(/meter number was not found/);
  });

  it("checks a smartcard and lists that provider's packages with their codes", async () => {
    backend({
      "/kash/bills/catalog": () => ok(liveCatalog),
      "/kash/bills/validate": () => ok({ customer: "1234567890", name: "CHIDI OKAFOR" }),
    });
    expect(await verifySmartcard({ provider: "gotv", smartcard: "1234567890" })).toEqual({
      name: "CHIDI OKAFOR",
      packageId: null,
      renewsOn: null,
    });
    expect(calls.at(-1)?.body).toEqual({
      category: "cable",
      billerCode: "BIL122",
      itemCode: "CB185",
      customer: "1234567890",
    });
    const packages = await getCablePackages("gotv");
    expect(packages.map((p) => [p.id, p.name, p.kobo, p.channels, p.days, p.bill])).toEqual([
      [
        "CB185",
        "GOtv SMALLIE (Monthly)",
        190_000n,
        null,
        null,
        { billerCode: "BIL122", itemCode: "CB185" },
      ],
      ["CB486", "GOtv Jinja", 390_000n, null, 30, { billerCode: "BIL122", itemCode: "CB486" }],
    ]);
  });
});
