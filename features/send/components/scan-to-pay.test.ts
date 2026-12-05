import { describe, expect, it } from "vitest";
import { usernameFromCode } from "./scan-to-pay";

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
