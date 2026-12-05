import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice, writeDevice } from "@/api/mock-device";
import { getRecipients, resolveAccount, saveRecipient } from "./mock";

describe("bank transfers", () => {
  beforeEach(() => clearDevice("kash.mock.recipients.v1"));

  it("moves a recipient saved with a dropped bank onto Phoenix MFB", async () => {
    writeDevice("kash.mock.recipients.v1", [
      { id: "r-old", name: "Tunde Bakare", accountNumber: "0123456789", bankId: "gtbank" },
    ]);
    expect((await getRecipients())[0]?.bankId).toBe("phoenix");
  });

  it("resolves a saved recipient to the saved name", async () => {
    await expect(
      resolveAccount({ accountNumber: "0123456789", bankId: "phoenix" })
    ).resolves.toEqual({
      name: "Tunde Bakare",
    });
  });

  it("resolves any other valid number to a name", async () => {
    const resolved = await resolveAccount({ accountNumber: "3045517782", bankId: "phoenix" });
    expect(resolved.name.length).toBeGreaterThan(0);
  });

  it("reports an account that doesn't exist", async () => {
    await expect(
      resolveAccount({ accountNumber: "1234560000", bankId: "phoenix" })
    ).rejects.toThrow("couldn't find this account");
  });

  it("rejects an account number that isn't 10 digits", async () => {
    await expect(resolveAccount({ accountNumber: "12345", bankId: "phoenix" })).rejects.toThrow();
  });

  it("saves a new recipient to the top without duplicating", async () => {
    const entry = {
      name: "Ngozi Adeyemi",
      accountNumber: "3045517782",
      bankId: "phoenix" as const,
    };
    await saveRecipient(entry);
    const saved = await saveRecipient(entry);
    expect(saved[0]).toMatchObject(entry);
    expect(
      saved.filter((recipient) => recipient.accountNumber === entry.accountNumber)
    ).toHaveLength(1);
    expect((await getRecipients())[0]).toMatchObject(entry);
  });
});
