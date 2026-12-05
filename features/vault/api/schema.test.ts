import { describe, expect, it } from "vitest";
import { checkUsername, getVaultState } from "./mock";
import { usernameCheckSchema, vaultStateSchema } from "./schema";

describe("vault mock matches the contract", () => {
  it("returns a valid vault state", async () => {
    expect(vaultStateSchema.safeParse(await getVaultState()).success).toBe(true);
  });

  it("returns a valid username check, with suggestions when taken", async () => {
    const taken = usernameCheckSchema.parse(await checkUsername("ada"));
    expect(taken.isAvailable).toBe(false);
    expect(taken.suggestions.length).toBeGreaterThan(0);
  });
});
