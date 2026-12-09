import {
  isRecoveryPhrase,
  isUnused,
  newRecoveryPhrase,
  normalisePhrase,
  burnToArbitrum,
  pocketKeys,
  sendKash,
} from "@/api/chain";
import { setSessionProvider } from "@/api/http";
import { forgetDeviceData } from "@/lib/device-data";
import { setSigner } from "@/api/signer";
import { claimName, isNameFree, nameOf } from "./names";
import { seal, unseal } from "./seal";
import { endSession, sessionToken } from "./session";
import { clearVault, readVault, writeVault, type StoredVault } from "./store";
import {
  USERNAME_RULE,
  type Approval,
  type FoundWallet,
  type NewWallet,
  type RestoredWallet,
  type UsernameCheck,
  type VaultState,
} from "./schema";

const MAX_PIN_TRIES = 5;
const LOCKOUT_MS = 60_000;
const PASSKEY_SOON = "Face and fingerprint unlock is coming soon. Use your PIN for now.";
const INVALID_PHRASE = "That recovery phrase isn't valid. Check each word and the order.";

// the phrase is in memory only while the wallet is unlocked
let openPhrase: string | null = null;

setSessionProvider((fresh) => {
  const vault = readVault();
  if (!openPhrase || !vault) return Promise.reject(new Error("Unlock Kash again to continue."));
  return sessionToken(pocketKeys(openPhrase), vault, fresh);
});

setSigner({
  address: (pocket) => {
    const vault = readVault();
    if (!openPhrase || !vault) throw new Error("Unlock Kash again to continue.");
    return pocket === "kash" ? vault.kashAddress : vault.spendAddress;
  },
  send: (pocket, to, amountMicro, memo) => {
    if (!openPhrase) return Promise.reject(new Error("Unlock Kash again to continue."));
    return sendKash(pocketKeys(openPhrase)[pocket], to, amountMicro, memo);
  },
  burn: (pocket, amountMicro, payout) => {
    if (!openPhrase) return Promise.reject(new Error("Unlock Kash again to continue."));
    return burnToArbitrum(pocketKeys(openPhrase)[pocket], amountMicro, payout);
  },
});

function state(): VaultState {
  const vault = readVault();
  if (!vault) {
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
    status: openPhrase ? "unlocked" : "locked",
    firstName: vault.firstName,
    username: vault.username,
    avatarSeed: vault.avatarSeed,
    hasPasskey: false,
    isBackedUp: vault.isBackedUp,
  };
}

async function keep(
  phrase: string,
  pin: string,
  profile: Pick<StoredVault, "firstName" | "username" | "isBackedUp">
) {
  const { kash, spend } = pocketKeys(phrase);
  writeVault({
    version: 1,
    kashAddress: kash.address,
    spendAddress: spend.address,
    ...profile,
    avatarSeed: profile.username,
    failedPins: 0,
    lockedUntil: null,
    sealed: await seal(phrase, pin),
  });
  openPhrase = phrase;
  return state();
}

export const getVaultState = (): Promise<VaultState> => Promise.resolve(state());

export async function checkUsername(username: string): Promise<UsernameCheck> {
  if (await isNameFree(username)) return { isAvailable: true, suggestions: [] };
  const options = [`${username}01`, `${username}_ng`, `the_${username}`].filter((option) =>
    USERNAME_RULE.test(option)
  );
  const free = await Promise.all(
    options.map((option) => isNameFree(option).then((isFree) => (isFree ? option : null)))
  );
  return { isAvailable: false, suggestions: free.filter((option) => option !== null) };
}

export const enablePasskey = (): Promise<true> => Promise.reject(new Error(PASSKEY_SOON));

export async function createWallet(input: NewWallet): Promise<VaultState> {
  const phrase = newRecoveryPhrase();
  await claimName(pocketKeys(phrase).kash, input.username);
  return keep(phrase, input.pin, {
    firstName: input.firstName,
    username: input.username,
    isBackedUp: false,
  });
}

export const isValidPhrase = (phrase: string) => isRecoveryPhrase(phrase);

