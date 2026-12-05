import { describe, expect, it } from "vitest";
import { account, newAccount } from "./fixtures";
import { accountSchema } from "./schema";

describe("account fixtures", () => {
  it("match the shape the live service must return", () => {
    expect(() => accountSchema.parse(account)).not.toThrow();
    expect(() => accountSchema.parse(newAccount)).not.toThrow();
  });
});
