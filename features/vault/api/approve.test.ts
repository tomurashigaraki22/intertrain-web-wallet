import { beforeEach, describe, expect, it } from "vitest";
import { approveWithPin, createWallet, forgetWallet, getVaultState, lock } from "./mock";

const pin = "4829";

describe("approving a payment", () => {
  beforeEach(async () => {
    await forgetWallet();
    await createWallet({ firstName: "Ada", username: "adaobi", pin, hasPasskey: false });
  });

  it("approves with the right PIN and leaves the lock state alone", async () => {
    await lock();
    const approval = await approveWithPin(pin);
    expect(approval.method).toBe("pin");
    expect((await getVaultState()).status).toBe("locked");
  });

  it("counts wrong PINs the same way the lock screen does", async () => {
    await expect(approveWithPin("0000")).rejects.toThrow("Wrong PIN. 4 tries left.");
    for (let i = 0; i < 4; i += 1) await approveWithPin("0000").catch(() => undefined);
    await expect(approveWithPin(pin)).rejects.toThrow("Too many wrong tries");
  });
});
