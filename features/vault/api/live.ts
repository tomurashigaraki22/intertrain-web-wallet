import { notConnected } from "@/api/not-connected";
import type { Approval, NewWallet, RestoredWallet, UsernameCheck, VaultState } from "./schema";

const NONE: VaultState = {
  status: "none",
  firstName: null,
  username: null,
  avatarSeed: null,
  hasPasskey: false,
  isBackedUp: false,
};

export const getVaultState = (): Promise<VaultState> => Promise.resolve(NONE);
export const checkUsername = (_username: string): Promise<UsernameCheck> =>
  notConnected("Usernames");
export const enablePasskey = (): Promise<true> => notConnected("Passkeys");
export const createWallet = (_input: NewWallet): Promise<VaultState> =>
  notConnected("Creating a wallet");
export const isValidPhrase = (_phrase: string) => false;
export const restoreWallet = (_input: RestoredWallet): Promise<VaultState> =>
  notConnected("Restoring a wallet");
export const unlockWithPasskey = (): Promise<VaultState> => notConnected("Unlocking");
export const unlockWithPin = (_pin: string): Promise<VaultState> => notConnected("Unlocking");
export const lock = (): Promise<VaultState> => Promise.resolve(NONE);
export const getRecoveryPhrase = (): Promise<string[]> => notConnected("Your recovery phrase");
export const confirmBackup = (): Promise<VaultState> => notConnected("Backing up");
export const forgetWallet = (): Promise<VaultState> => Promise.resolve(NONE);
export const approveWithPin = (_pin: string): Promise<Approval> => notConnected("Approving");
export const approveWithPasskey = (): Promise<Approval> => notConnected("Approving");
export const changePin = (_current: string, _next: string): Promise<VaultState> =>
  notConnected("Changing your PIN");
export const setPasskey = (_isOn: boolean): Promise<VaultState> => notConnected("Passkeys");
