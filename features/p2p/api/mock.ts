import { mockCall } from "@/api/mock-call";
import { DEVICE_WALLET_KEY, readDevice, writeDevice } from "@/api/mock-device";
import { addLedgerEntry, updateLedgerEntry } from "@/api/mock-ledger";
import { MOCK_SCENARIO } from "@/config/env";
import type { Approval } from "@/hooks/use-approve";
import { formatKash, formatMoney } from "@/lib/money";
import { merchantBanks, offers, payoutAccount } from "./fixtures";
import {
  maxKashFor,
  methods,
  orderInputSchema,
  type BankDetails,
  type Offer,
  type Order,
  type OrderInput,
  type Rating,
  type Side,
} from "./schema";

const KEY = "kash.mock.p2p.orders.v1";
const KASH_UNIT = 1_000_000n;
const ORDER_MS = 15 * 60_000;
// the other side of the trade, played by the mock
const BUYER_PAYS_MS = 6_000;
const MERCHANT_RELEASES_MS = 6_000;
const APPROVAL_TTL_MS = 120_000;

type Stored = Omit<Order, "rate" | "kash" | "kobo"> & {
  rate: string;
  kash: string;
  kobo: string;
  isRecorded: boolean;
};

// orders saved before Phoenix became the only bank used methods that no longer exist
function load(): Stored[] {
  return (readDevice<Stored[]>(KEY) ?? []).filter((order) =>
    (methods as readonly string[]).includes(order.method)
  );
}

function save(orders: Stored[]) {
  writeDevice(KEY, orders.slice(0, 50));
}

function toOrder(stored: Stored): Order {
  const order: Order & { isRecorded?: boolean } = {
    ...stored,
    rate: BigInt(stored.rate),
    kash: BigInt(stored.kash),
    kobo: BigInt(stored.kobo),
    rating: stored.rating ?? null,
  };
  delete order.isRecorded;
  return order;
}

function line(from: Order["log"][number]["from"], text: string, at = new Date()) {
  return { at: at.toISOString(), from, text };
}

function nairaFor(kash: bigint, rate: bigint) {
  return (kash * rate) / KASH_UNIT;
}

function record(
  order: Stored,
  title: string,
  direction: "in" | "out",
  status: "success" | "pending" = "success"
) {
  addLedgerEntry({
    id: `${order.id}-${direction}`,
    kind: "p2p",
    title,
    detail: `P2P · @${order.merchant.username}`,
    counterparty: { type: "person", username: order.merchant.username },
    pocket: "kash",
    debitKash: BigInt(order.kash),
    kobo: BigInt(order.kobo),
    kash: BigInt(order.kash),
    direction,
    status,
    at: new Date().toISOString(),
    receipt: [
      ["Merchant", order.merchant.name],
      ["Rate", `${formatMoney("NGN", BigInt(order.rate))} per Kash`],
      ["Naira", formatMoney("NGN", BigInt(order.kobo))],
      ["Order", order.reference],
    ],
  });
}

// moves an order on by the clock, so the mock merchant acts even after a reload
function advance(order: Stored, now = Date.now()): Stored {
  const next = { ...order, log: [...order.log] };
  const created = new Date(order.createdAt).getTime();
  if (order.side === "buy") {
    if (next.status === "awaiting-payment" && now > new Date(order.expiresAt).getTime()) {
      next.status = "canceled";
      next.log.push(
        line(
          "system",
          "The order timed out before payment, so it was canceled.",
          new Date(order.expiresAt)
        )
      );
    }
    if (next.status === "paid" && order.paidAt) {
      const releaseAt = new Date(order.paidAt).getTime() + MERCHANT_RELEASES_MS;
      if (now >= releaseAt) {
        next.status = "completed";
        next.log.push(
          line("merchant", "Got it, thank you. Releasing now.", new Date(releaseAt - 1_000))
        );
        next.log.push(
          line(
            "system",
            `${formatKash(BigInt(order.kash))} is in your Kash ESP.`,
            new Date(releaseAt)
          )
        );
      }
    }
  } else if (next.status === "awaiting-payment" && now >= created + BUYER_PAYS_MS) {
    next.status = "payment-sent";
    next.paidAt = new Date(created + BUYER_PAYS_MS).toISOString();
    next.log.push(
      line(
        "merchant",
        `Sent ${formatMoney("NGN", BigInt(order.kobo))} to your ${order.bank.bank} account.`,
        new Date(created + BUYER_PAYS_MS)
      )
    );
  }
  if (next.side === "buy" && next.status === "completed" && !next.isRecorded) {
    record(next, `Bought Kash from ${next.merchant.name}`, "in");
    next.isRecorded = true;
  }
  return next;
}

