import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { depositsApi } from "../api";
import { useOnrampQuote } from "./use-deposits";

function render(kobo: bigint) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useOnrampQuote(kobo), { wrapper });
}

describe("useOnrampQuote", () => {
  afterEach(() => vi.restoreAllMocks());

  it("does not ask for a quote below the ₦1,500 minimum", async () => {
    const quote = vi.spyOn(depositsApi, "getOnrampQuote");
    const { result } = render(25_000n);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(quote).not.toHaveBeenCalled();
    expect(result.current.isError).toBe(false);
  });

  it("asks for a quote from the minimum up", async () => {
    const quote = vi.spyOn(depositsApi, "getOnrampQuote");
    const { result } = render(150_000n);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(quote).toHaveBeenCalledWith(150_000n);
  });
});
