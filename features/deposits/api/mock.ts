import { mockCall } from "@/api/mock-call";
import { DEVICE_WALLET_KEY, readDevice } from "@/api/mock-device";
import { addLedgerEntry } from "@/api/mock-ledger";
import { ADDRESSES, BUY_RATE, FEE_RATE_BPS, MAX_FEE, MIN_FEE, account } from "./fixtures";
import {
  DEPOSIT_NETWORKS,
  type DepositAccount,
  type DepositAddress,
  type DepositNetwork,
  type DepositToken,
  type OnrampQuote,
  type PendingDeposit,
} from "./schema";

const KASH_UNIT = 1_000_000n;
const QUOTE_LOCK_MS = 30_000;

// the account is named after the person, the way a bank's virtual account is
export function getDepositAccount(): Promise<DepositAccount> {
  const wallet = readDevice<{ firstName?: string; lastName?: string }>(DEVICE_WALLET_KEY);
  const name = `${wallet?.firstName ?? "Kash"} ${wallet?.lastName ?? ""}`.trim();
  return mockCall({ ...account, accountName: `Kash / ${name}` });
}

export function feeFor(kobo: bigint) {
  const fee = (kobo * FEE_RATE_BPS) / 10_000n;
  return fee < MIN_FEE ? MIN_FEE : fee > MAX_FEE ? MAX_FEE : fee;
}

export function getOnrampQuote(kobo: bigint): Promise<OnrampQuote> {
  if (kobo <= 0n) return Promise.reject(new Error("Enter an amount first."));
  const fee = feeFor(kobo);
  const kash = kobo > fee ? ((kobo - fee) * KASH_UNIT) / BUY_RATE : 0n;
  return mockCall({ kobo, fee, kash, rate: BUY_RATE, expiresAt: Date.now() + QUOTE_LOCK_MS });
}

// the person says they've paid; the deposit shows as pending until the bank confirms
export function reportBankTransfer(quote: OnrampQuote): Promise<PendingDeposit> {
  const reference = `KSH-IN-${Date.now().toString().slice(-8)}`;
  const at = new Date();
  addLedgerEntry({
    id: `in-${at.getTime()}`,
    kind: "add_money",
    title: "Added money",
    detail: "Bank transfer",
    counterparty: { type: "self" },
    pocket: "kash",
    debitKash: 0n,
    kobo: quote.kobo,
    direction: "in",
    status: "pending",
    at: at.toISOString(),
    receipt: [["Reference", reference]],
  });
  return mockCall({ reference, expectedBy: new Date(at.getTime() + 10 * 60_000).toISOString() });
}

export function getDepositAddress(
  token: DepositToken,
  network: DepositNetwork["id"]
): Promise<DepositAddress> {
  const chain = DEPOSIT_NETWORKS.find((option) => option.id === network);
  if (!chain?.tokens.includes(token)) {
    return Promise.reject(new Error(`${token} can't be added on ${chain?.name ?? network}.`));
  }
  return mockCall(ADDRESSES[network]);
}
