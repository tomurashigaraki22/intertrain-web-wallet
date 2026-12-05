import { describe, expect, it } from "vitest";
import {
  dollarsToKash,
  formatKash,
  formatMoney,
  formatMoneyWhole,
  kashToMinor,
  moneyParts,
  nairaParts,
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
    expect(nairaParts(128_443_204n)).toEqual({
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
  });

  it("turns a typed dollar amount into exact Kash units", () => {
    expect(dollarsToKash(12.5)).toBe(12_500_000n);
    expect(dollarsToKash(0.1 + 0.2)).toBe(300_000n);
  });
});
