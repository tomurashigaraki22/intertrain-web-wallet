import type { CardTap } from "@/lib/card-tap";
import type { Business, BusinessChange, Businesses, Charge, Paired, TillChange } from "./schema";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const slug = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "purpose";

const store: Business[] = [
  {
    id: "mer_grace",
    name: "Grace Chapel",
    active: true,
    purposes: [
      { slug: "offering", label: "Offering" },
      { slug: "tithe", label: "Tithe" },
    ],
    available: "128.40",
    withdrawalAddress: "wsk1mockaddress",
    today: {
      count: 3,
      amount: "35.00",
      byPurpose: [
        { label: "Offering", count: 2, amount: "15.00" },
        { label: "Tithe", count: 1, amount: "20.00" },
      ],
    },
    payments: [
      {
        id: "pay1",
        status: "approved",
        amount: "20.00",
        purpose: "Tithe",
        card: "13148820",
        till: "Usher 1",
        at: "2026-12-06T09:30:00.000Z",
      },
    ],
    tills: [{ id: "trm_1", label: "Usher 1", active: true, paired: true }],
  },
];
let tills: Businesses["tills"] = [
  {
    terminalId: "trm_1",
    label: "Usher 1",
    merchantName: "Grace Chapel",
    purposes: store[0]!.purposes,
  },
];

const find = (id: string) => {
  const found = store.find((b) => b.id === id);
  if (!found) throw new Error("Business not found.");
  return found;
};
const code = () => ({
  pairCode: "MOCKPAIR42",
  expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
});

export async function getBusinesses(): Promise<Businesses> {
  await wait(400);
  return { enabled: true, businesses: store.map(({ id, name }) => ({ id, name })), tills };
}

export async function registerBusiness(input: { name: string; purposes: string[] }) {
  await wait(600);
  const id = `mer_${crypto.randomUUID().slice(0, 8)}`;
  store.push({
    id,
    name: input.name,
    active: true,
    purposes: input.purposes.map((label) => ({ slug: slug(label), label })),
    available: "0",
    withdrawalAddress: "wsk1mockaddress",
    today: { count: 0, amount: "0", byPurpose: [] },
    payments: [],
    tills: [],
  });
  return id;
}

export async function getBusiness(id: string) {
  await wait(400);
  return structuredClone(find(id));
}

export async function updateBusiness(id: string, change: BusinessChange) {
  await wait(400);
  const b = find(id);
  if (change.name) b.name = change.name;
  if (change.active !== undefined) b.active = change.active;
  if (change.purposes) b.purposes = change.purposes.map((label) => ({ slug: slug(label), label }));
}

export async function addTill(id: string, label: string) {
  await wait(400);
  const till = `trm_${Date.now()}`;
  find(id).tills.push({ id: till, label, active: true, paired: false });
  return { id: till, ...code() };
}

export async function newPairCode() {
  await wait(300);
  return code();
}

export async function updateTill(tillId: string, change: TillChange) {
  await wait(300);
  for (const b of store) {
    const t = b.tills.find((x) => x.id === tillId);
    if (!t) continue;
    if (change.label) t.label = change.label;
    if (change.active !== undefined) t.active = change.active;
    if (change.unpair) t.paired = false;
  }
}

export async function withdrawBusiness(id: string, amount: string) {
  await wait(600);
  const b = find(id);
  b.available = (Number(b.available) - Number(amount)).toFixed(2);
}

export async function pairTill(): Promise<Paired> {
  await wait(500);
  const b = store[0]!;
  tills = [{ terminalId: "trm_1", label: "Usher 1", merchantName: b.name, purposes: b.purposes }];
  return { terminalId: "trm_1", label: "Usher 1", merchantName: b.name };
}

export async function charge(input: {
  tillId: string;
  amount: string;
  purpose: string;
  tap: CardTap;
  pin: string;
}): Promise<Charge> {
  await wait(800);
  if (input.pin === "0000") throw new Error("Wrong PIN. Ask them to try again.");
  return { id: `pay_${Date.now()}`, status: "approved", amount: input.amount, card: "13148820" };
}
