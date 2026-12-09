import { z } from "zod";
import { apiCall, newIdempotencyKey } from "@/api/http";
import {
  depositAccountSchema,
  type CardCharge,
  type CardDeposit,
  type CardDepositState,
  type CardQuote,
  type CardStep,
  type GiftRequest,
  type OfferingGift,
  type OnrampQuote,
} from "./schema";

const QUOTE_LOCK_MS = 30_000;
const digits = z.string().regex(/^\d+$/).transform(BigInt);
const quoteSchema = z.object({ kobo: digits, micro: digits, feeKobo: digits, rateKobo: digits });

const naira = (kobo: bigint) => `${kobo / 100n}.${String(kobo % 100n).padStart(2, "0")}`;

export async function getOnrampQuote(kobo: bigint): Promise<OnrampQuote> {
  if (kobo <= 0n) throw new Error("Enter an amount first.");
  const q = quoteSchema.parse(await apiCall(`/kash/deposits/naira/quote?amountNgn=${naira(kobo)}`));
  return {
    kobo: q.kobo,
    fee: q.feeKobo,
    kash: q.micro,
    rate: q.rateKobo,
    expiresAt: Date.now() + QUOTE_LOCK_MS,
  };
}

const cardQuoteSchema = z.object({ kobo: digits, feeKobo: digits, totalKobo: digits });

export async function getCardQuote(kobo: bigint): Promise<CardQuote> {
  if (kobo <= 0n) throw new Error("Enter an amount first.");
  const q = cardQuoteSchema.parse(
    await apiCall(`/kash/deposits/card/quote?amountNgn=${naira(kobo)}`)
  );
  return { kobo: q.kobo, fee: q.feeKobo, total: q.totalKobo };
}

const cardDepositSchema = z.object({
  depositId: z.string().min(1),
  pocket: z.enum(["kash", "spend"]),
  brand: z.string().min(1),
  last4: z.string().regex(/^\d{4}$/),
  kobo: digits,
  feeKobo: digits,
  creditMicro: digits.optional(),
  landsKobo: digits.optional(),
  state: z.string(),
  failure: z.string().min(1).optional(),
  stopped: z.boolean().optional(),
});

const CHARGED = new Set(["buying", "delivered", "credited", "review"]);

const CARD_STATE: Record<string, CardDepositState> = {
  pending: "charging",
  charging: "charging",
  buying: "charging",
  delivered: "delivered",
  credited: "delivered",
  failed: "failed",
};

function toCardDeposit(d: z.infer<typeof cardDepositSchema>): CardDeposit {
  const base = {
    depositId: d.depositId,
    brand: d.brand,
    last4: d.last4,
    kobo: d.kobo,
    fee: d.feeKobo,
    state: CARD_STATE[d.state] ?? "review",
    ...(d.failure ? { failure: d.failure } : {}),
    ...(d.stopped ? { stopped: true } : {}),
    ...(CHARGED.has(d.state) ? { isCharged: true as const } : {}),
  };
  return d.pocket === "kash"
    ? { ...base, pocket: "kash", kash: d.creditMicro ?? 0n }
    : { ...base, pocket: "spend", lands: d.landsKobo ?? d.kobo - d.feeKobo };
}

const depositIdSchema = z.string().min(1);
const stepSchema = z.discriminatedUnion("next", [
  z.object({ next: z.literal("pin"), depositId: depositIdSchema }),
  z.object({ next: z.literal("otp"), depositId: depositIdSchema, message: z.string().min(1) }),
  z.object({
    next: z.literal("redirect"),
    depositId: depositIdSchema,
    url: z.url({ protocol: /^https$/ }),
  }),
  z.object({ next: z.literal("done"), deposit: cardDepositSchema }),
]);

function toStep(raw: unknown): CardStep {
  const step = stepSchema.parse(raw);
  return step.next === "done" ? { next: "done", deposit: toCardDeposit(step.deposit) } : step;
}

// the card goes to our backend once, which encrypts it for Flutterwave and keeps none of it
export async function startCardCharge(charge: CardCharge): Promise<CardStep> {
  const { card } = charge;
  return toStep(
    await apiCall("/kash/deposits/card", {
      method: "POST",
      body: {
        pocket: charge.pocket,
        amountNgn: naira(charge.quote.kobo),
        ...(charge.pocket === "kash" && charge.kash ? { kashMicro: String(charge.kash) } : {}),
        card: {
          number: card.number,
          expiryMonth: card.expiryMonth,
          expiryYear: card.expiryYear,
          cvv: card.cvv,
        },
      },
      idempotencyKey: newIdempotencyKey(),
    })
  );
}

export async function submitCardPin(depositId: string, pin: string): Promise<CardStep> {
  return toStep(
    await apiCall(`/kash/deposits/card/${encodeURIComponent(depositId)}/pin`, {
      method: "POST",
      body: { pin },
    })
  );
}

export async function submitCardOtp(depositId: string, otp: string): Promise<CardStep> {
  return toStep(
    await apiCall(`/kash/deposits/card/${encodeURIComponent(depositId)}/otp`, {
      method: "POST",
      body: { otp },
    })
  );
}

export async function getCardDeposit(depositId: string): Promise<CardDeposit> {
  return toCardDeposit(
    cardDepositSchema.parse(await apiCall(`/kash/deposits/card/${encodeURIComponent(depositId)}`))
  );
}

const giftSchema = z.object({
  giftId: z.string().min(1),
  kobo: digits,
  paymentInstructions: depositAccountSchema,
  expiresAt: z.iso.datetime(),
});

// the give page is public: no wallet, so no sign-in
export async function createGift(request: GiftRequest): Promise<OfferingGift> {
  const name = request.name.trim();
  const note = request.note.trim();
  const gift = giftSchema.parse(
    await apiCall("/kash/offerings", {
      method: "POST",
      auth: false,
      body: {
        amountNgn: naira(request.kobo),
        ...(name ? { name } : {}),
        ...(note ? { note } : {}),
      },
    })
  );
  return {
    giftId: gift.giftId,
    account: gift.paymentInstructions,
    kobo: gift.kobo,
    expiresAt: gift.expiresAt,
  };
}

export async function markGiftPaid(giftId: string): Promise<void> {
  await apiCall(`/kash/offerings/${encodeURIComponent(giftId)}/paid`, {
    method: "POST",
    auth: false,
  });
}

// one address per network and token, kept for this wallet, so it can be saved in an exchange
