import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice } from "@/api/mock-device";
import { getRecipients, resolveAccount, saveRecipient } from "./mock";

describe("bank transfers", () => {
  beforeEach(() => clearDevice("kash.mock.recipients.v1"));

  it("resolves a saved recipient to the saved name", async () => {
    await expect(
      resolveAccount({ accountNumber: "0123456789", bankId: "gtbank" })
    ).resolves.toEqual({
      name: "Tunde Bakare",
    });
  });

  it("resolves any other valid number to a name", async () => {
    const resolved = await resolveAccount({ accountNumber: "3045517782", bankId: "access" });
    expect(resolved.name.length).toBeGreaterThan(0);
  });

  it("reports an account that doesn't exist", async () => {
    await expect(resolveAccount({ accountNumber: "1234560000", bankId: "zenith" })).rejects.toThrow(
      "couldn't find this account"
    );
  });

  it("rejects an account number that isn't 10 digits", async () => {
    await expect(resolveAccount({ accountNumber: "12345", bankId: "zenith" })).rejects.toThrow();
  });

  it("saves a new recipient to the top without duplicating", async () => {
    const entry = { name: "Ngozi Adeyemi", accountNumber: "3045517782", bankId: "access" as const };
    await saveRecipient(entry);
    const saved = await saveRecipient(entry);
    expect(saved[0]).toMatchObject(entry);
    expect(
      saved.filter((recipient) => recipient.accountNumber === entry.accountNumber)
    ).toHaveLength(1);
    expect((await getRecipients())[0]).toMatchObject(entry);
  });
});
