import { describe, expect, it } from "vitest";
import { addressFits, estimateReceive, shortAddress, walletSendFee } from "./wallet";

describe("wallet address shapes", () => {
  it("accepts each network's address and refuses the others", () => {
    expect(addressFits("evm", " 0x11087F05d3925105a0ddE238Bb31A2686cd46aD3 ")).toBe(true);
    expect(addressFits("evm", "0x11087F05d3925105a0ddE238Bb31A2686cd46aD")).toBe(false);
    expect(addressFits("tron", "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE")).toBe(true);
    expect(addressFits("tron", "0x11087F05d3925105a0ddE238Bb31A2686cd46aD3")).toBe(false);
    expect(addressFits("solana", "So11111111111111111111111111111111111111112")).toBe(true);
    expect(addressFits("solana", "0x11087F05d3925105a0ddE238Bb31A2686cd46aD3")).toBe(false);
    expect(addressFits("solana", "")).toBe(false);
  });
});

describe("what they get", () => {
  it("takes the network cost off, then converts", () => {
    expect(
      estimateReceive(20_000_000n, "USDT", { perKash: 0.998, networkCost: 0.9, minutes: 2 })
    ).toBe("19.06 USDT");
    expect(
      estimateReceive(100_000_000n, "ETH", { perKash: 0.00031, networkCost: 0.1, minutes: 2 })
    ).toBe("0.030969 ETH");
  });

  it("never goes below zero", () => {
    expect(estimateReceive(500_000n, "USDT", { perKash: 1, networkCost: 0.9, minutes: 2 })).toBe(
      "0 USDT"
    );
  });

  it("shortens a long address", () => {
    expect(shortAddress("TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE")).toBe("TQn9Y2…bLSE");
  });
});

describe("wallet send fee", () => {
  it("is 0.25% with a floor and a ceiling", () => {
    expect(walletSendFee(20_000_000n)).toBe(300_000n);
    expect(walletSendFee(1_000_000_000n)).toBe(2_500_000n);
    expect(walletSendFee(100_000_000_000n)).toBe(100_000_000n);
  });
});
