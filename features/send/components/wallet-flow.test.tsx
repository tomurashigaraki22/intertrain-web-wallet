import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendApi } from "../api";
import { walletNetworks, walletPrices } from "../api/fixtures";
import { WalletFlow } from "./wallet-flow";

const TRON = "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE";

function show(availableKash: bigint | null = 100_000_000n) {
  const onReview = vi.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <WalletFlow availableKash={availableKash} onExit={() => {}} onReview={onReview} />
    </QueryClientProvider>
  );
  return onReview;
}

function priced() {
  vi.spyOn(sendApi, "getWalletNetworks").mockResolvedValue(walletNetworks);
  vi.spyOn(sendApi, "getWalletPrice").mockImplementation((_chain, token) =>
    Promise.resolve(walletPrices[token]!)
  );
}

async function toAmount() {
  fireEvent.click(await screen.findByRole("button", { name: /Tron/ }));
  fireEvent.click(await screen.findByRole("button", { name: /USDT/ }));
  const field = screen.getByLabelText("Wallet address");
  fireEvent.change(field, { target: { value: "0x11087F05d3925105a0ddE238Bb31A2686cd46aD3" } });
  fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
  expect(screen.getByText(/isn't a Tron address/)).toBeInTheDocument();
  fireEvent.change(field, { target: { value: TRON } });
  fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
  await screen.findByText("How much?");
}

const type = (digits: string) => {
  for (const key of digits) fireEvent.click(screen.getByRole("button", { name: key }));
};

describe("WalletFlow", () => {
  afterEach(() => vi.restoreAllMocks());

  it("goes network, token, address, amount, and shows what they get", async () => {
    priced();
    const onReview = show();
    await toAmount();
    type("20");
    await screen.findByText("≈ 19.06 USDT");
    fireEvent.click(screen.getByRole("button", { name: /Review/ }));
    await waitFor(() => expect(onReview).toHaveBeenCalledOnce());
    expect(onReview.mock.calls[0]![0]).toMatchObject({
      network: { chainId: 728126428 },
      token: { symbol: "USDT" },
      address: TRON,
      kash: 20_000_000n,
    });
  });

  it("refuses less than the minimum, and more than Kash ESP holds with the fee", async () => {
    priced();
    const onReview = show(20_100_000n);
    await toAmount();
    type("4");
    fireEvent.click(screen.getByRole("button", { name: /Review/ }));
    expect(await screen.findByText("Send at least 5.00 Kash to a wallet.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    type("20");
    fireEvent.click(screen.getByRole("button", { name: /Review/ }));
    expect(
      await screen.findByText("That and the fee come to more than you have in Kash ESP.")
    ).toBeInTheDocument();
    expect(onReview).not.toHaveBeenCalled();
  });

  it("skips the token step when a network has one token", async () => {
    priced();
    show();
    fireEvent.click(await screen.findByRole("button", { name: /Arbitrum/ }));
    expect(await screen.findByText("Their USDC address on Arbitrum.")).toBeInTheDocument();
  });

  it("says so when no network can be reached", async () => {
    vi.spyOn(sendApi, "getWalletNetworks").mockResolvedValueOnce({
      ...walletNetworks,
      networks: [],
    });
    show();
    expect(await screen.findByText(/isn't available right now/)).toBeInTheDocument();
  });

  it("shows the error with a retry", async () => {
    vi.spyOn(sendApi, "getWalletNetworks").mockRejectedValue(new Error("We couldn't reach Kash."));
    show();
    expect(await screen.findByText("We couldn't reach Kash.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
