import { describe, expect, it } from "vitest";
import { recents } from "./fixtures";
import { recentsSchema } from "./schema";

describe("recent people fixtures", () => {
  it("match the shape the live service must return", () => {
    expect(() => recentsSchema.parse(recents)).not.toThrow();
  });
});
