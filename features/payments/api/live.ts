import { z } from "zod";
import { apiCall, newIdempotencyKey } from "@/api/http";
import { burnFromPocket, sendFromPocket } from "@/api/signer";
import type { Approval } from "@/hooks/use-approve";
import {
  paymentRequestSchema,
  type PaymentRequest,
  type PaymentResult,
  type Quote,
} from "./schema";

const APPROVAL_TTL_MS = 120_000;
// long enough for most bills to settle, short enough that a slow biller shows a pending receipt
const WAIT_MS = 15_000;
const POLL_MS = 3_000;
const digits = z.string().regex(/^\d+$/).transform(BigInt);

const quoteSchema = z.object({
  quoteId: z.string().min(1),
  amountKobo: digits,
  feeKobo: digits,
  debitMicro: digits,
  feeMicro: digits,
  rateKobo: digits,
  expiresAt: z.iso.datetime(),
  recipient: z
    .object({
      address: z.string().optional(),
      receive: z.string().optional(),
      minutes: z.coerce.number().positive().optional(),
    })
    .loose()
    .optional(),
});

const pocket = z.enum(["kash", "spend"]);
const fundingSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("transfer"),
    pocket,
    to: z.string(),
    amountMicro: digits,
    memo: z.string(),
  }),
  z.object({ type: z.literal("burn"), pocket, payout: z.string(), amountMicro: digits }),
]);

const paymentSchema = z.object({
  paymentId: z.string().min(1),
  reference: z.string().optional(),
  state: z.enum([
    "awaiting_fee",
    "awaiting_funding",
    "processing",
    "delivered",
    "failed",
    "expired",
    "review",
  ]),
  funding: fundingSchema.optional(),
  extra: z.record(z.string(), z.string()),
  note: z.string().optional(),
  createdAt: z.iso.datetime(),
});
type Payment = z.infer<typeof paymentSchema>;

const nairaText = (kobo: bigint) => `${kobo / 100n}.${String(kobo % 100n).padStart(2, "0")}`;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function targetOf(request: PaymentRequest) {
  const { target } = request;
  const unavailable = new Error(`${request.title} can't be paid from the live service yet.`);
  if (!target) throw unavailable;
  // sends leave Kash and count Kash; bills and bank transfers leave Spend and count naira
  if (
    target.kind === "person" &&
    request.pocket === "spendable" &&
    request.amount.unit === "kobo"
  ) {
    return { ...target, amountNgn: nairaText(request.amount.value) };
  }
  if (target.kind === "person" || target.kind === "wallet") {
    if (request.pocket !== "kash" || request.amount.unit !== "kash") throw unavailable;
    return { ...target, amountMicro: request.amount.value.toString() };
  }
  if (request.pocket !== "spendable" || request.amount.unit !== "kobo") throw unavailable;
  return { ...target, amountNgn: nairaText(request.amount.value) };
}

// a wallet send's address is already on review in full, so only a username's wallet is added
function recipientOf(q: z.infer<typeof quoteSchema>): Pick<Quote, "toAddress" | "arrives"> {
  const r = q.recipient;
  if (r?.receive && r.minutes) {
    return { arrives: { receive: r.receive, minutes: r.minutes } };
  }
  return r?.address ? { toAddress: r.address } : {};
}

export async function getQuote(input: PaymentRequest): Promise<Quote> {
  const request = paymentRequestSchema.parse(input);
  const q = quoteSchema.parse(
    await apiCall("/kash/quotes", { method: "POST", body: targetOf(request) })
  );
  if (request.amount.unit === "kash") {
    return {
      quoteId: q.quoteId,
      fee: q.feeMicro,
      total: q.debitMicro + q.feeMicro,
      debitKash: q.debitMicro + q.feeMicro,
      rate: q.rateKobo,
      expiresAt: Date.parse(q.expiresAt),
      ...recipientOf(q),
    };
  }
  return {
    quoteId: q.quoteId,
    fee: q.feeKobo,
    total: q.amountKobo + q.feeKobo,
    debitKash: q.debitMicro + q.feeMicro,
    rate: q.rateKobo,
    expiresAt: Date.parse(q.expiresAt),
    ...recipientOf(q),
  };
}

// a fee transfer, a bill transfer or a payout burn, each reported so the server can check it on chain
async function fund(payment: Payment): Promise<Payment> {
  const funding = payment.funding;
  if (!funding) return payment;
  if (funding.type === "burn") {
    const operationId = await burnFromPocket(funding.pocket, funding.amountMicro, funding.payout);
    return paymentSchema.parse(
      await apiCall(`/kash/payments/${payment.paymentId}/funded`, {
        method: "POST",
        body: { reference: operationId },
      })
    );
  }
  const txHash = await sendFromPocket(
    funding.pocket,
    funding.to,
    funding.amountMicro,
    funding.memo
  );
  const step = payment.state === "awaiting_fee" ? "fee" : "funded";
  const body = step === "fee" ? { txHash } : { reference: txHash };
  // the fee check reads the chain, which can lag the block by a moment
  for (let tries = 0; ; tries++) {
    try {
      return paymentSchema.parse(
        await apiCall(`/kash/payments/${payment.paymentId}/${step}`, { method: "POST", body })
      );
    } catch (error) {
      if (tries >= 5 || !(error instanceof Error) || !/still confirming/i.test(error.message))
        throw error;
      await sleep(POLL_MS);
    }
  }
}

const RESULT: Record<Payment["state"], PaymentResult["status"]> = {
  awaiting_fee: "pending",
  awaiting_funding: "pending",
  processing: "pending",
  delivered: "success",
  failed: "failed",
  expired: "failed",
  review: "pending",
};

const MESSAGE: Partial<Record<Payment["state"], string>> = {
  processing: "On its way. Most arrive within a few minutes. Check Activity for the result.",
  review: "We're checking this one by hand. Your money is safe, and we'll update Activity.",
  expired: "This payment ran out of time before it was paid. You haven't been charged.",
};

export async function pay(
  input: PaymentRequest,
  quote: Quote,
  approval: Approval | null
): Promise<PaymentResult> {
  paymentRequestSchema.parse(input);
  if (!approval || Date.now() - approval.approvedAt > APPROVAL_TTL_MS) {
    throw new Error("This payment wasn't approved. Approve it with your passkey or PIN.");
  }
  if (!quote.quoteId) throw new Error("This quote can't be paid. Go back and review it again.");
  let payment = paymentSchema.parse(
    await apiCall("/kash/payments", {
      method: "POST",
      body: { quoteId: quote.quoteId },
      idempotencyKey: newIdempotencyKey(),
    })
  );
  while (payment.state === "awaiting_fee" || payment.state === "awaiting_funding") {
    const next = await fund(payment);
    if (next.state === payment.state && next.funding?.type === payment.funding?.type) break;
    payment = next;
  }
  const until = Date.now() + WAIT_MS;
  while (payment.state === "processing" && Date.now() < until) {
    await sleep(POLL_MS);
    payment = paymentSchema.parse(await apiCall(`/kash/payments/${payment.paymentId}`));
  }
  return {
    id: payment.paymentId,
    reference: payment.reference ?? payment.paymentId.slice(0, 8).toUpperCase(),
    status: RESULT[payment.state],
    at: payment.createdAt,
    message: payment.note ?? MESSAGE[payment.state] ?? null,
    extra: Object.entries(payment.extra).map(([key, value]): [string, string] => [
      key === "token" ? "Token" : key === "units" ? "Units" : key,
      value,
    ]),
  };
}
