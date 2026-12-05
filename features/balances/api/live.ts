import { notConnected } from "@/api/not-connected";
import type { Balances, MoveInput } from "./schema";

export function getBalances(): Promise<Balances> {
  return notConnected("Your balances");
}

export function moveBalance(_input: MoveInput): Promise<Balances> {
  return notConnected("Moving money");
}
