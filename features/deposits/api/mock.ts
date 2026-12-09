import { mockCall } from "@/api/mock-call";
import { readDevice, writeDevice } from "@/api/mock-device";
import { addLedgerEntry } from "@/api/mock-ledger";
import { cardBrand, passesLuhn } from "../lib/card";
import { BUY_RATE, CARD_FEE_BPS, MARKET_RATE, MOCK_CARD_OTP, account } from "./fixtures";
import {
  ONRAMP_MIN_KOBO,
  SPEND_DEPOSIT_MIN_KOBO,
  type CardCharge,
  type CardDeposit,
  type CardQuote,
  type CardStep,
  type DepositPocket,
  type GiftRequest,
  type OfferingGift,
  type OnrampQuote,
} from "./schema";

const KASH_UNIT = 1_000_000n;
const QUOTE_LOCK_MS = 30_000;
const ORDER_MS = 30 * 60_000;

// the markup inside the buy rate, shown as a fee: what they pay minus what the Kash is worth
export function quoteFor(kobo: bigint): OnrampQuote {
  const kash = (kobo * KASH_UNIT) / BUY_RATE;
  const fee = kobo - (kash * MARKET_RATE) / KASH_UNIT;
  return { kobo, fee, kash, rate: BUY_RATE, expiresAt: Date.now() + QUOTE_LOCK_MS };
}

export function getOnrampQuote(kobo: bigint): Promise<OnrampQuote> {
  if (kobo <= 0n) return Promise.reject(new Error("Enter an amount first."));
  return mockCall(quoteFor(kobo));
}

type StoredDeposit = {
  deposit: Pick<CardDeposit, "depositId" | "brand" | "last4" | "state" | "failure" | "stopped"> & {
    kobo: string;
    fee: string;
  };
  pocket: DepositPocket;
  credit: string;
  deliverAt?: number;
};

const DEPOSITS_KEY = "kash.mock.card-deposits.v1";
const KASH_DELIVERY_MS = 3_000;

export function getCardQuote(kobo: bigint): Promise<CardQuote> {
  if (kobo <= 0n) return Promise.reject(new Error("Enter an amount first."));
  const fee = (kobo * CARD_FEE_BPS + 9_999n) / 10_000n;
  return mockCall({ kobo, fee, total: kobo + fee });
}

function storedDeposits() {
  return readDevice<Record<string, StoredDeposit>>(DEPOSITS_KEY) ?? {};
}

function save(id: string, stored: StoredDeposit) {
  writeDevice(DEPOSITS_KEY, { ...storedDeposits(), [id]: stored });
}

function toDeposit(stored: StoredDeposit): CardDeposit {
  const base = {
    ...stored.deposit,
    kobo: BigInt(stored.deposit.kobo),
    fee: BigInt(stored.deposit.fee),
  };
  return stored.pocket === "kash"
    ? { ...base, pocket: "kash", kash: BigInt(stored.credit) }
    : { ...base, pocket: "spend", lands: BigInt(stored.credit) };
}

function credit(stored: StoredDeposit) {
  const amount = BigInt(stored.credit);
  const { depositId, brand, last4, kobo } = stored.deposit;
  addLedgerEntry({
    id: `in-${depositId}`,
    kind: "add_money",
    title: "Added money",
    detail: `${brand} •••• ${last4}`,
    counterparty: { type: "self" },
    pocket: stored.pocket === "spend" ? "spendable" : "kash",
    debitKash: stored.pocket === "spend" ? (amount * KASH_UNIT) / MARKET_RATE : amount,
    kobo: stored.pocket === "spend" ? amount : BigInt(kobo) - BigInt(stored.deposit.fee),
    ...(stored.pocket === "kash" ? { kash: amount } : {}),
    direction: "in",
    status: "success",
    at: new Date().toISOString(),
    receipt: [["Reference", depositId]],
  });
}

