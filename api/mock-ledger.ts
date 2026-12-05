import { readDevice, writeDevice } from "./mock-device";

// Payments made in the mock land here, so balances drop and Activity shows them across reloads.
export type LedgerEntry = {
  id: string;
  kind: string;
  title: string;
  detail: string;
  counterparty:
    { type: "person"; username: string } | { type: "brand"; id: string } | { type: "self" };
  pocket: "kash" | "spendable";
  // what left the pocket, in Kash base units, fee included
  debitKash: bigint;
  // what another pocket gains, such as Spendable on a cash out
  creditKash?: bigint;
  // what Activity shows, in kobo
  kobo: bigint;
  direction: "in" | "out" | "internal";
  status: "success" | "pending" | "failed";
  at: string;
  receipt: [label: string, value: string][];
};

type Stored = Omit<LedgerEntry, "debitKash" | "kobo" | "creditKash"> & {
  debitKash: string;
  kobo: string;
  creditKash?: string;
};

const KEY = "kash.mock.ledger.v1";

export function ledgerEntries(): LedgerEntry[] {
  const stored = readDevice<Stored[]>(KEY) ?? [];
  return stored.map((entry) => ({
    ...entry,
    debitKash: BigInt(entry.debitKash),
    creditKash: entry.creditKash ? BigInt(entry.creditKash) : undefined,
    kobo: BigInt(entry.kobo),
  }));
}

export function addLedgerEntry(entry: LedgerEntry) {
  const stored = readDevice<Stored[]>(KEY) ?? [];
  const next: Stored = {
    ...entry,
    debitKash: String(entry.debitKash),
    kobo: String(entry.kobo),
    creditKash: entry.creditKash === undefined ? undefined : String(entry.creditKash),
  };
  writeDevice(KEY, [next, ...stored].slice(0, 200));
}

// how much each pocket has spent, failed payments excluded
export function ledgerSpent(pocket: LedgerEntry["pocket"]): bigint {
  return ledgerEntries()
    .filter((entry) => entry.pocket === pocket && entry.status !== "failed")
    .reduce(
      (sum, entry) => sum + (entry.direction === "in" ? -entry.debitKash : entry.debitKash),
      0n
    );
}

// what moved into a pocket from the other one, failed moves excluded
export function ledgerCredited(pocket: LedgerEntry["pocket"]): bigint {
  const other = pocket === "kash" ? "spendable" : "kash";
  return ledgerEntries()
    .filter((entry) => entry.pocket === other && entry.status !== "failed" && entry.creditKash)
    .reduce((sum, entry) => sum + (entry.creditKash ?? 0n), 0n);
}
