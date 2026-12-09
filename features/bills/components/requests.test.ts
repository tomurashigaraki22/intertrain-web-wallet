import { describe, expect, it } from "vitest";
import { airtimeRequest } from "./airtime-flow";
import { cableRequest } from "./cable-flow";
import { dataRequest } from "./data-flow";
import { electricityRequest } from "./electricity-flow";

const bill = (itemCode: string) => ({ billerCode: "BIL1", itemCode });

describe("bill payment requests carry what the live service pays", () => {
  it("airtime pays the phone number with the network's airtime item", () => {
    const r = airtimeRequest({
      phone: "08031234567",
      network: "mtn",
      name: null,
      kobo: 200_000n,
      bill: bill("AT099"),
    });
    expect(r.target).toEqual({
      kind: "bill",
      category: "airtime",
      billerCode: "BIL1",
      itemCode: "AT099",
      customer: "08031234567",
    });
  });

  it("data pays the phone number with the plan's item", () => {
    const plan = {
      id: "MD489",
      network: "mtn" as const,
      size: "1GB",
      validity: "Daily" as const,
      days: 1,
      kobo: 50_000n,
      isPopular: false,
      bill: bill("MD489"),
    };
    const r = dataRequest({ phone: "08031234567", network: "mtn", name: null, plan });
    expect(r.target).toEqual({
      kind: "bill",
      category: "data",
      billerCode: "BIL1",
      itemCode: "MD489",
      customer: "08031234567",
    });
  });

  it("electricity pays the meter with the checked company and meter type", () => {
    const r = electricityRequest({
      disco: "ikedc",
      meterType: "prepaid",
      meterNumber: "45001234567",
      kobo: 500_000n,
      customer: { name: "ADA OBI", address: "14 Allen Avenue", owedKobo: 0n, bill: bill("UB159") },
    });
    expect(r.target).toEqual({
      kind: "bill",
      category: "electricity",
      billerCode: "BIL1",
      itemCode: "UB159",
      customer: "45001234567",
    });
  });

  it("cable pays the smartcard with the package's item", () => {
    const plan = {
      id: "CB486",
      provider: "gotv" as const,
      name: "GOtv Jinja",
      channels: null,
      days: 30,
      kobo: 390_000n,
      isPopular: false,
      bill: bill("CB486"),
    };
    const r = cableRequest({
      provider: "gotv",
      smartcard: "1234567890",
      customer: { name: "CHIDI", packageId: null, renewsOn: null },
      plan,
    });
    expect(r.target).toEqual({
      kind: "bill",
      category: "cable",
      billerCode: "BIL1",
      itemCode: "CB486",
      customer: "1234567890",
    });
  });
});
