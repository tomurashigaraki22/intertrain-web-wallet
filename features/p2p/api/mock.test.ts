import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDevice } from "@/api/mock-device";
import { ledgerEntries, ledgerSpent } from "@/api/mock-ledger";
import {
  cancelOrder,
  createOrder,
  getOrder,
  markPaid,
  openDispute,
  rateOrder,
  release,
  sendMessage,
} from "./mock";

const KASH = 1_000_000n;
const approval = () => ({ method: "pin" as const, approvedAt: Date.now() });

describe("p2p orders", () => {
  beforeEach(() => {
    clearDevice("kash.mock.p2p.orders.v1");
    clearDevice("kash.mock.ledger.v1");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("refuses amounts outside the merchant's limits", async () => {
    await expect(
      createOrder({ offerId: "o-b2", kash: 1n * KASH, method: "bank" }, null)
    ).rejects.toThrow("trades between");
  });

  it("completes a buy once the merchant releases, and credits Kash once", async () => {
    const order = await createOrder({ offerId: "o-b1", kash: 50n * KASH, method: "bank" }, null);
    expect(order.kobo).toBe(7_755_000n);
    await markPaid(order.id);
    vi.setSystemTime(new Date("2026-12-05T10:00:10Z"));
    expect((await getOrder(order.id)).status).toBe("completed");
    await getOrder(order.id);
    const credits = ledgerEntries().filter((entry) => entry.direction === "in");
    expect(credits).toHaveLength(1);
  });

  it("cancels an unpaid buy when the 15 minutes run out", async () => {
    const order = await createOrder({ offerId: "o-b1", kash: 50n * KASH, method: "bank" }, null);
    vi.setSystemTime(new Date("2026-12-05T10:16:00Z"));
    expect((await getOrder(order.id)).status).toBe("canceled");
  });

  it("needs approval to sell, holds the Kash, and releases only with approval", async () => {
    await expect(
      createOrder({ offerId: "o-s1", kash: 20n * KASH, method: "bank" }, null)
    ).rejects.toThrow("Approve");
    const order = await createOrder(
      { offerId: "o-s1", kash: 20n * KASH, method: "bank" },
      approval()
    );
    expect(ledgerEntries()[0]).toMatchObject({ direction: "out", debitKash: 20n * KASH });
    vi.setSystemTime(new Date("2026-12-05T10:00:10Z"));
    expect((await getOrder(order.id)).status).toBe("payment-sent");
    await expect(release(order.id, null)).rejects.toThrow("Approve");
    expect((await release(order.id, approval())).status).toBe("completed");
  });

  it("returns escrow when a sale is canceled, as one canceled entry that no longer counts", async () => {
    const order = await createOrder(
      { offerId: "o-s1", kash: 20n * KASH, method: "bank" },
      approval()
    );
    await cancelOrder(order.id, "Changed my mind");
    expect(ledgerEntries()).toHaveLength(1);
    expect(ledgerEntries()[0]).toMatchObject({ status: "canceled", direction: "out" });
    expect(ledgerSpent("kash")).toBe(0n);
  });

  it("shows a sale as pending while the Kash sits in escrow, and completed once released", async () => {
    const order = await createOrder(
      { offerId: "o-s1", kash: 20n * KASH, method: "bank" },
      approval()
    );
    expect(ledgerEntries()).toHaveLength(1);
    expect(ledgerEntries()[0]).toMatchObject({ status: "pending", kash: 20n * KASH });
    expect(ledgerSpent("kash")).toBe(20n * KASH);
    vi.setSystemTime(new Date("2026-12-05T10:00:10Z"));
    await getOrder(order.id);
    await release(order.id, approval());
    expect(ledgerEntries()).toHaveLength(1);
    expect(ledgerEntries()[0]).toMatchObject({
      status: "success",
      title: "Sold Kash to Mercy Okoro",
    });
  });

  it("records a buy as the Kash received, with the naira paid alongside", async () => {
    const order = await createOrder({ offerId: "o-b1", kash: 50n * KASH, method: "bank" }, null);
    await markPaid(order.id);
    vi.setSystemTime(new Date("2026-12-05T10:00:10Z"));
    await getOrder(order.id);
    expect(ledgerEntries()[0]).toMatchObject({
      direction: "in",
      kash: 50n * KASH,
      kobo: 7_755_000n,
    });
  });

  it("opens a dispute and keeps it open", async () => {
    const order = await createOrder({ offerId: "o-b1", kash: 50n * KASH, method: "bank" }, null);
    const disputed = await openDispute(order.id, "I paid but nothing came");
    expect(disputed.status).toBe("disputed");
    expect(disputed.log.at(-1)?.from).toBe("system");
  });

  it("caps orders at what the merchant still holds", async () => {
    await expect(
      createOrder({ offerId: "o-b5", kash: 900n * KASH, method: "bank" }, null)
    ).rejects.toThrow("640.00 Kash");
  });

  it("keeps the cancel reason on the order", async () => {
    const order = await createOrder({ offerId: "o-b1", kash: 50n * KASH, method: "bank" }, null);
    const canceled = await cancelOrder(order.id, "The merchant didn't reply");
    expect(canceled.log.at(-1)?.text).toContain("The merchant didn't reply");
  });

  it("gets a reply from the merchant to every message", async () => {
    const order = await createOrder({ offerId: "o-b1", kash: 50n * KASH, method: "bank" }, null);
    const next = await sendMessage(order.id, "  Hello  ");
    expect(next.log.at(-2)).toMatchObject({ from: "you", text: "Hello" });
    expect(next.log.at(-1)?.from).toBe("merchant");
    await expect(sendMessage(order.id, "   ")).rejects.toThrow("Type a message");
  });

  it("rates a trade only once it is done", async () => {
    const order = await createOrder({ offerId: "o-b1", kash: 50n * KASH, method: "bank" }, null);
    await expect(rateOrder(order.id, "good")).rejects.toThrow("once the trade is done");
    await markPaid(order.id);
    vi.setSystemTime(new Date("2026-12-05T10:00:10Z"));
    expect((await rateOrder(order.id, "good")).rating).toBe("good");
  });
});