function refresh(): Stored[] {
  const orders = load().map((order) => advance(order));
  save(orders);
  return orders;
}

function update(id: string, change: (order: Stored) => Stored): Order {
  const orders = refresh();
  const index = orders.findIndex((order) => order.id === id);
  const found = orders[index];
  if (!found) throw new Error("We couldn't find that order.");
  const changed = change(found);
  orders[index] = changed;
  save(orders);
  return toOrder(changed);
}

function isFresh(approval: Approval | null) {
  return approval !== null && Date.now() - approval.approvedAt <= APPROVAL_TTL_MS;
}

export function getOffers(side: Side): Promise<Offer[]> {
  return mockCall(
    offers.filter((offer) => offer.side === side),
    []
  );
}

export function getOrders(): Promise<Order[]> {
  return mockCall(refresh().map(toOrder), []);
}

export function getOrder(id: string): Promise<Order> {
  const found = refresh().find((order) => order.id === id);
  if (!found) return Promise.reject(new Error("We couldn't find that order."));
  return mockCall(toOrder(found));
}

// a sale locks the Kash in escrow straight away, so it needs the person's approval first
export async function createOrder(input: OrderInput, approval: Approval | null): Promise<Order> {
  const { offerId, kash, method } = orderInputSchema.parse(input);
  const offer = offers.find((item) => item.id === offerId);
  if (!offer) throw new Error("That offer is no longer available.");
  if (kash < offer.minKash || kash > maxKashFor(offer)) {
    throw new Error(
      `This merchant trades between ${formatKash(offer.minKash)} and ${formatKash(maxKashFor(offer))}.`
    );
  }
  if (offer.side === "sell" && !isFresh(approval)) {
    throw new Error("Approve the sale with your passkey or PIN to put your Kash in escrow.");
  }
  if (MOCK_SCENARIO === "error") throw new Error("The merchant didn't respond. Try another offer.");

  const now = new Date();
  const merchantBank = merchantBanks[offer.merchant.id] ?? {
    bank: "Phoenix MFB",
    accountNumber: "5020000000",
  };
  const order: Stored = {
    id: `p2p-${now.getTime()}`,
    reference: `P2P${now.getTime().toString().slice(-7)}`,
    side: offer.side,
    offerId,
    merchant: offer.merchant,
    rate: String(offer.rate),
    kash: String(kash),
    kobo: String(nairaFor(kash, offer.rate)),
    method,
    status: "awaiting-payment",
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ORDER_MS).toISOString(),
    paidAt: null,
    bank:
      offer.side === "buy"
        ? { ...merchantBank, accountName: offer.merchant.name }
        : { ...payoutAccount, accountName: you() },
    log: [
      line(
        "system",
        offer.side === "buy"
          ? `Order opened. ${offer.merchant.name}'s Kash is locked in escrow for you.`
          : "Order opened. Your Kash is locked in escrow until you release it.",
        now
      ),
      line(
        "merchant",
        offer.side === "buy"
          ? "Hi! Pay to the account shown and tap I've paid."
          : "Hi! Sending your naira now.",
        now
      ),
    ],
    isRecorded: false,
    rating: null,
  };
  // the Kash leaves at once, into escrow, but the sale is only done when it is released
  if (offer.side === "sell")
    record(order, `Selling Kash to ${offer.merchant.name}`, "out", "pending");
  save([order, ...load()]);
  return mockCall(toOrder(order));
}

