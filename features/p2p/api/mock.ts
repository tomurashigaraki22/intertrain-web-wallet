import { mockCall } from "@/api/mock-call";
import { DEVICE_WALLET_KEY, readDevice, writeDevice } from "@/api/mock-device";
import { MOCK_SCENARIO } from "@/config/env";
import { formatEspees, formatMoney, nairaForEspees } from "@/lib/money";
import { banks, merchantBanks, offers } from "./fixtures";
import {
  espeesWalletSchema,
  maxEspeesFor,
  orderInputSchema,
  type Bank,
  type BankDetails,
  type BankInput,
  type Order,
  type Offer,
  type OrderInput,
  type P2pProfile,
  type Rating,
  type Side,
} from "./schema";

const KEY = "kash.mock.p2p.orders.v2";
const PROFILE_KEY = "kash.mock.p2p.profile.v1";
const ESCROW_MS = 30 * 60_000;
// the other side of the trade, played by the mock
const BUYER_PAYS_MS = 6_000;
const MERCHANT_RELEASES_MS = 6_000;

type Stored = Omit<Order, "rate" | "espees" | "kobo"> & {
  rate: string;
  espees: string;
  kobo: string;
  payWindowMinutes: number;
  lockedAt: string | null;
};

const load = (): Stored[] => readDevice<Stored[]>(KEY) ?? [];
const save = (orders: Stored[]) => writeDevice(KEY, orders.slice(0, 50));
const profile = (): P2pProfile =>
  readDevice<P2pProfile>(PROFILE_KEY) ?? { bank: null, espeesWallet: null };

function toOrder(stored: Stored): Order {
  const order: Order & Partial<Pick<Stored, "payWindowMinutes" | "lockedAt">> = {
    ...stored,
    rate: BigInt(stored.rate),
    espees: BigInt(stored.espees),
    kobo: BigInt(stored.kobo),
  };
  delete order.payWindowMinutes;
  delete order.lockedAt;
  return order;
}

function line(from: Order["log"][number]["from"], text: string, at = new Date()) {
  return { at: at.toISOString(), from, text };
}

const after = (iso: string, ms: number) => new Date(new Date(iso).getTime() + ms);

// moves an order on by the clock, so the mock merchant acts even after a reload
function advance(order: Stored, now = Date.now()): Stored {
  const next = { ...order, log: [...order.log] };
  const expired = now > new Date(order.expiresAt).getTime();
  if (next.status === "awaiting-escrow" && expired) {
    next.status = "canceled";
    next.log.push(line("system", "The Espees weren't locked in time, so the order was canceled."));
  }
  if (next.status === "awaiting-payment" && next.side === "buy" && expired) {
    next.status = "canceled";
    next.log.push(
      line(
        "system",
        "The order timed out before payment, so it was canceled.",
        after(order.expiresAt, 0)
      )
    );
  }
  if (
    next.status === "paid" &&
    order.paidAt &&
    now >= after(order.paidAt, MERCHANT_RELEASES_MS).getTime()
  ) {
    next.status = "completed";
    next.log.push(
      line("merchant", "Got it, thank you. Releasing now.", after(order.paidAt, 5_000))
    );
    next.log.push(
      line(
        "system",
        `${formatEspees(BigInt(order.espees))} sent to your Espees wallet.`,
        after(order.paidAt, MERCHANT_RELEASES_MS)
      )
    );
  }
  if (
    next.side === "sell" &&
    next.status === "awaiting-payment" &&
    order.lockedAt &&
    now >= after(order.lockedAt, BUYER_PAYS_MS).getTime()
  ) {
    next.status = "payment-sent";
    next.paidAt = after(order.lockedAt, BUYER_PAYS_MS).toISOString();
    next.log.push(
      line(
        "merchant",
        `Sent ${formatMoney("NGN", BigInt(order.kobo))} to your ${order.bank?.bank ?? "bank"} account.`,
        after(order.lockedAt, BUYER_PAYS_MS)
      )
    );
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

export async function createOrder(input: OrderInput): Promise<Order> {
  const { offerId, espees } = orderInputSchema.parse(input);
  const offer = offers.find((item) => item.id === offerId);
  if (!offer) throw new Error("That offer is no longer available.");
  const me = profile();
  if (!me.espeesWallet) throw new Error("Add your Espees wallet first.");
  if (offer.side === "sell" && !me.bank)
    throw new Error("Add the bank account the buyer pays into first.");
  if (espees < offer.minEspees || espees > maxEspeesFor(offer)) {
    throw new Error(
      `This merchant trades between ${formatEspees(offer.minEspees)} and ${formatEspees(maxEspeesFor(offer))}.`
    );
  }
  if (MOCK_SCENARIO === "error") throw new Error("The merchant didn't respond. Try another offer.");

  const now = new Date();
  const isBuy = offer.side === "buy";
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
    espees: String(espees),
    kobo: String(nairaForEspees(espees, offer.rate)),
    method: "bank",
    status: isBuy ? "awaiting-payment" : "awaiting-escrow",
    createdAt: now.toISOString(),
    expiresAt: new Date(
      now.getTime() + (isBuy ? offer.payWindowMinutes * 60_000 : ESCROW_MS)
    ).toISOString(),
    paidAt: null,
    bank: isBuy ? { ...merchantBank, accountName: offer.merchant.name } : me.bank,
    // the mock has no Espees payment page; checking the deposit stands in for paying it
    payUrl: null,
    log: [
      line(
        "system",
        isBuy
          ? `Order opened. ${offer.merchant.name}'s Espees are locked in escrow for you.`
          : "Order opened. Lock your Espees in escrow to start the trade.",
        now
      ),
    ],
    payWindowMinutes: offer.payWindowMinutes,
    lockedAt: null,
    rating: null,
  };
  save([order, ...load()]);
  return mockCall(toOrder(order));
}

export async function checkDeposit(id: string): Promise<Order> {
  return mockCall(
    update(id, (order) => {
      if (order.status !== "awaiting-escrow") return order;
      const now = new Date();
      return {
        ...order,
        status: "awaiting-payment",
        lockedAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + order.payWindowMinutes * 60_000).toISOString(),
        log: [...order.log, line("system", "Your Espees are locked. The buyer can pay now.", now)],
      };
    })
  );
}

