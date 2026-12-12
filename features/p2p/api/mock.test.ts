import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDevice } from "@/api/mock-device";
import {
  cancelOrder,
  checkDeposit,
  createOrder,
  getOrder,
  getProfile,
  markPaid,
  openDispute,
  rateOrder,
  release,
  saveBank,
  saveEspeesWallet,
  sendMessage,
} from "./mock";

const ESP = 100n;

async function setUp({ bank = true } = {}) {
  await saveEspeesWallet("esp-me");
  if (bank) await saveBank({ bankCode: "090000", bankName: "GTBank", accountNumber: "0123456789" });
}

describe("p2p orders", () => {
  beforeEach(() => {
    clearDevice("kash.mock.p2p.orders.v2");
    clearDevice("kash.mock.p2p.profile.v1");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("needs an Espees wallet to buy, and a bank as well to sell", async () => {
    await expect(createOrder({ offerId: "o-b1", espees: 50n * ESP })).rejects.toThrow(
      "Espees wallet"
    );
    await setUp({ bank: false });
    await expect(createOrder({ offerId: "o-s1", espees: 20n * ESP })).rejects.toThrow("bank");
    expect(await getProfile()).toMatchObject({ espeesWallet: "esp-me", bank: null });
  });

  it("refuses amounts outside the merchant's limits, capped at what they still hold", async () => {
    await setUp();
    await expect(createOrder({ offerId: "o-b2", espees: 1n * ESP })).rejects.toThrow(
      "trades between"
    );
    await expect(createOrder({ offerId: "o-b5", espees: 900n * ESP })).rejects.toThrow(
      "640.00 Espees"
    );
  });

  it("completes a buy once the merchant releases", async () => {
    await setUp();
    const order = await createOrder({ offerId: "o-b1", espees: 50n * ESP });
    expect(order).toMatchObject({ status: "awaiting-payment", kobo: 7_755_000n, payUrl: null });
    expect(order.bank?.bank).toBe("Phoenix MFB");
    await markPaid(order.id);
    vi.setSystemTime(new Date("2026-12-05T10:00:10Z"));
    expect((await getOrder(order.id)).status).toBe("completed");
  });

  it("cancels an unpaid buy when the payment window runs out", async () => {
    await setUp();
    const order = await createOrder({ offerId: "o-b1", espees: 50n * ESP });
    vi.setSystemTime(new Date("2026-12-05T10:31:00Z"));
    expect((await getOrder(order.id)).status).toBe("canceled");
  });

  it("asks a seller to lock Espees first, then waits for the buyer, then releases", async () => {
    await setUp();
    const order = await createOrder({ offerId: "o-s1", espees: 20n * ESP });
    expect(order).toMatchObject({ status: "awaiting-escrow", bank: { bank: "GTBank" } });
    await expect(release(order.id)).rejects.toThrow("nothing to release");
    const locked = await checkDeposit(order.id);
    expect(locked.status).toBe("awaiting-payment");
    vi.setSystemTime(new Date("2026-12-05T10:00:10Z"));
    expect((await getOrder(order.id)).status).toBe("payment-sent");
    expect((await release(order.id)).status).toBe("completed");
  });

  it("lets a seller cancel before the Espees are locked, but not after", async () => {
    await setUp();
    const first = await createOrder({ offerId: "o-s1", espees: 20n * ESP });
    expect((await cancelOrder(first.id, "Changed my mind")).status).toBe("canceled");
    const second = await createOrder({ offerId: "o-s1", espees: 20n * ESP });
    await checkDeposit(second.id);
    await expect(cancelOrder(second.id, "Changed my mind")).rejects.toThrow("dispute");
  });

  it("opens a dispute once paid and keeps it open", async () => {
    await setUp();
    const order = await createOrder({ offerId: "o-b1", espees: 50n * ESP });
    await expect(openDispute(order.id, "Too early")).rejects.toThrow("marked");
    await markPaid(order.id);
    const disputed = await openDispute(order.id, "I paid but nothing came");
    expect(disputed.status).toBe("disputed");
    expect(disputed.log.at(-1)?.from).toBe("system");
  });

  it("keeps the cancel reason on the order", async () => {
    await setUp();
    const order = await createOrder({ offerId: "o-b1", espees: 50n * ESP });
    const canceled = await cancelOrder(order.id, "The merchant didn't reply");
    expect(canceled.log.at(-1)?.text).toContain("The merchant didn't reply");
  });

  it("gets a reply from the merchant to every message", async () => {
    await setUp();
    const order = await createOrder({ offerId: "o-b1", espees: 50n * ESP });
    const next = await sendMessage(order.id, "  Hello  ");
    expect(next.log.at(-2)).toMatchObject({ from: "you", text: "Hello" });
    expect(next.log.at(-1)?.from).toBe("merchant");
    await expect(sendMessage(order.id, "   ")).rejects.toThrow("Type a message");
  });

  it("rates a trade only once it is done", async () => {
    await setUp();
    const order = await createOrder({ offerId: "o-b1", espees: 50n * ESP });
    await expect(rateOrder(order.id, "good")).rejects.toThrow("once the trade is done");
    await markPaid(order.id);
    vi.setSystemTime(new Date("2026-12-05T10:00:10Z"));
    expect((await rateOrder(order.id, "good")).rating).toBe("good");
  });
});
