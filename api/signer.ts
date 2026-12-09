// the vault registers these while unlocked; other features move money without ever holding a key
export type PocketName = "kash" | "spend";

type Signer = {
  address: (pocket: PocketName) => string;
  send: (pocket: PocketName, to: string, amountMicro: bigint, memo?: string) => Promise<string>;
  burn: (pocket: PocketName, amountMicro: bigint, payout: string) => Promise<string>;
};

let signer: Signer | null = null;

export function setSigner(next: Signer | null) {
  signer = next;
}

function current() {
  if (!signer) throw new Error("Unlock Kash again to continue.");
  return signer;
}

export const pocketAddress = (pocket: PocketName) => current().address(pocket);

export const sendFromPocket = (
  pocket: PocketName,
  to: string,
  amountMicro: bigint,
  memo?: string
) => current().send(pocket, to, amountMicro, memo);

export const burnFromPocket = (pocket: PocketName, amountMicro: bigint, payout: string) =>
  current().burn(pocket, amountMicro, payout);
