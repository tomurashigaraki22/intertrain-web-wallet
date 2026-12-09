import { beforeEach, describe, expect, it } from "vitest";
import { RECOVERY_PHRASE } from "./fixtures";
import {
  confirmBackup,
  createWallet,
  forgetWallet,
  getVaultState,
  isValidPhrase,
  lock,
  restoreWallet,
  unlockWithPin,
} from "./mock";

const pin = "4829";

describe("the mocked vault", () => {
  beforeEach(async () => {
    await forgetWallet();
  });

  it("starts with no wallet on the phone", async () => {
    expect((await getVaultState()).status).toBe("none");
  });

  it("creates a wallet that is unlocked and not yet backed up", async () => {
    const state = await createWallet({
      firstName: "Ada",
      username: "adaobi",
      pin,
      hasPasskey: true,
    });
    expect(state).toMatchObject({ status: "unlocked", username: "adaobi", isBackedUp: false });
  });

  it("unlocks with the right PIN and counts down wrong ones", async () => {
    await createWallet({ firstName: "Ada", username: "adaobi", pin, hasPasskey: false });
    await lock();
    await expect(unlockWithPin("0000")).rejects.toThrow("4 tries left");
    expect((await unlockWithPin(pin)).status).toBe("unlocked");
  });

  it("locks out after five wrong PINs", async () => {
    await createWallet({ firstName: "Ada", username: "adaobi", pin, hasPasskey: false });
    await lock();
    for (let attempt = 0; attempt < 4; attempt++) await unlockWithPin("1111").catch(() => {});
    await expect(unlockWithPin("1111")).rejects.toThrow("Too many wrong tries");
    await expect(unlockWithPin(pin)).rejects.toThrow("Too many wrong tries");
  });

  it("restores from a valid phrase and refuses a wrong one", async () => {
    expect(isValidPhrase(RECOVERY_PHRASE.join(" "))).toBe(true);
    expect(isValidPhrase("one two three")).toBe(false);
    await expect(
      restoreWallet({
        phrase: "one two three",
        firstName: "Ada",
        username: "adaobi",
        pin,
        hasPasskey: false,
      })
    ).rejects.toThrow("isn't valid");
    const state = await restoreWallet({
      phrase: RECOVERY_PHRASE.join(" "),
      firstName: "Ada",
      username: "adaobi",
      pin,
      hasPasskey: false,
    });
    expect(state.status).toBe("unlocked");
  });

  it("remembers that the phrase was backed up", async () => {
    await createWallet({ firstName: "Ada", username: "adaobi", pin, hasPasskey: false });
    expect((await confirmBackup()).isBackedUp).toBe(true);
  });
});
