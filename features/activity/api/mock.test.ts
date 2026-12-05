import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice, writeDevice } from "@/api/mock-device";
import { getActivity } from "./mock";

const LEDGER = "kash.mock.ledger.v1";

// a payment saved on a phone before a bank was dropped from Kash
const legacyTransfer = {
  id: "tx-old",
  kind: "transfer",
  title: "Transfer to Tunde Bakare",
  detail: "GTBank · 012****789",
  counterparty: { type: "brand", id: "gtbank" },
  pocket: "spendable",
  debitKash: "1000000",
  kobo: "150000",
  direction: "out",
  status: "success",
  at: "2026-12-05T10:00:00.000Z",
  receipt: [["Bank", "GTBank"]],
};

describe("activity from the device ledger", () => {
  beforeEach(() => clearDevice(LEDGER));

  it("still loads when an old payment names a bank Kash no longer uses", async () => {
    writeDevice(LEDGER, [legacyTransfer]);
    const items = await getActivity();
    expect(items.find((item) => item.id === "tx-old")?.counterparty).toEqual({
      type: "brand",
      id: "phoenix",
    });
  });

  it("shows an unknown company as the person's own move rather than failing", async () => {
    writeDevice(LEDGER, [
      {
        ...legacyTransfer,
        id: "tx-gone",
        kind: "airtime",
        counterparty: { type: "brand", id: "gone" },
      },
    ]);
    const items = await getActivity();
    expect(items.find((item) => item.id === "tx-gone")?.counterparty).toEqual({ type: "self" });
  });
});
