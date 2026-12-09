import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDevice } from "@/api/mock-device";
import { depositsApi } from "../api";
import type * as savedCards from "../lib/saved-cards";
import { listSavedCards, saveCard } from "../lib/saved-cards";
import { AddMoneyFlow } from "./add-money-flow";

// jsdom has no IndexedDB, so the phone's card key is a key made for the test
vi.mock("../lib/saved-cards", async (actual) => {
  const real = await actual<typeof savedCards>();
  const key = crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  return {
    ...real,
    saveCard: (card: Parameters<typeof real.saveCard>[0]) => real.saveCard(card, () => key),
    openSavedCard: (id: string) => real.openSavedCard(id, () => key),
  };
});

function show() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <AddMoneyFlow onExit={() => {}} onDone={() => {}} />
    </QueryClientProvider>
  );
}

// these card tests pay into Spend; Kash is the default and is chosen first
function toSpend() {
  fireEvent.click(screen.getByRole("button", { name: /Debit card/ }));
  fireEvent.click(screen.getByRole("radio", { name: "Into Spend" }));
}

// $5 at the mock's ₦1,553 per dollar is ₦7,765, plus the 1.5% card fee
async function toCardDetails() {
  toSpend();
  fireEvent.click(screen.getByRole("button", { name: "5" }));
  await screen.findByText(/You pay ₦7,881.48 · card fee ₦116.48/, {}, { timeout: 3000 });
  fireEvent.click(screen.getByRole("button", { name: /Continue to card details/ }));
  await screen.findByRole("heading", { name: "Card details" });
}

function typeCard(number: string, cvv = "564", pay: RegExp = /Pay ₦7,881/) {
  fireEvent.change(screen.getByLabelText("Card number"), { target: { value: number } });
  fireEvent.change(screen.getByLabelText("Expiry"), { target: { value: "0932" } });
  fireEvent.change(screen.getByLabelText("CVV"), { target: { value: cvv } });
  fireEvent.click(screen.getByRole("button", { name: pay }));
}

