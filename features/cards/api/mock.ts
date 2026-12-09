import type { CardAccount, CardAction, LiveCardAccount } from "./schema";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let account: LiveCardAccount = {
  enabled: true,
  address: "wsk1mockaddress",
  cardholderId: "mock-holder",
  pinSet: true,
  available: "42.50",
  spentToday: "5.00",
  limits: { perPayment: null, daily: null },
  fundingAddress: "wsk1mockfunding",
  cards: [
    {
      id: "a1b2c3d4",
      displayNumber: "13148820",
      state: "active",
      linkedAt: "2026-12-01T10:00:00.000Z",
      lastUsedAt: "2026-12-05T09:00:00.000Z",
    },
  ],
  payments: [
    {
      id: "p1",
      status: "approved",
      declineCode: null,
      amount: "5.00",
      purpose: "offering",
      merchant: "Grace Chapel",
      card: "13148820",
      at: "2026-12-05T09:00:00.000Z",
    },
  ],
};

const minus = (a: string, b: string) => ((Number(a) * 1e6 - Number(b) * 1e6) / 1e6).toFixed(2);

export async function getCardAccount(): Promise<CardAccount> {
  await wait(400);
  return account;
}

export async function runCardAction(action: CardAction) {
  await wait(600);
  if (action.type === "link") {
    account = {
      ...account,
      cards: [
        ...account.cards,
        {
          id: crypto.randomUUID().slice(0, 8),
          displayNumber: "20481936",
          state: "active",
          linkedAt: new Date().toISOString(),
          lastUsedAt: null,
        },
      ],
    };
  } else if (action.type === "withdraw") {
    account = { ...account, available: minus(account.available, action.amount) };
  } else {
    const state = { freeze: "frozen", unfreeze: "active", retire: "retired" }[action.type];
    account = {
      ...account,
      cards: account.cards.map((c) => (c.id === action.cardId ? { ...c, state } : c)),
    };
  }
}

export async function topUpCard(amountMicro: bigint) {
  await wait(600);
  account = {
    ...account,
    available: (Number(account.available) + Number(amountMicro) / 1e6 - 0.001).toFixed(2),
  };
}