export async function findWallet(phrase: string): Promise<FoundWallet> {
  if (!isRecoveryPhrase(phrase)) throw new Error(INVALID_PHRASE);
  const { kash, spend } = pocketKeys(phrase);
  const [username, isEmpty] = await Promise.all([
    nameOf(kash.address),
    Promise.all([isUnused(kash.address), isUnused(spend.address)])
      .then(([kashUnused, spendUnused]) => kashUnused && spendUnused)
      .catch(() => {
        throw new Error("We couldn't reach Intertrain to find your wallet. Try again.");
      }),
  ]);
  return { username, isEmpty: isEmpty && !username };
}

// a username the registry already has for this wallet wins over what was typed
export async function restoreWallet(input: RestoredWallet): Promise<VaultState> {
  if (!isRecoveryPhrase(input.phrase)) throw new Error(INVALID_PHRASE);
  const phrase = normalisePhrase(input.phrase);
  const { kash } = pocketKeys(phrase);
  const registered = await nameOf(kash.address);
  if (!registered) await claimName(kash, input.username);
  return keep(phrase, input.pin, {
    firstName: input.firstName,
    username: registered ?? input.username,
    isBackedUp: true,
  });
}

// one PIN check for unlocking and approving, so wrong tries add up across both
async function openWithPin(pin: string) {
  const vault = readVault();
  if (!vault) throw new Error("There's no wallet on this phone.");
  if (vault.lockedUntil && vault.lockedUntil > Date.now()) {
    throw new Error("Too many wrong tries. Wait a minute, then try again.");
  }
  const phrase = await unseal(vault.sealed, pin);
  if (phrase === null) {
    const failedPins = vault.failedPins + 1;
    const isLockedOut = failedPins >= MAX_PIN_TRIES;
    writeVault({
      ...vault,
      failedPins: isLockedOut ? 0 : failedPins,
      lockedUntil: isLockedOut ? Date.now() + LOCKOUT_MS : null,
    });
    const left = MAX_PIN_TRIES - failedPins;
    throw new Error(
      isLockedOut
        ? "Too many wrong tries. Wait a minute, then try again."
        : `Wrong PIN. ${left} ${left === 1 ? "try" : "tries"} left.`
    );
  }
  writeVault({ ...vault, failedPins: 0, lockedUntil: null });
  return phrase;
}

export async function unlockWithPin(pin: string): Promise<VaultState> {
  openPhrase = await openWithPin(pin);
  return state();
}

export const unlockWithPasskey = (): Promise<VaultState> => Promise.reject(new Error(PASSKEY_SOON));

export async function approveWithPin(pin: string): Promise<Approval> {
  await openWithPin(pin);
  return { method: "pin", approvedAt: Date.now() };
}

export const approveWithPasskey = (): Promise<Approval> => Promise.reject(new Error(PASSKEY_SOON));

export async function changePin(current: string, next: string): Promise<VaultState> {
  if (!/^\d{4}$/.test(next)) throw new Error("Your new PIN must be 4 digits.");
  const phrase = await openWithPin(current);
  const vault = readVault();
  if (vault) writeVault({ ...vault, sealed: await seal(phrase, next) });
  return state();
}

export function setPasskey(isOn: boolean): Promise<VaultState> {
  return isOn ? Promise.reject(new Error(PASSKEY_SOON)) : Promise.resolve(state());
}

export function lock(): Promise<VaultState> {
  openPhrase = null;
  endSession();
  return Promise.resolve(state());
}

export function getRecoveryPhrase(): Promise<string[]> {
  if (!openPhrase) return Promise.reject(new Error("Unlock your wallet first."));
  return Promise.resolve(openPhrase.split(" "));
}

export function confirmBackup(): Promise<VaultState> {
  const vault = readVault();
  if (vault) writeVault({ ...vault, isBackedUp: true });
  return Promise.resolve(state());
}

export function forgetWallet(): Promise<VaultState> {
  clearVault();
  forgetDeviceData();
  openPhrase = null;
  endSession();
  return Promise.resolve(state());
}
