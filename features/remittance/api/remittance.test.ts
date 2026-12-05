import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice } from "@/api/mock-device";
import { corridors, rates } from "./fixtures";
import { getAbroadQuote, getAbroadRecipients, saveAbroadRecipient } from "./mock";
import { quoteFor } from "./quote";
import { recipientProblems } from "./validate";

const ghana = corridors.find((corridor) => corridor.id === "GH")!;
const uk = corridors.find((corridor) => corridor.id === "GB")!;

describe("send abroad quotes", () => {
  it("charges half a percent and converts what is sent at the corridor rate", () => {
    const quote = quoteFor(ghana, 10_500_000n, rates.GH);
    expect(quote.feeKobo).toBe(52_500n);
    expect(quote.totalKobo).toBe(10_552_500n);
    // ₦105,000 at ₦105 per cedi is GH₵1,000.00
    expect(quote.receiveMinor).toBe(100_000n);
  });

  it("quotes through the api for a known country", async () => {
    const quote = await getAbroadQuote({ corridor: "GB", kobo: 2_085_000_000n });
    expect(quote.receiveMinor).toBe(100_000n);
    expect(quote.arrives).toBe(uk.arrives);
  });
});

describe("send abroad recipients", () => {
  beforeEach(() => clearDevice("kash.mock.abroad-recipients.v1"));

  it("asks for a full name, the network and a real Ghana number", () => {
    expect(
      recipientProblems(ghana, {
        name: "Kofi",
        method: "mobile_money",
        provider: null,
        account: "024",
      })
    ).toEqual({
      name: "Enter their full name, as it shows on the account.",
      provider: "Pick their mobile money network.",
      account: "Ghana mobile numbers have 10 digits, like 024 123 4567.",
    });
  });

  it("accepts a complete UK account with its sort code", () => {
    expect(
      recipientProblems(uk, {
        name: "Ada Obi",
        method: "bank",
        provider: null,
        account: "12345678",
        sortCode: "200000",
      })
    ).toEqual({});
  });

  it("saves a recipient once, even when the same account is saved again", async () => {
    const input = {
      name: "Ama Owusu",
      corridor: "GH" as const,
      method: "bank" as const,
      provider: "GCB Bank",
      account: "1234567890",
    };
    await saveAbroadRecipient(input);
    const saved = await saveAbroadRecipient({ ...input, name: "Ama K. Owusu" });
    expect(saved.filter((item) => item.account === "1234567890")).toHaveLength(1);
    expect((await getAbroadRecipients())[0]?.name).toBe("Ama K. Owusu");
  });
});
