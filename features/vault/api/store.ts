import type { Sealed } from "./seal";

// what the live vault keeps on this phone; the phrase only ever sealed with the PIN
export type StoredVault = {
  version: 1;
  kashAddress: string;
  spendAddress: string;
  firstName: string;
  username: string;
  avatarSeed: string;
  isBackedUp: boolean;
  failedPins: number;
  lockedUntil: number | null;
  sealed: Sealed;
};

const KEY = "kash.vault.v1";
// private windows refuse storage; the wallet then lasts for the visit
let memory: string | null = null;

export function readVault(): StoredVault | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = memory;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredVault;
    return parsed.version === 1 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeVault(vault: StoredVault) {
  const raw = JSON.stringify(vault);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    memory = raw;
  }
}

export function clearVault() {
  memory = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage is unavailable, so only memory held it
  }
}
