import { describe, expect, it } from "vitest";
import {
  cardBrand,
  cardDigits,
  checkCard,
  formatCardNumber,
  formatExpiry,
  parseExpiry,
  passesLuhn,
} from "./card";

const now = new Date(2026, 11, 6);

describe("card details", () => {
  it("keeps only digits, at most 19", () => {
    expect(cardDigits("5531 8866-5214 2950 9999 9")).toBe("5531886652142950999");
  });

  it("names the card from its first digits", () => {
    expect(cardBrand("4187427415564246")).toBe("Visa");
    expect(cardBrand("5531886652142950")).toBe("Mastercard");
    expect(cardBrand("2221000000000009")).toBe("Mastercard");
    expect(cardBrand("5061460410120223210")).toBe("Verve");
    expect(cardBrand("6011000000000004")).toBe("Card");
  });

  it("groups the number in fours", () => {
    expect(formatCardNumber("553188665214")).toBe("5531 8866 5214");
  });

  it("checks the number with Luhn", () => {
    expect(passesLuhn("4242424242424242")).toBe(true);
    expect(passesLuhn("4242424242424241")).toBe(false);
    expect(passesLuhn("424242")).toBe(false);
  });

  it("writes the expiry as MM/YY", () => {
    expect(formatExpiry("0932")).toBe("09/32");
    expect(formatExpiry("1")).toBe("1");
  });

  it("accepts a card until the end of its expiry month", () => {
    expect(parseExpiry("12/26", now)).toEqual({ month: "12", year: "26" });
    expect(parseExpiry("11/26", now)).toBeNull();
    expect(parseExpiry("13/30", now)).toBeNull();
  });

  it("says which fields need fixing", () => {
    expect(checkCard({ number: "4242424242424242", expiry: "09/32", cvv: "564" }, now)).toEqual([]);
    expect(
      checkCard({ number: "4242", expiry: "01/20", cvv: "5" }, now).map((p) => p.field)
    ).toEqual(["number", "expiry", "cvv"]);
  });
});
