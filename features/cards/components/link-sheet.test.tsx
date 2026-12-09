import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cardsApi } from "../api";
import type { LiveCardAccount } from "../api/schema";
import type * as CardTapModule from "@/lib/card-tap";
import { LinkSheet } from "./cards-tab";

vi.mock("@/lib/card-tap", async (actual) => ({
  ...(await actual<typeof CardTapModule>()),
  canReadTaps: () => true,
  readTap: () => Promise.resolve({ generation: 1, p: "A".repeat(32), c: "b".repeat(16) }),
}));

const account = { enabled: true, pinSet: false } as unknown as LiveCardAccount;

describe("LinkSheet", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows why linking failed instead of a generic message", async () => {
    vi.spyOn(cardsApi, "runCardAction").mockRejectedValue(
      new Error("This card has no PIN yet. Set one in Kash first.")
    );
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <LinkSheet account={account} isOpen onClose={() => {}} />
      </QueryClientProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Start reading" }));
    for (const digit of ["1", "2", "3", "4"])
      fireEvent.click(await screen.findByRole("button", { name: digit }));
    expect(
      await screen.findByText("This card has no PIN yet. Set one in Kash first.")
    ).toBeInTheDocument();
    expect(screen.queryByText("That didn't work. Tap the card again.")).toBeNull();
  });
});
