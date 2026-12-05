import { mockCall } from "@/api/mock-call";
import { MOCK_SCENARIO } from "@/config/env";
import { formatKash } from "@/lib/money";
import { balances, emptyBalances } from "./fixtures";
import { moveSchema, type Balances, type MoveInput } from "./schema";

let state: Balances | null = null;

function current(): Balances {
  state ??= MOCK_SCENARIO === "empty" ? emptyBalances() : balances();
  return state;
}

export function getBalances(): Promise<Balances> {
  const snapshot = { ...current(), updatedAt: new Date().toISOString() };
  return mockCall(snapshot);
}

export function moveBalance(input: MoveInput): Promise<Balances> {
  const { from, amount } = moveSchema.parse(input);
  const now = current();
  const available = from === "kash" ? now.kash : now.spendable;
  if (amount > available) {
    return Promise.reject(new Error(`You only have ${formatKash(available)} to move.`));
  }
  state = {
    ...now,
    kash: from === "kash" ? now.kash - amount : now.kash + amount,
    spendable: from === "kash" ? now.spendable + amount : now.spendable - amount,
    updatedAt: new Date().toISOString(),
  };
  return mockCall(state);
}
