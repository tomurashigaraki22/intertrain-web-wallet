import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAutoLock } from "./use-vault";

function setup() {
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, ...renderHook(() => useAutoLock(), { wrapper }) };
}

describe("useAutoLock", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("warns 30 seconds before locking an idle app", () => {
    const { result } = setup();
    act(() => vi.advanceTimersByTime(4 * 60_000 + 31_000));
    expect(result.current.secondsLeft).toBe(29);
  });

  it("a tap cancels the warning and restarts the wait", () => {
    const { result } = setup();
    act(() => vi.advanceTimersByTime(4 * 60_000 + 40_000));
    expect(result.current.secondsLeft).not.toBeNull();
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    expect(result.current.secondsLeft).toBeNull();
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current.secondsLeft).toBeNull();
  });

  it("locks after five idle minutes", async () => {
    const { queryClient } = setup();
    await act(async () => {
      vi.advanceTimersByTime(5 * 60_000 + 1_000);
      await vi.runOnlyPendingTimersAsync();
    });
    expect(queryClient.getQueryData(["vault"])).toBeDefined();
  });
});
