import { mockCall } from "@/api/mock-call";
import { DEVICE_WALLET_KEY, readDevice, writeDevice } from "@/api/mock-device";
import { account, newAccount } from "./fixtures";
import { profileUpdateSchema, type Account, type ProfileUpdate } from "./schema";

type DeviceProfile = {
  firstName: string;
  lastName?: string;
  username: string;
  avatarSeed?: string;
};

// the profile lives with the wallet on this phone, so the lock screen and Home always agree
function signedUp() {
  const wallet = readDevice<DeviceProfile>(DEVICE_WALLET_KEY);
  if (!wallet) return {};
  return {
    firstName: wallet.firstName,
    lastName: wallet.lastName ?? "",
    username: wallet.username,
    avatarSeed: wallet.avatarSeed ?? wallet.username,
  };
}

export function getAccount(): Promise<Account> {
  return mockCall({ ...account, ...signedUp() }, { ...newAccount, ...signedUp() });
}

export async function updateProfile(input: ProfileUpdate): Promise<Account> {
  const update = profileUpdateSchema.parse(input);
  const wallet = readDevice<DeviceProfile>(DEVICE_WALLET_KEY);
  if (wallet) writeDevice(DEVICE_WALLET_KEY, { ...wallet, ...update });
  const current = await getAccount();
  return { ...current, ...update };
}
