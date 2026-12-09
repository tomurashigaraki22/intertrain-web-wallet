import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { depositsApi } from "../api";
import { GiveFlow } from "./give-flow";

function show() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <GiveFlow />
    </QueryClientProvider>
  );
}

const gift = {
  giftId: "g1",
  account: { accountNumber: "0123456789", accountName: "Kash / Offering", bankName: "Wema Bank" },
  kobo: 500_000n,
  expiresAt: "2026-12-06T10:30:00.000Z",
};

describe("GiveFlow", () => {
  afterEach(() => vi.restoreAllMocks());

  it("moves on with a suggested amount", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "₦2,000" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("heading", { name: "Who's it from?" })).toBeInTheDocument();
  });

  it("takes large gifts with no upper limit", () => {
    show();
    for (const digit of ["2", "5", "0", "0", "0", "0", "0", "0"])
      fireEvent.click(screen.getByRole("button", { name: digit }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("heading", { name: "Who's it from?" })).toBeInTheDocument();
  });

  it("records 'I've paid' and thanks the giver without waiting for the bank", async () => {
    const create = vi.spyOn(depositsApi, "createGift").mockResolvedValue(gift);
    const paid = vi.spyOn(depositsApi, "markGiftPaid").mockResolvedValue();
    show();
    fireEvent.click(screen.getByRole("button", { name: "₦5,000" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Ada" } });
    fireEvent.click(screen.getByRole("button", { name: /Get account details/ }));
    expect(await screen.findByText("0123456789")).toBeInTheDocument();
    expect(create).toHaveBeenCalledWith({ kobo: 500_000n, name: "Ada", note: "" });
    fireEvent.click(screen.getByRole("button", { name: /I've paid/ }));
    expect(await screen.findByRole("status")).toHaveTextContent("Thank you");
    expect(screen.getByText(/once it lands/)).toHaveTextContent(
      "We'll receive your offering of ₦5,000.00 once it lands."
    );
    expect(paid).toHaveBeenCalledWith("g1");
  });

  it("keeps the giver on the account screen when recording fails", async () => {
    vi.spyOn(depositsApi, "createGift").mockResolvedValue(gift);
    vi.spyOn(depositsApi, "markGiftPaid").mockRejectedValue(new Error("We couldn't reach Kash."));
    show();
    fireEvent.click(screen.getByRole("button", { name: "₦5,000" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: /Get account details/ }));
    fireEvent.click(await screen.findByRole("button", { name: /I've paid/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't reach Kash.");
    expect(screen.getByText("0123456789")).toBeInTheDocument();
  });
});
