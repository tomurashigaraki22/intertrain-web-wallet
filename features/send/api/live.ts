import { notConnected } from "@/api/not-connected";
import type { Network, Token } from "./chains";
import type { Person, Recent, WalletQuote } from "./schema";

export function getRecents(): Promise<Recent[]> {
  return notConnected("Your recent people");
}

export const findPeople = (_query: string): Promise<Person[]> => notConnected("Finding people");
export const getWalletQuote = (
  _token: Token["symbol"],
  _network: Network["id"]
): Promise<WalletQuote> => notConnected("Wallet prices");
