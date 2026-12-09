import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice } from "@/api/mock-device";
import { ledgerEntries } from "@/api/mock-ledger";
import {
  getCardDeposit,
  getCardQuote,
  getOnrampQuote,
  quoteFor,
  startCardCharge,
  submitCardOtp,
  submitCardPin,
} from "./mock";

const mastercard = { number: "5531886652142950", expiryMonth: "09", expiryYear: "32", cvv: "564" };
const visa = { ...mastercard, number: "4242424242424242" };

describe("buying Kash with naira", () => {
  it("shows the ₦100 markup in the buy rate as the fee", () => {
    const quote = quoteFor(1_553_000n);
    expect(quote.kash).toBe(10_000_000n);
    expect(quote.fee).toBe(100_000n);
  });

  it("turns naira into Kash at the buy rate", async () => {
    const quote = await getOnrampQuote(2_000_000n);
    expect(quote.kash).toBe((2_000_000n * 1_000_000n) / 155_300n);
    expect(quote.expiresAt).toBeGreaterThan(Date.now());
  });

  it("refuses an empty amount", async () => {
    await expect(getOnrampQuote(0n)).rejects.toThrow("Enter an amount");
  });
});

describe("adding money by card", () => {
  beforeEach(() => {
    clearDevice("kash.mock.ledger.v1");
    clearDevice("kash.mock.card-deposits.v1");
  });

  it("adds a 1.5% card fee on top of the amount, with no cap", async () => {
    expect(await getCardQuote(500_000n)).toEqual({ kobo: 500_000n, fee: 7_500n, total: 507_500n });
    expect((await getCardQuote(50_000_000n)).fee).toBe(750_000n);
    expect((await getCardQuote(10_100n)).fee).toBe(152n);
  });

  it("asks for the PIN, then the OTP, then credits Spend once", async () => {
    const quote = await getCardQuote(500_000n);
    const pin = await startCardCharge({ pocket: "spend", quote, card: mastercard });
    expect(pin.next).toBe("pin");
    if (pin.next !== "pin") return;
    const otp = await submitCardPin(pin.depositId, "3310");
    expect(otp.next).toBe("otp");
    await expect(submitCardOtp(pin.depositId, "00000")).rejects.toThrow("didn't work");
    expect(ledgerEntries()).toHaveLength(0);
    const done = await submitCardOtp(pin.depositId, "12345");
    expect(done).toMatchObject({
      next: "done",
      deposit: { state: "delivered", kobo: 507_500n, fee: 7_500n, lands: 500_000n },
    });
    expect(ledgerEntries()).toHaveLength(1);
    expect(ledgerEntries()[0]).toMatchObject({
      pocket: "spendable",
      kobo: 500_000n,
      direction: "in",
      status: "success",
      detail: "Mastercard •••• 2950",
    });
  });

  it("sends a Visa to 3D Secure and finishes when it comes back", async () => {
    const quote = await getCardQuote(500_000n);
    const step = await startCardCharge({ pocket: "spend", quote, card: visa });
    expect(step.next).toBe("redirect");
    if (step.next !== "redirect") return;
    expect(step.url).toBe(`/add-money/?deposit=${step.depositId}`);
    expect((await getCardDeposit(step.depositId)).state).toBe("delivered");
  });

  it("shows a decline and credits nothing", async () => {
    const quote = await getCardQuote(500_000n);
    const step = await startCardCharge({
      pocket: "spend",
      quote,
      card: { ...mastercard, cvv: "000" },
    });
    expect(step).toMatchObject({ next: "done", deposit: { state: "failed" } });
    expect(ledgerEntries()).toHaveLength(0);
  });

  it("keeps a Kash purchase in progress until Onswitch delivers", async () => {
    const quote = await getCardQuote(2_000_000n);
    const pin = await startCardCharge({ pocket: "kash", quote, card: mastercard });
    if (pin.next !== "pin") throw new Error("expected the PIN step");
    await submitCardPin(pin.depositId, "3310");
    const done = await submitCardOtp(pin.depositId, "12345");
    expect(done).toMatchObject({
      next: "done",
      deposit: { state: "charging", kobo: 2_030_000n, kash: quoteFor(2_000_000n).kash },
    });
    expect(ledgerEntries()).toHaveLength(0);
  });

  it("refuses a number that fails the check", async () => {
    const quote = await getCardQuote(500_000n);
    await expect(
      startCardCharge({
        pocket: "spend",
        quote,
        card: { ...mastercard, number: "5531886652142951" },
      })
    ).rejects.toThrow("Check the card number");
  });
});
