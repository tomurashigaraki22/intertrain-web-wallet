import { describe, expect, it } from "vitest";
import { addressRows } from "./address";

describe("address rows", () => {
  it("keeps 0x apart and splits the rest into two even rows of fours", () => {
    expect(addressRows("0xd3dbd29750966b1a70670a14a393f5ed329daea3")).toEqual([
      ["0x", "d3db", "d297", "5096", "6b1a", "7067"],
      ["0a14", "a393", "f5ed", "329d", "aea3"],
    ]);
  });

  it("groups addresses without a prefix from the start", () => {
    expect(addressRows("TXYZabcd1234")).toEqual([["TXYZ", "abcd"], ["1234"]]);
  });
});
