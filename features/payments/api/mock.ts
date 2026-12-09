import { addLedgerEntry } from "@/api/mock-ledger";
import { mockCall } from "@/api/mock-call";
import { MOCK_SCENARIO } from "@/config/env";
import type { Approval } from "@/hooks/use-approve";
import {
  paymentRequestSchema,
  type PaymentRequest,
  type PaymentResult,
  type Quote,
} from "./schema";

const KASH_UNIT = 1_000_000n;
const NGN_PER_KASH = 154_520n;
const QUOTE_LOCK_MS = 30_000;
const APPROVAL_TTL_MS = 120_000;

// fees in the amount's own unit
function feeFor(request: PaymentRequest): bigint {
  const { kind, amount } = request;
  if (kind === "transfer")
    return amount.value <= 500_000n ? 1_000n : amount.value <= 5_000_000n ? 2_500n : 5_000n;
  if (kind === "send") return request.party.type === "person" ? 0n : 300_000n;
  if (kind === "send_abroad") return amount.value / 200n;
  if (kind === "card") return 0n;
  return 0n;
}

// the network keeps a few cents; the live quote names the real figure
function mockArrival(request: PaymentRequest) {
  const cents = (request.amount.value - 50_000n) / 10_000n;
  const token = request.target?.kind === "wallet" ? request.target.token : "";
  return {
    receive: `${cents / 100n}.${String(cents % 100n).padStart(2, "0")} ${token}`,
    minutes: 2,
  };
}

export function getQuote(input: PaymentRequest): Promise<Quote> {
  const request = paymentRequestSchema.parse(input);
  const fee = feeFor(request);
  const total = request.amount.value + fee;
  const debitKash = request.amount.unit === "kash" ? total : (total * KASH_UNIT) / NGN_PER_KASH;
  return mockCall({
    fee,
    total,
    debitKash,
    rate: NGN_PER_KASH,
    expiresAt: Date.now() + QUOTE_LOCK_MS,
    ...(request.target?.kind === "wallet" ? { arrives: mockArrival(request) } : {}),
  });
}

function reference() {
  return `KSH${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
}

function token() {
  return Array.from({ length: 5 }, () => String(Math.floor(Math.random() * 9000 + 1000))).join("-");
}

export async function pay(
  input: PaymentRequest,
  quote: Quote,
  approval: Approval | null
): Promise<PaymentResult> {
  const request = paymentRequestSchema.parse(input);
  if (!approval || Date.now() - approval.approvedAt > APPROVAL_TTL_MS) {
    throw new Error("This payment wasn't approved. Approve it with your passkey or PIN.");
  }
  await new Promise((resolve) => setTimeout(resolve, MOCK_SCENARIO === "slow" ? 4_000 : 1_600));

  const isFailed = MOCK_SCENARIO === "error";
  const isPending = request.kind === "send_abroad";
  const result: PaymentResult = {
    id: `tx-${Date.now()}`,
    reference: reference(),
    status: isFailed ? "failed" : isPending ? "pending" : "success",
    at: new Date().toISOString(),
    message: isFailed
      ? `${request.title} didn't confirm in time. You haven't been charged.`
      : isPending
        ? "On its way. Most arrive within 10 minutes."
        : null,
    extra: request.kind === "electricity" && !isFailed ? [["Token", token()]] : [],
  };

  const kobo =
    request.amount.unit === "kobo" ? quote.total : (quote.total * NGN_PER_KASH) / KASH_UNIT;
  addLedgerEntry({
    id: result.id,
    kind: request.kind,
    title: request.title,
    detail: request.detail,
    counterparty: request.party,
    pocket: request.pocket,
    debitKash: quote.debitKash,
    kobo,
    kash: request.amount.unit === "kobo" ? undefined : quote.total,
    direction: "out",
    status: result.status,
    at: result.at,
    receipt: [...request.rows, ...result.extra],
  });
  return result;
}
