import { z } from "zod";

export const depositAccountSchema = z.object({
  accountNumber: z.string().regex(/^\d{10}$/),
  // some one-time accounts come back without a name; the card leaves the row out rather than guess one
  accountName: z.string().min(1).optional(),
  bankName: z.string().min(1),
});
export type DepositAccount = z.infer<typeof depositAccountSchema>;

export type OnrampQuote = {
  // what the card is charged, what we keep, and the Kash that lands
  kobo: bigint;
  fee: bigint;
  kash: bigint;
  // kobo per 1 Kash
  rate: bigint;
  expiresAt: number;
};

// the card fee sits on top of the typed amount, so the whole amount goes in
export type CardQuote = { kobo: bigint; fee: bigint; total: bigint };

// held only in the card screen's state and sent once; never stored, logged or put in a URL
export type CardDetails = { number: string; expiryMonth: string; expiryYear: string; cvv: string };

export type CardDepositState = "charging" | "delivered" | "failed" | "review";

export type CardDeposit = {
  depositId: string;
  brand: string;
  last4: string;
  // the total charged to the card, card fee included
  kobo: bigint;
  fee: bigint;
  state: CardDepositState;
  failure?: string;
  // the bank holds this card for the day, so trying it again only deepens the lock
  stopped?: boolean;
  // the card was charged, even while the Kash is still being bought
  isCharged?: true;
} & ({ pocket: "kash"; kash: bigint } | { pocket: "spend"; lands: bigint });

// kash is the exact Kash bought for the dollars chosen; fees sit on top of it, never inside it
export type CardCharge = {
  pocket: DepositPocket;
  quote: CardQuote;
  card: CardDetails;
  kash?: bigint;
};

// what Flutterwave asks for next: the card PIN, the bank's OTP, or the bank's 3D Secure page
export type CardStep =
  | { next: "pin"; depositId: string }
  | { next: "otp"; depositId: string; message: string }
  | { next: "redirect"; depositId: string; url: string }
  | { next: "done"; deposit: CardDeposit };

// an offering from the public give page: an account for this amount, paid into the church's wallet
export type OfferingGift = {
  giftId: string;
  account: DepositAccount;
  kobo: bigint;
  expiresAt: string;
};

export type GiftRequest = { kobo: bigint; name: string; note: string };

export type DepositPocket = "kash" | "spend";

export const ONRAMP_MIN_KOBO = 150_000n;
export const SPEND_DEPOSIT_MIN_KOBO = 10_000n;