describe("AddMoneyFlow by debit card", () => {
  beforeEach(() => {
    clearDevice("kash.mock.ledger.v1");
    clearDevice("kash.mock.card-deposits.v1");
    localStorage.clear();
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows bank transfer through Phoenix Bank as coming soon", () => {
    show();
    const bank = screen.getByRole("button", { name: /Bank transfer/ });
    expect(bank).toBeDisabled();
    expect(bank).toHaveTextContent("Phoenix Bank");
    expect(bank).toHaveTextContent("Coming soon");
  });

  it("puts the money in Kash ESP unless Spend is picked", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: /Debit card/ }));
    expect(screen.getByRole("radio", { name: "Into Kash ESP" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByRole("radio", { name: "Into Spend" })).toHaveAttribute(
      "aria-checked",
      "false"
    );
  });

  it("asks for at least $5", () => {
    show();
    toSpend();
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    fireEvent.click(screen.getByRole("button", { name: /Continue to card details/ }));
    expect(screen.getByText("Add at least $5.")).toBeInTheDocument();
  });

  it("offers dollar amounts on both tabs", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: /Debit card/ }));
    const labels = ["$5", "$10", "$100", "$500", "$1k", "$5k"];
    for (const label of labels) expect(screen.getByRole("button", { name: label })).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: "Into Spend" }));
    for (const label of labels) expect(screen.getByRole("button", { name: label })).toBeVisible();
  });

  it("prices a dollar choice in naira and shows the Kash it buys", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: /Debit card/ }));
    fireEvent.click(screen.getByRole("button", { name: "$5" }));
    expect(
      await screen.findByText(/You pay ₦7,960.65 · card fee ₦117.65/, {}, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(screen.getByText("5.00 Kash")).toBeInTheDocument();
    expect(screen.getByText("$1 = ₦1,568.53")).toBeInTheDocument();
  });

  it("buys exactly the Kash chosen, with every fee on top", async () => {
    const start = vi.spyOn(depositsApi, "startCardCharge");
    show();
    fireEvent.click(screen.getByRole("button", { name: /Debit card/ }));
    fireEvent.click(screen.getByRole("button", { name: "$5" }));
    await screen.findByText(/You pay ₦7,960.65 · card fee ₦117.65/, {}, { timeout: 3000 });
    fireEvent.click(screen.getByRole("button", { name: /Continue to card details/ }));
    await screen.findByRole("heading", { name: "Card details" });
    typeCard("5531 8866 5214 2950", "564", /Pay ₦7,960/);
    expect(start).toHaveBeenCalledWith(
      expect.objectContaining({
        pocket: "kash",
        kash: 5_000_000n,
        quote: expect.objectContaining({ total: 796_065n }),
      })
    );
  });

  it("shows dollars on Spend too, with the naira it lands as", async () => {
    show();
    toSpend();
    fireEvent.click(screen.getByRole("button", { name: "$10" }));
    expect(await screen.findByText("$10.00", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText(/lands in Spend as ₦15,530.00/)).toBeInTheDocument();
  });

  it("checks the card before sending it", async () => {
    const start = vi.spyOn(depositsApi, "startCardCharge");
    show();
    await toCardDetails();
    typeCard("5531886652142951");
    expect(screen.getByText("Check the card number.")).toBeInTheDocument();
    expect(start).not.toHaveBeenCalled();
  });

  it("charges the card after its PIN and OTP and lands the money in Spend", async () => {
    const start = vi.spyOn(depositsApi, "startCardCharge");
    show();
    await toCardDetails();
    typeCard("5531 8866 5214 2950");
    expect(start).toHaveBeenCalledWith({
      pocket: "spend",
      quote: { kobo: 776_500n, fee: 11_648n, total: 788_148n },
      card: { number: "5531886652142950", expiryMonth: "09", expiryYear: "32", cvv: "564" },
    });
    await screen.findByRole("heading", { name: "Enter your card PIN" }, { timeout: 2000 });
    for (const digit of ["3", "3", "1", "0"]) {
      fireEvent.click(screen.getByRole("button", { name: digit }));
    }
    await screen.findByRole("heading", { name: "Enter the code" }, { timeout: 2000 });
    fireEvent.change(screen.getByLabelText("Code from your bank"), { target: { value: "12345" } });
    fireEvent.click(screen.getByRole("button", { name: /Confirm/ }));
    expect(await screen.findByRole("status", {}, { timeout: 2000 })).toHaveTextContent(
      "Your money has landed"
    );
    expect(screen.getByText("Mastercard •••• 2950")).toBeInTheDocument();
  });

  it("saves the card once the charge goes through", async () => {
    show();
    await toCardDetails();
    expect(screen.getByRole("switch", { name: "Save this card for next time" })).toBeChecked();
    typeCard("5531 8866 5214 2950");
    await screen.findByRole("heading", { name: "Enter your card PIN" }, { timeout: 2000 });
    for (const digit of ["3", "3", "1", "0"]) {
      fireEvent.click(screen.getByRole("button", { name: digit }));
    }
    await screen.findByRole("heading", { name: "Enter the code" }, { timeout: 2000 });
    fireEvent.change(screen.getByLabelText("Code from your bank"), { target: { value: "12345" } });
    fireEvent.click(screen.getByRole("button", { name: /Confirm/ }));
    await screen.findByRole("status", {}, { timeout: 2000 });
    await waitFor(() =>
      expect(listSavedCards()).toEqual([
        expect.objectContaining({ brand: "Mastercard", last4: "2950", expiryYear: "32" }),
      ])
    );
  });

  it("does not save a declined card", async () => {
    show();
    await toCardDetails();
    typeCard("5531886652142950", "000");
    await screen.findByText(/declined this card/, {}, { timeout: 2000 });
    expect(listSavedCards()).toEqual([]);
  });

  it("pays with a saved card after only its CVV", async () => {
    await saveCard({ number: "5531886652142950", expiryMonth: "09", expiryYear: "32" });
    const start = vi.spyOn(depositsApi, "startCardCharge");
    show();
    toSpend();
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    await screen.findByText(/You pay ₦7,881.48/, {}, { timeout: 3000 });
    fireEvent.click(screen.getByRole("button", { name: /Continue to card details/ }));
    await screen.findByRole("heading", { name: "Pay with" });
    expect(screen.getByRole("radio", { name: /Mastercard •••• 2950/ })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.queryByLabelText("Card number")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("CVV"), { target: { value: "564" } });
    fireEvent.click(screen.getByRole("button", { name: /Pay ₦7,881/ }));
    await waitFor(() =>
      expect(start).toHaveBeenCalledWith({
        pocket: "spend",
        quote: { kobo: 776_500n, fee: 11_648n, total: 788_148n },
        card: { number: "5531886652142950", expiryMonth: "09", expiryYear: "32", cvv: "564" },
      })
    );
  });

  it("asks before removing a saved card", async () => {
    await saveCard({ number: "5531886652142950", expiryMonth: "09", expiryYear: "32" });
    show();
    toSpend();
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    await screen.findByText(/You pay ₦7,881.48/, {}, { timeout: 3000 });
    fireEvent.click(screen.getByRole("button", { name: /Continue to card details/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Remove Mastercard ending 2950" }));
    expect(listSavedCards()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Keep" }));
    expect(listSavedCards()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Remove Mastercard ending 2950" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(listSavedCards()).toEqual([]);
    expect(screen.getByRole("heading", { name: "Card details" })).toBeInTheDocument();
  });

  it("shows a decline with a way to try again", async () => {
    show();
    await toCardDetails();
    typeCard("5531886652142950", "000");
    expect(await screen.findByRole("status", {}, { timeout: 2000 })).toHaveTextContent(
      "Payment didn't go through"
    );
    expect(screen.getByText(/declined this card/)).toBeInTheDocument();
    expect(screen.getByText("Not charged")).toBeInTheDocument();
    expect(screen.queryByText("Charged")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("heading", { name: "How much?" })).toBeInTheDocument();
  });

  it("asks for a different card when the bank has stopped this one", async () => {
    show();
    await toCardDetails();
    typeCard("5531886652142950", "059");
    expect(await screen.findByRole("status", {}, { timeout: 2000 })).toHaveTextContent(
      "Payment didn't go through"
    );
    expect(screen.getByText(/Your bank flagged this payment/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Use another card" }));
    expect(screen.getByRole("heading", { name: "Card details" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Mastercard •••• 2950 is paused for today");
    expect(screen.getByLabelText("Card number")).toHaveValue("");
    expect(screen.getByRole("button", { name: /Pay ₦7,881/ })).toBeInTheDocument();
  });

  it("says why when card payments are off", async () => {
    vi.spyOn(depositsApi, "getCardQuote").mockRejectedValue(
      new Error("Adding money by card is not available right now.")
    );
    show();
    toSpend();
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    expect(
      await screen.findByText(
        "Adding money by card is not available right now.",
        {},
        { timeout: 3000 }
      )
    ).toBeInTheDocument();
  });

  it("stays on the card and says why when the charge can't start", async () => {
    vi.spyOn(depositsApi, "startCardCharge").mockRejectedValue(
      new Error("We couldn't reach Kash. Check your connection and try again.")
    );
    show();
    await toCardDetails();
    typeCard("5531886652142950");
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn't reach Kash");
    expect(screen.getByRole("heading", { name: "Card details" })).toBeInTheDocument();
  });
});
