import { mockCall } from "@/api/mock-call";
import { clearDevice, readDevice, writeDevice } from "@/api/mock-device";
import { ledgerEntries } from "@/api/mock-ledger";
import type { Approval } from "@/hooks/use-approve";
import { FEE_DETAIL } from "./fee";
import { DEFAULT_LIMIT } from "../constants";
import { SAMPLE_PURCHASES } from "./fixtures";
import {
  newCardSchema,
  type Card,
  type CardSecrets,
  type CardSetting,
  type CardTransaction,
  type NewCard,
} from "./schema";

export const CARD_KEY = "kash.mock.cards.v1";
const APPROVAL_TTL_MS = 120_000;
const DAY_MS = 86_400_000;

type Stored = Omit<Card, "balance" | "monthlyLimit" | "spentThisMonth"> & {
  balance: string;
  monthlyLimit: string;
  spentThisMonth: string;
  secrets: CardSecrets;
};

function read(): Stored | null {
  return readDevice<Stored>(CARD_KEY);
}

function write(card: Stored) {
  writeDevice(CARD_KEY, card);
}

// top-ups paid through the payment flow land in the shared ledger with this detail
const isTopUp = (detail: string, last4: string) => detail === `Top-up •••• ${last4}`;

function toCard(stored: Stored): Card {
  const toppedUp = ledgerEntries()
    .filter(
      (entry) =>
        entry.kind === "card" && entry.status !== "failed" && isTopUp(entry.detail, stored.last4)
    )
    .reduce((sum, entry) => sum + entry.debitKash, 0n);
  return {
    id: stored.id,
    kind: stored.kind,
    nameOnCard: stored.nameOnCard,
    last4: stored.last4,
    status: stored.status,
    settings: stored.settings,
    createdAt: stored.createdAt,
    balance: BigInt(stored.balance) + toppedUp,
    monthlyLimit: BigInt(stored.monthlyLimit),
    spentThisMonth: BigInt(stored.spentThisMonth),
  };
}

async function update(change: (card: Stored) => Stored): Promise<Card> {
  const stored = read();
  if (!stored) throw new Error("You don't have a Kash Card yet.");
  const next = change(stored);
  write(next);
  return mockCall(toCard(next));
}

function checkApproval(approval: Approval | null) {
  if (!approval || Date.now() - approval.approvedAt > APPROVAL_TTL_MS) {
    throw new Error("Approve with your passkey or PIN first.");
  }
}

function digits(length: number) {
  return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("");
}

export function getCard(): Promise<Card | null> {
  const stored = read();
  return mockCall(stored ? toCard(stored) : null, null);
}

const FEE_WINDOW_MS = 30 * 60_000;

// a physical card is only ordered once its fee has gone through
function hasPaidFee() {
  return ledgerEntries().some(
    (entry) =>
      entry.kind === "card" &&
      entry.detail === FEE_DETAIL &&
      entry.status === "success" &&
      Date.now() - new Date(entry.at).getTime() < FEE_WINDOW_MS
  );
}

export async function issueCard(input: NewCard): Promise<Card> {
  const order = newCardSchema.parse(input);
  if (order.kind === "physical" && !hasPaidFee()) {
    throw new Error("We didn't receive the card fee, so nothing was ordered or charged.");
  }
  const number = `5399${digits(12)}`;
  const expiry = new Date();
  write({
    id: `card-${Date.now()}`,
    kind: order.kind,
    nameOnCard: order.nameOnCard.toUpperCase(),
    last4: number.slice(-4),
    balance: "0",
    status: order.kind === "physical" ? "ordered" : "active",
    monthlyLimit: String(DEFAULT_LIMIT),
    spentThisMonth: "0",
    settings: {
      online: true,
      contactless: order.kind === "physical",
      atm: order.kind === "physical",
    },
    createdAt: new Date().toISOString(),
    secrets: {
      number,
      expiry: `${String(expiry.getMonth() + 1).padStart(2, "0")}/${String((expiry.getFullYear() + 4) % 100).padStart(2, "0")}`,
      cvv: digits(3),
    },
  });
  await new Promise((resolve) => setTimeout(resolve, 1_800));
  return toCard(read() as Stored);
}

export async function setFrozen(isFrozen: boolean): Promise<Card> {
  return update((card) => {
    if (card.status === "ordered") throw new Error("You can freeze the card once it arrives.");
    return { ...card, status: isFrozen ? "frozen" : "active" };
  });
}

export async function setLimit(limit: bigint, approval: Approval | null): Promise<Card> {
  checkApproval(approval);
  if (limit <= 0n) throw new Error("Set a limit above 0 Kash.");
  return update((card) => ({ ...card, monthlyLimit: String(limit) }));
}

export async function setSetting(setting: CardSetting, isOn: boolean): Promise<Card> {
  return update((card) => ({ ...card, settings: { ...card.settings, [setting]: isOn } }));
}

export async function revealDetails(approval: Approval | null): Promise<CardSecrets> {
  checkApproval(approval);
  const stored = read();
  if (!stored) throw new Error("You don't have a Kash Card yet.");
  return mockCall(stored.secrets);
}

export function getCardTransactions(): Promise<CardTransaction[]> {
  const stored = read();
  if (!stored) return mockCall([], []);
  const topUps: CardTransaction[] = ledgerEntries()
    .filter((entry) => entry.kind === "card" && isTopUp(entry.detail, stored.last4))
    .map((entry) => ({
      id: entry.id,
      merchant: "Card top-up",
      detail: "From Kash ESP",
      kind: "top_up",
      amount: entry.debitKash,
      status:
        entry.status === "success"
          ? "completed"
          : entry.status === "canceled"
            ? "failed"
            : entry.status,
      at: entry.at,
    }));
  // a card older than a day shows the kind of spending it would have
  const isSettled = Date.now() - new Date(stored.createdAt).getTime() > DAY_MS;
  const purchases: CardTransaction[] = isSettled
    ? SAMPLE_PURCHASES.map((sample, index) => ({
        id: `card-tx-${index}`,
        merchant: sample.merchant,
        detail: sample.detail,
        kind: "purchase",
        amount: sample.amount,
        status: "completed",
        at: new Date(Date.now() - sample.daysAgo * DAY_MS).toISOString(),
      }))
    : [];
  return mockCall(
    [...topUps, ...purchases].sort((a, b) => b.at.localeCompare(a.at)),
    []
  );
}

export function removeCard(): Promise<null> {
  clearDevice(CARD_KEY);
  return mockCall(null);
}
