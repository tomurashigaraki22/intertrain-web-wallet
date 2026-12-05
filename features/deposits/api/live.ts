import { notConnected } from "@/api/not-connected";
import type {
  DepositAccount,
  DepositAddress,
  DepositNetwork,
  DepositToken,
  OnrampQuote,
  PendingDeposit,
} from "./schema";

export const getDepositAccount = (): Promise<DepositAccount> => notConnected("Your bank details");
export const getOnrampQuote = (_kobo: bigint): Promise<OnrampQuote> => notConnected("Naira rates");
export const reportBankTransfer = (_quote: OnrampQuote): Promise<PendingDeposit> =>
  notConnected("Bank deposits");
export const getDepositAddress = (
  _token: DepositToken,
  _network: DepositNetwork["id"]
): Promise<DepositAddress> => notConnected("Deposit addresses");