export async function newPayLink(id: string): Promise<Order> {
  return getOrder(id);
}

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

export async function release(id: string): Promise<Order> {
  return mockCall(
    update(id, (order) => {
      if (order.side !== "sell" || order.status !== "payment-sent")
        throw new Error("There's nothing to release yet.");
      return {
        ...order,
        status: "completed",
        log: [
          ...order.log,
          line("you", "Payment received. Releasing."),
          line("system", "Espees released to the buyer. Trade complete."),
        ],
      };
    })
  );
}

export async function cancelOrder(id: string, reason: string): Promise<Order> {
  return mockCall(
    update(id, (order) => {
      const canCancel =
        order.side === "buy"
          ? order.status === "awaiting-payment"
          : order.status === "awaiting-escrow";
      if (!canCancel) throw new Error("This order can't be canceled now. Open a dispute instead.");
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
      if (order.status !== "paid" && order.status !== "payment-sent")
        throw new Error("A dispute can be opened once the buyer has marked the trade paid.");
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

// the mock merchant answers every message, so the chat never feels dead
function replyTo(order: Stored) {
  if (order.status === "awaiting-payment" && order.side === "buy")
    return "Account details are on the order. Tap I've paid once the transfer goes through.";
  if (order.status === "awaiting-escrow") return "I'll pay as soon as your Espees are locked.";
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
      if (order.rating) throw new Error("You already rated this trade.");
      return { ...order, rating };
    })
  );
}

function you(): string {
  const wallet = readDevice<{ firstName: string; lastName?: string }>(DEVICE_WALLET_KEY);
  return wallet ? `${wallet.firstName} ${wallet.lastName ?? ""}`.trim() : "You";
}

export function getProfile(): Promise<P2pProfile> {
  return mockCall(profile());
}

export async function saveEspeesWallet(wallet: string): Promise<P2pProfile> {
  const next = { ...profile(), espeesWallet: espeesWalletSchema.parse(wallet) };
  writeDevice(PROFILE_KEY, next);
  return mockCall(next);
}

export async function saveBank(input: BankInput): Promise<BankDetails> {
  if (!/^\d{10}$/.test(input.accountNumber)) throw new Error("Enter your 10-digit account number.");
  const bank = { bank: input.bankName, accountNumber: input.accountNumber, accountName: you() };
  writeDevice(PROFILE_KEY, { ...profile(), bank });
  return mockCall(bank);
}

export function getBanks(): Promise<Bank[]> {
  return mockCall(banks, []);
}
