import { beforeEach, describe, expect, it } from "vitest";
import { DEVICE_WALLET_KEY, clearDevice, readDevice, writeDevice } from "@/api/mock-device";
import { getAccount, updateProfile } from "./mock";

describe("editing the profile", () => {
  beforeEach(() => {
    clearDevice(DEVICE_WALLET_KEY);
    writeDevice(DEVICE_WALLET_KEY, { firstName: "Ada", username: "adaobi" });
  });

  it("saves the new name and face on this phone", async () => {
    const updated = await updateProfile({
      firstName: "Adaeze",
      lastName: "Obi",
      avatarSeed: "adaobi~3",
    });
    expect(updated).toMatchObject({ firstName: "Adaeze", lastName: "Obi", username: "adaobi" });
    expect(readDevice(DEVICE_WALLET_KEY)).toMatchObject({ avatarSeed: "adaobi~3" });
    expect(await getAccount()).toMatchObject({ firstName: "Adaeze", avatarSeed: "adaobi~3" });
  });

  it("refuses an empty first name and keeps the old one", async () => {
    await expect(
      updateProfile({ firstName: "  ", lastName: "", avatarSeed: "adaobi" })
    ).rejects.toThrow();
    expect(await getAccount()).toMatchObject({ firstName: "Ada" });
  });
});