// the card is charged: Spend is credited at once, Kash lands once Onswitch delivers
function complete(id: string) {
  const stored = storedDeposits()[id];
  if (!stored) throw new Error("We couldn't find this payment.");
  if (stored.pocket === "spend") {
    const done = { ...stored, deposit: { ...stored.deposit, state: "delivered" as const } };
    save(id, done);
    credit(done);
    return toDeposit(done);
  }
  const buying = { ...stored, deliverAt: Date.now() + KASH_DELIVERY_MS };
  save(id, buying);
  return toDeposit(buying);
}

export function startCardCharge(charge: CardCharge): Promise<CardStep> {
  const { card, quote } = charge;
  const min = charge.pocket === "spend" ? SPEND_DEPOSIT_MIN_KOBO : ONRAMP_MIN_KOBO;
  if (quote.kobo < min) return Promise.reject(new Error("That amount is below the minimum."));
  if (!passesLuhn(card.number)) return Promise.reject(new Error("Check the card number."));
  const depositId = `KSH-CARD-${Date.now().toString().slice(-8)}`;
  const stored: StoredDeposit = {
    deposit: {
      depositId,
      brand: cardBrand(card.number),
      last4: card.number.slice(-4),
      kobo: String(quote.total),
      fee: String(quote.fee),
      state: "charging",
    },
    pocket: charge.pocket,
    credit: String(
      charge.pocket === "kash" ? (charge.kash ?? quoteFor(quote.kobo).kash) : quote.kobo
    ),
  };
  return mockCall(null).then((): CardStep => {
    if (card.cvv === "000") {
      stored.deposit.state = "failed";
      stored.deposit.failure = "Your bank declined this card. Try another card.";
      save(depositId, stored);
      return { next: "done", deposit: toDeposit(stored) };
    }
    if (card.cvv === "059") {
      stored.deposit.state = "failed";
      stored.deposit.failure =
        "Your bank flagged this payment. Call your bank or use another card.";
      stored.deposit.stopped = true;
      save(depositId, stored);
      return { next: "done", deposit: toDeposit(stored) };
    }
    save(depositId, stored);
    if (cardBrand(card.number) === "Visa") {
      return {
        next: "redirect",
        depositId,
        url: `/add-money/?deposit=${encodeURIComponent(depositId)}`,
      };
    }
    return { next: "pin", depositId };
  });
}

export function submitCardPin(depositId: string, pin: string): Promise<CardStep> {
  if (!/^\d{4}$/.test(pin)) return Promise.reject(new Error("Enter your 4-digit card PIN."));
  return mockCall<CardStep>({
    next: "otp",
    depositId,
    message: "Enter the code your bank sent to your phone.",
  });
}

export function submitCardOtp(depositId: string, otp: string): Promise<CardStep> {
  if (otp !== MOCK_CARD_OTP) {
    return Promise.reject(new Error("That code didn't work. Check it and try again."));
  }
  // after the delay, so the error scenario never credits anything
  return mockCall(null).then((): CardStep => ({ next: "done", deposit: complete(depositId) }));
}

export function getCardDeposit(depositId: string): Promise<CardDeposit> {
  let stored = storedDeposits()[depositId];
  if (!stored) return Promise.reject(new Error("We couldn't find this payment."));
  // a 3D Secure return lands here with the charge still open
  if (stored.deposit.state === "charging" && stored.deliverAt === undefined) {
    complete(depositId);
    stored = storedDeposits()[depositId];
  }
  if (stored.deposit.state === "charging" && Date.now() >= (stored.deliverAt ?? 0)) {
    stored = { ...stored, deposit: { ...stored.deposit, state: "delivered" } };
    save(depositId, stored);
    credit(stored);
  }
  return mockCall(toDeposit(stored));
}

export function createGift(request: GiftRequest): Promise<OfferingGift> {
  if (request.kobo <= 0n) return Promise.reject(new Error("Enter an amount first."));
  const at = Date.now();
  return mockCall({
    giftId: `GIFT-${String(at).slice(-8)}`,
    account: { ...account, accountName: "Kash / Offering" },
    kobo: request.kobo,
    expiresAt: new Date(at + ORDER_MS).toISOString(),
  });
}

export function markGiftPaid(_giftId: string): Promise<void> {
  return mockCall(undefined);
}
