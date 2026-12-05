import { beforeEach, describe, expect, it } from "vitest";
import {
  approveWithPin,
  changePin,
  createWallet,
  forgetWallet,
  getVaultState,
  setPasskey,
} from "./mock";

const pin = "4829";

describe("security settings", () => {
  beforeEach(async () => {
    await forgetWallet();
    await createWallet({ firstName: "Ada", username: "adaobi", pin, hasPasskey: true });
  });

  it("changes the PIN when the current one is right", async () => {
    await changePin(pin, "7316");
    await expect(approveWithPin(pin)).rejects.toThrow("Wrong PIN");
    expect((await approveWithPin("7316")).method).toBe("pin");
  });

  it("keeps the old PIN when the current one is wrong, and counts the try", async () => {
    await expect(changePin("0000", "7316")).rejects.toThrow("Wrong PIN. 4 tries left.");
    expect((await approveWithPin(pin)).method).toBe("pin");
  });

  it("refuses a new PIN that isn't four digits", async () => {
    await expect(changePin(pin, "12")).rejects.toThrow("4 digits");
  });

  it("turns the passkey off and on", async () => {
    expect((await setPasskey(false)).hasPasskey).toBe(false);
    expect((await getVaultState()).hasPasskey).toBe(false);
    expect((await setPasskey(true)).hasPasskey).toBe(true);
  });
});