// async so a refused change rejects instead of throwing
export async function markPaid(id: string): Promise<Order> {
  return mockCall(
    update(id, (order) => {
      if (order.side !== "buy" || order.status !== "awaiting-payment")
        throw new Error("This order can't be marked as paid now.");
      return {
        ...order,
        status: "paid",
        paidAt: new Date().toISOString(),
        log: [...order.log, line("you", "I've paid.")],
      };
    })
  );
}

export async function release(id: string, approval: Approval | null): Promise<Order> {
  if (!isFresh(approval))
    return Promise.reject(new Error("Approve the release with your passkey or PIN."));
  return mockCall(
    update(id, (order) => {
      if (order.side !== "sell" || order.status !== "payment-sent")
        throw new Error("There's nothing to release yet.");
      updateLedgerEntry(`${order.id}-out`, {
        status: "success",
        title: `Sold Kash to ${order.merchant.name}`,
      });
      return {
        ...order,
        status: "completed",
        log: [
          ...order.log,
          line("you", "Payment received. Releasing."),
          line("system", "Kash released to the buyer. Trade complete."),
        ],
      };
    })
  );
}

export async function cancelOrder(id: string, reason: string): Promise<Order> {
  return mockCall(
    update(id, (order) => {
      if (order.status !== "awaiting-payment")
        throw new Error("This order can't be canceled now. Open a dispute instead.");
      if (order.side === "sell") {
        updateLedgerEntry(`${order.id}-out`, {
          status: "canceled",
          title: `Sale to ${order.merchant.name} canceled`,
          detail: "Your Kash came back from escrow",
        });
      }
      return {
        ...order,
        status: "canceled",
        log: [...order.log, line("you", `I canceled the order: ${reason}`)],
      };
    })
  );
}

export async function openDispute(id: string, reason: string): Promise<Order> {
  return mockCall(
    update(id, (order) => {
      if (order.status === "completed" || order.status === "canceled")
        throw new Error("This order is closed.");
      return {
        ...order,
        status: "disputed",
        log: [
          ...order.log,
          line("you", reason),
          line(
            "system",
            "Dispute opened. The escrow stays locked while our team reviews it, usually within 24 hours."
          ),
        ],
      };
    })
  );
}

function you(): string {
  const wallet = readDevice<{ firstName: string; lastName?: string }>(DEVICE_WALLET_KEY);
  return wallet ? `${wallet.firstName} ${wallet.lastName ?? ""}`.trim() : "You";
}

export function getPayoutAccount(): Promise<BankDetails> {
  return mockCall({ ...payoutAccount, accountName: you() });
}

// the mock merchant answers every message, so the chat never feels dead
function replyTo(order: Stored) {
  if (order.status === "awaiting-payment" && order.side === "buy")
    return "Account details are on the order. Tap I've paid once the transfer goes through.";
  if (order.status === "paid") return "Checking my bank app now, give me a minute.";
  if (order.status === "awaiting-payment" || order.status === "payment-sent")
    return "Transfer is on its way. Check your bank app.";
  if (order.status === "disputed") return "I've added my side to the dispute.";
  return "Thanks for trading with me!";
}

export async function sendMessage(id: string, text: string): Promise<Order> {
  const message = text.trim();
  if (!message) return Promise.reject(new Error("Type a message first."));
  return mockCall(
    update(id, (order) => {
      if (order.status === "canceled") throw new Error("This order is closed.");
      const now = new Date();
      return {
        ...order,
        log: [
          ...order.log,
          line("you", message.slice(0, 500), now),
          line("merchant", replyTo(order), new Date(now.getTime() + 1_000)),
        ],
      };
    })
  );
}

export async function rateOrder(id: string, rating: Rating): Promise<Order> {
  return mockCall(
    update(id, (order) => {
      if (order.status !== "completed") throw new Error("You can rate once the trade is done.");
      return { ...order, rating };
    })
  );
}
