import { validateMnemonic } from "@scure/bip39";
import { forgetDeviceData } from "@/lib/device-data";
import { wordlist } from "@scure/bip39/wordlists/english";
import { mockCall } from "@/api/mock-call";
import { DEVICE_WALLET_KEY, clearDevice, readDevice, writeDevice } from "@/api/mock-device";
import { MOCK_SCENARIO } from "@/config/env";
import { RECOVERY_PHRASE, RESTORED_USERNAME, TAKEN_USERNAMES } from "./fixtures";
import type {
  Approval,
  FoundWallet,
  NewWallet,
  RestoredWallet,
  UsernameCheck,
  VaultState,
} from "./schema";

type DeviceWallet = {
  firstName: string;
  avatarSeed?: string;
  username: string;
  pinHash: string;
  hasPasskey: boolean;
  isBackedUp: boolean;
  failedPins: number;
  lockedUntil: number | null;
};

const MAX_PIN_TRIES = 5;
const LOCKOUT_MS = 60_000;
let isUnlocked = false;

async function hashPin(pin: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`kash:${pin}`));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function device() {
  return readDevice<DeviceWallet>(DEVICE_WALLET_KEY);
}

function save(wallet: DeviceWallet) {
  writeDevice(DEVICE_WALLET_KEY, wallet);
}

function state(): VaultState {
  const wallet = device();
  if (!wallet) {
    return {
      status: "none",
      firstName: null,
      username: null,
      avatarSeed: null,
      hasPasskey: false,
      isBackedUp: false,
    };
  }
  return {
    status: isUnlocked ? "unlocked" : "locked",
    firstName: wallet.firstName,
    username: wallet.username,
    avatarSeed: wallet.avatarSeed ?? wallet.username,
    hasPasskey: wallet.hasPasskey,
    isBackedUp: wallet.isBackedUp,
  };
}

export function getVaultState(): Promise<VaultState> {
  return Promise.resolve(state());
}

export function checkUsername(username: string): Promise<UsernameCheck> {
  const isAvailable = !TAKEN_USERNAMES.includes(username);
  const suggestions = isAvailable ? [] : [`${username}01`, `${username}_ng`, `the_${username}`];
  return mockCall({ isAvailable, suggestions });
}

export function enablePasskey(): Promise<true> {
  if (MOCK_SCENARIO === "error") {
    return Promise.reject(
      new Error("The passkey prompt was closed. You can turn it on later in Me.")
    );
  }
  return mockCall(true);
}

export async function createWallet(input: NewWallet): Promise<VaultState> {
  save({
    firstName: input.firstName,
    username: input.username,
    pinHash: await hashPin(input.pin),
    hasPasskey: input.hasPasskey,
    isBackedUp: false,
    failedPins: 0,
    lockedUntil: null,
  });
  isUnlocked = true;
  return mockCall(state());
}

export function isValidPhrase(phrase: string) {
  const words = phrase.trim().toLowerCase().split(/\s+/);
  return (
    (words.length === 12 || words.length === 24) && validateMnemonic(words.join(" "), wordlist)
  );
}

// the "empty" scenario stands for a valid phrase that opens a wallet nobody has used
export function findWallet(phrase: string): Promise<FoundWallet> {
  if (!isValidPhrase(phrase)) {
    return Promise.reject(
      new Error("That recovery phrase isn't valid. Check each word and the order.")
    );
  }
  return mockCall(
    MOCK_SCENARIO === "empty"
      ? { username: null, isEmpty: true }
      : { username: RESTORED_USERNAME, isEmpty: false }
  );
}

export async function restoreWallet(input: RestoredWallet): Promise<VaultState> {
  if (!isValidPhrase(input.phrase)) {
    throw new Error("That recovery phrase isn't valid. Check each word and the order.");
  }
  save({
    firstName: input.firstName,
    username: input.username,
    pinHash: await hashPin(input.pin),
    hasPasskey: input.hasPasskey,
    isBackedUp: true,
    failedPins: 0,
    lockedUntil: null,
  });
  isUnlocked = true;
  return mockCall(state());
}

export function unlockWithPasskey(): Promise<VaultState> {
  const wallet = device();
  if (!wallet?.hasPasskey) return Promise.reject(new Error("Passkey isn't set up on this phone."));
  if (MOCK_SCENARIO === "error") return Promise.reject(new Error("The passkey prompt was closed."));
  isUnlocked = true;
  return mockCall(state());
}

// one PIN check for unlocking and for approving payments, so wrong tries add up across both
async function checkPin(pin: string) {
  const wallet = device();
  if (!wallet) throw new Error("There's no wallet on this phone.");
  if (wallet.lockedUntil && wallet.lockedUntil > Date.now()) {
    throw new Error("Too many wrong tries. Wait a minute, then try again.");
  }
  if ((await hashPin(pin)) !== wallet.pinHash) {
    const failedPins = wallet.failedPins + 1;
    const isLockedOut = failedPins >= MAX_PIN_TRIES;
    save({
      ...wallet,
      failedPins: isLockedOut ? 0 : failedPins,
      lockedUntil: isLockedOut ? Date.now() + LOCKOUT_MS : null,
    });
    throw new Error(
      isLockedOut
        ? "Too many wrong tries. Wait a minute, then try again."
        : `Wrong PIN. ${MAX_PIN_TRIES - failedPins} ${MAX_PIN_TRIES - failedPins === 1 ? "try" : "tries"} left.`
    );
  }
  save({ ...wallet, failedPins: 0, lockedUntil: null });
}

export async function unlockWithPin(pin: string): Promise<VaultState> {
  await checkPin(pin);
  isUnlocked = true;
  return state();
}

export async function approveWithPin(pin: string): Promise<Approval> {
  await checkPin(pin);
  return { method: "pin", approvedAt: Date.now() };
}

export function approveWithPasskey(): Promise<Approval> {
  if (!device()?.hasPasskey)
    return Promise.reject(new Error("Passkey isn't set up on this phone."));
  if (MOCK_SCENARIO === "error") return Promise.reject(new Error("The passkey prompt was closed."));
  return mockCall<Approval>({ method: "passkey", approvedAt: Date.now() });
}

export async function changePin(current: string, next: string): Promise<VaultState> {
  if (!/^\d{4}$/.test(next)) throw new Error("Your new PIN must be 4 digits.");
  await checkPin(current);
  const wallet = device();
  if (wallet) save({ ...wallet, pinHash: await hashPin(next) });
  return state();
}

export function setPasskey(isOn: boolean): Promise<VaultState> {
  const wallet = device();
  if (wallet) save({ ...wallet, hasPasskey: isOn });
  return mockCall(state());
}

export function lock(): Promise<VaultState> {
  isUnlocked = false;
  return Promise.resolve(state());
}

export function getRecoveryPhrase(): Promise<string[]> {
  if (!isUnlocked) return Promise.reject(new Error("Unlock your wallet first."));
  return mockCall(RECOVERY_PHRASE);
}

export function confirmBackup(): Promise<VaultState> {
  const wallet = device();
  if (wallet) save({ ...wallet, isBackedUp: true });
  return mockCall(state());
}

export function forgetWallet(): Promise<VaultState> {
  clearDevice(DEVICE_WALLET_KEY);
  forgetDeviceData();
  isUnlocked = false;
  return Promise.resolve(state());
}
