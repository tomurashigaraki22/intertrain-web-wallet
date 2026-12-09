import { describe, expect, it } from "vitest";
import { seal, unseal } from "./seal";

describe("sealing the phrase with the PIN", () => {
  it("opens with the right PIN and not with a wrong one", async () => {
    const sealed = await seal("expand frame copy", "4829");
    expect(sealed.data).not.toContain("expand");
    expect(await unseal(sealed, "4829")).toBe("expand frame copy");
    expect(await unseal(sealed, "4828")).toBeNull();
  }, 20_000);

  it("seals the same phrase differently each time", async () => {
    const [first, second] = await Promise.all([seal("same", "1111"), seal("same", "1111")]);
    expect(first.data).not.toBe(second.data);
  }, 20_000);
});
