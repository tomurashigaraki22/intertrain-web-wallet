import { describe, expect, it } from "vitest";
import {
  amountToEspees,
  amountToKash,
  espeesForNaira,
  formatEspees,
  formatKash,
  formatKashWhole,
  formatMoney,
  formatMoneyWhole,
  kashToMinor,
  minorToKash,
  moneyParts,
  nairaForDollars,
  nairaForEspees,
} from "./money";

describe("money", () => {
  it("values Kash in any currency's minor units at the given rate", () => {
    expect(kashToMinor(831_240_000n, 154_520n)).toBe(128_443_204n);
    expect(kashToMinor(831_240_000n, 100n)).toBe(83_124n);
    expect(kashToMinor(831_240_000n, 12_945n)).toBe(10_760_401n);
  });

  it("formats money with the currency's symbol and grouped digits", () => {
    expect(formatMoney("NGN", 128_443_204n)).toBe("₦1,284,432.04");
    expect(formatMoney("USD", 83_124n)).toBe("$831.24");
    expect(formatMoney("KES", 10_760_401n)).toBe("KSh 107,604.01");
    expect(formatMoney("NGN", -250_000n)).toBe("-₦2,500.00");
  });

  it("splits money so the cents can be shown smaller", () => {
    expect(moneyParts("NGN", 128_443_204n)).toEqual({
      symbol: "₦",
      sign: "",
      whole: "₦1,284,432",
      fraction: ".04",
    });
    expect(moneyParts("GHS", 5n).whole).toBe("GH₵0");
  });

  it("rounds a reference amount down to whole units", () => {
    expect(formatMoneyWhole("NGN", 128_443_204n)).toBe("₦1,284,432");
  });

  it("formats Kash to two decimals", () => {
    expect(formatKash(831_240_000n)).toBe("831.24 Kash");
    expect(formatKash(0n)).toBe("0.00 Kash");
    expect(formatKashWhole(4_974_700_000n)).toBe("4,974 Kash");
  });

  it("turns a typed dollar amount into exact Kash units", () => {
    expect(amountToKash(12.5)).toBe(12_500_000n);
    expect(amountToKash(0.1 + 0.2)).toBe(300_000n);
  });
});

describe("minorToKash", () => {
  it("gives back exactly the same naira through kashToMinor", () => {
    for (const rate of [154_520n, 144_814n, 100n, 999_999n])
      for (const kobo of [0n, 1n, 150_000n, 2_999_999n, 123_456_789n])
        expect(kashToMinor(minorToKash(kobo, rate), rate)).toBe(kobo);
  });
});

describe("nairaForDollars", () => {
  it("charges whole naira, rounded up so the dollars are always covered", () => {
    expect(nairaForDollars(5n, 155_300n)).toBe(776_500n);
    expect(nairaForDollars(5n, 156_793n)).toBe(784_000n);
    expect(nairaForDollars(5_000n, 156_793n)).toBe(783_965_000n);
    expect(nairaForDollars(0n, 156_793n)).toBe(0n);
  });

  it("prices Espees in naira, rounding the naira up the way the market does", () => {
    expect(nairaForEspees(1_250n, 150_000n)).toBe(1_875_000n);
    expect(nairaForEspees(1n, 33_333n)).toBe(334n);
    expect(espeesForNaira(1_500_000n, 150_000n)).toBe(1_000n);
    expect(espeesForNaira(100_000n, 150_000n)).toBe(66n);
  });

  it("reads and shows Espees in hundredths", () => {
    expect(amountToEspees(12.5)).toBe(1_250n);
    expect(formatEspees(1_234_550n)).toBe("12,345.50 Espees");
    expect(formatEspees(100n)).toBe("1.00 Espee");
  });
});
