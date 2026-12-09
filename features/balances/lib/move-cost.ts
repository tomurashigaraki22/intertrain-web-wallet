import type { Balances, MoveInput } from "../api/schema";

export type MoveCost = { send: bigint; fee: bigint };

// Spend credits a move in below the market rate, so we send a little more Kash and the full amount lands
export function moveInSend(amount: bigint, marketRate: bigint, moveInRate: bigint): bigint {
  return (amount * marketRate + moveInRate - 1n) / moveInRate;
}

export function moveCost(balances: Balances, from: MoveInput["from"], amount: bigint): MoveCost {
  if (from === "spendable" || balances.moveInRate === undefined) return { send: amount, fee: 0n };
  const send = moveInSend(amount, balances.rates.NGN, balances.moveInRate);
  return { send, fee: send - amount };
}

// the most that can land in Spend from this much Kash
export function moveMax(balances: Balances, from: MoveInput["from"], available: bigint): bigint {
  if (from === "spendable" || balances.moveInRate === undefined) return available;
  return (available * balances.moveInRate) / balances.rates.NGN;
}
