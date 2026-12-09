import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useSpendableCurrency } from "./use-spendable-currency";

describe("useSpendableCurrency", () => {
  afterEach(() => localStorage.clear());

  it("shows Spend in dollars even where naira was saved before dollars were offered", () => {
    localStorage.setItem("kash.spendable-currency", "NGN");
    const { result } = renderHook(() => useSpendableCurrency());
    expect(result.current.currency).toBe("USD");
  });

  it("keeps naira once the person picks it", () => {
    const { result } = renderHook(() => useSpendableCurrency());
    act(() => result.current.setCurrency("NGN"));
    expect(result.current.currency).toBe("NGN");
  });
});
