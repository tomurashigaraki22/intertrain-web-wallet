import { mockCall } from "@/api/mock-call";
import { ledgerCredited, ledgerSpent } from "@/api/mock-ledger";
import { MOCK_SCENARIO } from "@/config/env";
import { formatKash } from "@/lib/money";
import { moveCost } from "../lib/move-cost";
import { balances, emptyBalances } from "./fixtures";
import { moveSchema, type Balances, type MoveInput } from "./schema";

let state: Balances | null = null;

function current(): Balances {
  state ??= MOCK_SCENARIO === "empty" ? emptyBalances() : balances();
  return state;
}

// fixtures minus whatever payments in this session spent
function withLedger(balances: Balances): Balances {
  const clamp = (value: bigint) => (value < 0n ? 0n : value);
  return {
    ...balances,
    kash: clamp(balances.kash - ledgerSpent("kash") + ledgerCredited("kash")),
    spendable: clamp(balances.spendable - ledgerSpent("spendable") + ledgerCredited("spendable")),
    updatedAt: new Date().toISOString(),
  };
}

export function getBalances(): Promise<Balances> {
  const snapshot = withLedger(current());
  return mockCall(snapshot);
}

export function moveBalance(input: MoveInput): Promise<Balances> {
  const { from, amount } = moveSchema.parse(input);
  const now = current();
  const shown = withLedger(now);
  const available = from === "kash" ? shown.kash : shown.spendable;
  const { send } = moveCost(now, from, amount);
  if (send > available) {
    return Promise.reject(new Error(`You only have ${formatKash(available)} to move.`));
  }
  state = {
    ...now,
    kash: from === "kash" ? now.kash - send : now.kash + amount,
    spendable: from === "kash" ? now.spendable + amount : now.spendable - amount,
    updatedAt: new Date().toISOString(),
  };
  return mockCall(withLedger(state));
}
