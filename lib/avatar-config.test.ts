import { describe, expect, it } from "vitest";
import { avatarConfig } from "./avatar-config";

describe("avatarConfig", () => {
  it("gives the same face for the same username", () => {
    expect(avatarConfig("adaobi")).toEqual(avatarConfig("adaobi"));
  });

  it("gives different people different faces", () => {
    const faces = new Set(
      ["adaobi", "tundeb", "chioma", "emeka", "zainab"].map((seed) =>
        JSON.stringify(avatarConfig(seed))
      )
    );
    expect(faces.size).toBe(5);
  });
});
