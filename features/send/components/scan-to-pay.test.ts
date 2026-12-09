import { describe, expect, it } from "vitest";
import { pairCodeFromCode, usernameFromCode } from "./scan-to-pay";

describe("reading a Kash code", () => {
  it("reads the username from a Kash code", () => {
    expect(usernameFromCode("kash:@AdaObi")).toBe("adaobi");
    expect(usernameFromCode("kash:tundeb")).toBe("tundeb");
  });

  it("ignores codes that aren't Kash codes", () => {
    expect(usernameFromCode("https://example.com")).toBeNull();
    expect(usernameFromCode("kash:@a")).toBeNull();
  });
});

describe("reading a business pairing code", () => {
  it("reads the code from a pairing link", () => {
    expect(
      pairCodeFromCode("https://intertrain.worldstreetgold.com/business/pair/?code=AB12CD34EF")
    ).toBe("AB12CD34EF");
  });

  it("ignores other links and Kash codes", () => {
    expect(pairCodeFromCode("https://example.com/?code=AB12CD34EF")).toBeNull();
    expect(pairCodeFromCode("kash:@adaobi")).toBeNull();
  });
});
