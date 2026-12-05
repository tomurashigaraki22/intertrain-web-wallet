import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice } from "@/api/mock-device";
import { addLedgerEntry } from "@/api/mock-ledger";
import {
  getCard,
  getCardTransactions,
  issueCard,
  removeCard,
  revealDetails,
  setFrozen,
  setLimit,
} from "./mock";

const approval = () => ({ method: "pin" as const, approvedAt: Date.now() });

describe("the mocked Kash Card", () => {
  beforeEach(async () => {
    clearDevice("kash.mock.ledger.v1");
    await removeCard();
  });

  it("starts with no card", async () => {
    expect(await getCard()).toBeNull();
  });

  it("issues a virtual card that is active and empty", async () => {
    const card = await issueCard({ kind: "virtual", nameOnCard: "Ada Obi", address: null });
    expect(card).toMatchObject({
      kind: "virtual",
      status: "active",
      nameOnCard: "ADA OBI",
      balance: 0n,
    });
  });

  it("won't order a physical card before its fee is paid", async () => {
    await expect(
      issueCard({
        kind: "physical",
        nameOnCard: "Ada Obi",
        address: { line: "12 Admiralty Way", city: "Lekki", state: "Lagos", phone: "08031234521" },
      })
    ).rejects.toThrow("didn't receive the card fee");
    expect(await getCard()).toBeNull();
  });

  it("orders a physical card that can't be frozen until it arrives", async () => {
    addLedgerEntry({
      id: "tx-fee",
      kind: "card",
      title: "Kash Card",
      detail: "Physical card fee",
      counterparty: { type: "self" },
      pocket: "kash",
      debitKash: 5_000_000n,
      kobo: 772_600n,
      direction: "out",
      status: "success",
      at: new Date().toISOString(),
      receipt: [],
    });
    await issueCard({
      kind: "physical",
      nameOnCard: "Ada Obi",
      address: { line: "12 Admiralty Way", city: "Lekki", state: "Lagos", phone: "08031234521" },
    });
    await expect(setFrozen(true)).rejects.toThrow("once it arrives");
  });

  it("freezes and unfreezes", async () => {
    await issueCard({ kind: "virtual", nameOnCard: "Ada Obi", address: null });
    expect((await setFrozen(true)).status).toBe("frozen");
    expect((await setFrozen(false)).status).toBe("active");
  });

  it("changes the monthly limit only with an approval", async () => {
    await issueCard({ kind: "virtual", nameOnCard: "Ada Obi", address: null });
    await expect(setLimit(500_000_000n, null)).rejects.toThrow("Approve");
    expect((await setLimit(500_000_000n, approval())).monthlyLimit).toBe(500_000_000n);
  });

  it("shows the number only after an approval", async () => {
    await issueCard({ kind: "virtual", nameOnCard: "Ada Obi", address: null });
    await expect(revealDetails(null)).rejects.toThrow("Approve");
    const secrets = await revealDetails(approval());
    expect(secrets.number).toMatch(/^5399\d{12}$/);
  });

  it("adds paid top-ups to the card balance and its activity", async () => {
    const card = await issueCard({ kind: "virtual", nameOnCard: "Ada Obi", address: null });
    addLedgerEntry({
      id: "tx-fund",
      kind: "card",
      title: "Kash Card",
      detail: `Top-up •••• ${card.last4}`,
      counterparty: { type: "self" },
      pocket: "kash",
      debitKash: 25_000_000n,
      kobo: 3_863_000n,
      direction: "out",
      status: "success",
      at: new Date().toISOString(),
      receipt: [],
    });
    expect((await getCard())?.balance).toBe(25_000_000n);
    expect((await getCardTransactions())[0]).toMatchObject({ kind: "top_up", amount: 25_000_000n });
  });
});
