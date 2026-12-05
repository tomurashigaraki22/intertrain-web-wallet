import { BRANDS } from "@/lib/brands";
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
  // the Kash that moved, when the person thinks of it in dollars rather than naira
  kash?: bigint;
  direction: "in" | "out" | "internal";
  // canceled is money that never moved, like failed, but by choice
  status: "success" | "pending" | "failed" | "canceled";
  at: string;
  receipt: [label: string, value: string][];
};

type Stored = Omit<LedgerEntry, "debitKash" | "kobo" | "creditKash" | "kash"> & {
  debitKash: string;
  kobo: string;
  creditKash?: string;
  kash?: string;
};

function toStored(entry: LedgerEntry): Stored {
  return {
    ...entry,
    debitKash: String(entry.debitKash),
    kobo: String(entry.kobo),
    creditKash: entry.creditKash === undefined ? undefined : String(entry.creditKash),
    kash: entry.kash === undefined ? undefined : String(entry.kash),
  };
}

const counts = (entry: LedgerEntry) => entry.status !== "failed" && entry.status !== "canceled";

const KEY = "kash.mock.ledger.v1";

// payments saved before a company left Kash: bank transfers now go through Phoenix, anything else
// shows as the person's own move, so one old entry never stops Activity from loading
function knownParty(entry: Stored): LedgerEntry["counterparty"] {
  const party = entry.counterparty;
  if (party.type !== "brand" || party.id in BRANDS) return party;
  return entry.kind === "transfer" ? { type: "brand", id: "phoenix" } : { type: "self" };
}

export function ledgerEntries(): LedgerEntry[] {
  const stored = readDevice<Stored[]>(KEY) ?? [];
  return stored.map((entry) => ({
    ...entry,
    counterparty: knownParty(entry),
    debitKash: BigInt(entry.debitKash),
    creditKash: entry.creditKash ? BigInt(entry.creditKash) : undefined,
    kash: entry.kash ? BigInt(entry.kash) : undefined,
    kobo: BigInt(entry.kobo),
  }));
}

export function addLedgerEntry(entry: LedgerEntry) {
  const stored = readDevice<Stored[]>(KEY) ?? [];
  writeDevice(KEY, [toStored(entry), ...stored].slice(0, 200));
}

// for money that settles later, such as a sale held in escrow
export function updateLedgerEntry(
  id: string,
  patch: Partial<Pick<LedgerEntry, "status" | "title" | "detail">>
) {
  writeDevice(
    KEY,
    ledgerEntries().map((entry) => toStored(entry.id === id ? { ...entry, ...patch } : entry))
  );
}

// how much each pocket has spent, failed and canceled payments excluded
export function ledgerSpent(pocket: LedgerEntry["pocket"]): bigint {
  return ledgerEntries()
    .filter((entry) => entry.pocket === pocket && counts(entry))
    .reduce(
      (sum, entry) => sum + (entry.direction === "in" ? -entry.debitKash : entry.debitKash),
      0n
    );
}

// what moved into a pocket from the other one, failed moves excluded
export function ledgerCredited(pocket: LedgerEntry["pocket"]): bigint {
  const other = pocket === "kash" ? "spendable" : "kash";
  return ledgerEntries()
    .filter((entry) => entry.pocket === other && counts(entry) && entry.creditKash)
    .reduce((sum, entry) => sum + (entry.creditKash ?? 0n), 0n);
}
