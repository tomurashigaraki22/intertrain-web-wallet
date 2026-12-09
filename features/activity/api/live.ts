import { z } from "zod";
import { apiCall } from "@/api/http";
import { BRANDS, type BrandId } from "@/lib/brands";
import { activityListSchema, type Activity } from "./schema";

const digits = z.string().regex(/^\d+$/).transform(BigInt);
const itemSchema = z.object({
  id: z.string().min(1),
  kind: z.enum([
    "add_money",
    "transfer",
    "airtime",
    "data",
    "electricity",
    "cable",
    "send",
    "receive",
  ]),
  pocket: z.enum(["kash", "spend"]),
  direction: z.enum(["in", "out"]),
  status: z.enum(["success", "pending", "failed", "canceled"]),
  at: z.iso.datetime(),
  kobo: digits,
  micro: digits,
  detail: z.record(z.string(), z.string()),
});
const responseSchema = z.object({ items: z.array(itemSchema) });
type Item = z.infer<typeof itemSchema>;

const POCKET = { kash: "Kash ESP", spend: "Spend" } as const;
const BILL = { airtime: "airtime", data: "data", electricity: "", cable: "" } as const;

// a biller's name to its logo, when we have one, by its first word ("MTN VTU" → mtn)
function brandOf(name: string): BrandId | null {
  const words = name.toLowerCase().split(/\s+/);
  const key = words[0] === "ikeja" ? "ikeja-electric" : words[0];
  return key && key in BRANDS ? (key as BrandId) : null;
}

const masked = (value: string) =>
  value.length > 7 ? `${value.slice(0, 4)} *** ${value.slice(-4)}` : value;

type Base = Pick<Activity, "id" | "status" | "at" | "kash">;

function sendActivity(item: Item, base: Base): Activity {
  const d = item.detail;
  // a Kash send is counted in Kash; kobo is its naira value when it was sent, kept for totals
  const kobo = item.kobo;
  const receipt: Array<[string, string]> = d.reference ? [["Reference", d.reference]] : [];
  if (d.to === "wallet") {
    return {
      ...base,
      kind: "send",
      title: `${d.token ?? "Crypto"} wallet`,
      detail: d.network ? `On ${d.network}` : "Outside wallet",
      counterparty: { type: "self" },
      kobo,
      direction: "out",
      receipt: [...receipt, ["They get", d.receive ?? ""], ["Network", d.network ?? ""]],
    };
  }
  const handle = d.username ? `@${d.username}` : "Someone";
  const name = d.firstName || handle;
  return {
    ...base,
    kind: item.kind,
    title: name,
    detail: d.username ? handle : "",
    counterparty: d.username ? { type: "person", username: d.username } : { type: "self" },
    kobo,
    direction: item.kind === "receive" ? "in" : "out",
    receipt: [
      ...receipt,
      [item.kind === "receive" ? "From" : "To", handle],
      ...(d.address ? [["Wallet", d.address] as [string, string]] : []),
    ],
  };
}

function toActivity(item: Item): Activity | null {
  const base = {
    id: item.id,
    status: item.status,
    at: item.at,
    kash: item.micro > 0n ? item.micro : undefined,
  };
  // the service records a naira value for everything it lists; a row without one is older than that
  if (item.kobo === 0n) return null;
  if (item.kind === "add_money" && item.detail.via === "crypto") {
    const token = item.detail.token ?? "crypto";
    return {
      ...base,
      kind: "add_money",
      title: item.detail.held ? "Deposit on hold" : "Added money",
      detail: item.detail.held ? "Too small to add. Support will help." : `From ${token}`,
      counterparty: { type: "self" },
      kobo: item.kobo,
      direction: "in",
      receipt: [
        ["From", `${token} on ${item.detail.network ?? ""}`.trim()],
        ["To", POCKET[item.pocket]],
      ],
    };
  }
  if (item.kind === "send" || item.kind === "receive") return sendActivity(item, base);
  if (item.kind === "add_money") {
    return {
      ...base,
      kind: "add_money",
      title: "Added money",
      detail: `Bank transfer to ${POCKET[item.pocket]}`,
      counterparty: { type: "self" },
      kobo: item.kobo,
      direction: "in",
      receipt: [["To", POCKET[item.pocket]]],
    };
  }
  if (item.kind === "transfer") {
    const name = item.detail.accountName ?? "Bank account";
    return {
      ...base,
      kind: "transfer",
      title: `To ${name}`,
      detail: `Account •• ${item.detail.accountLast4 ?? ""}`.trim(),
      counterparty: { type: "self" },
      kobo: item.kobo,
      direction: "out",
      receipt: [
        ["Account name", name],
        ["From", POCKET[item.pocket]],
      ],
    };
  }
  const biller = item.detail.biller ?? "Bill";
  const brand = brandOf(biller);
  const customer = item.detail.customer ?? "";
  const receipt: Array<[string, string]> = [
    [item.kind === "airtime" || item.kind === "data" ? "Phone number" : "Customer", customer],
    ["Plan", item.detail.item ?? ""],
  ];
  if (item.detail.token) receipt.push(["Token", item.detail.token]);
  if (item.detail.units) receipt.push(["Units", item.detail.units]);
  return {
    ...base,
    kind: item.kind,
    title: BILL[item.kind] ? `${biller} ${BILL[item.kind]}` : biller,
    detail: masked(customer),
    counterparty: brand ? { type: "brand", id: brand } : { type: "self" },
    kobo: item.kobo,
    direction: "out",
    receipt,
  };
}

// transfers made outside Kash are not here: the chain has no history feed for an address
export async function getActivity(): Promise<Activity[]> {
  const { items } = responseSchema.parse(await apiCall("/kash/activity"));
  return activityListSchema.parse(
    items.map(toActivity).filter((item): item is Activity => item !== null)
  );
}

export async function getActivityItem(id: string): Promise<Activity | null> {
  return (await getActivity()).find((item) => item.id === id) ?? null;
}
