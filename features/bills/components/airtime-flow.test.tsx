import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { billsApi } from "../api";
import type { BillCode } from "../api/schema";
import { AirtimeFlow } from "./airtime-flow";

vi.mock("./phone-step", () => ({
  PhoneStep: ({ onNext }: { onNext: (choice: unknown) => void }) => (
    <button type="button" onClick={() => onNext({ network: "mtn", phone: "08109046326" })}>
      Pick number
    </button>
  ),
}));

describe("AirtimeFlow", () => {
  afterEach(() => vi.restoreAllMocks());

  it("waits for the network instead of refusing when Review is tapped early", async () => {
    let ready: (bill: BillCode) => void = () => {};
    vi.spyOn(billsApi, "getAirtimeBill").mockReturnValue(
      new Promise<BillCode>((resolve) => {
        ready = resolve;
      })
    );
    const onReview = vi.fn();
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <AirtimeFlow availableKobo={1_000_000n} onExit={() => {}} onReview={onReview} />
      </QueryClientProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Pick number" }));
    fireEvent.click(screen.getByRole("button", { name: "₦200" }));
    fireEvent.click(screen.getByRole("button", { name: /Review/ }));
    expect(screen.queryByText("Still getting the network ready.")).not.toBeInTheDocument();
    ready({ billerCode: "BIL099", itemCode: "AT099" });
    await waitFor(() => expect(onReview).toHaveBeenCalledOnce());
    expect(onReview.mock.calls[0]![0]).toMatchObject({
      kobo: 20_000n,
      bill: { billerCode: "BIL099" },
    });
  });
});
