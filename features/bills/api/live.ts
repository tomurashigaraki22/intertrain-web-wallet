import { z } from "zod";
import { apiCall } from "@/api/http";
import { billsCatalog, daysOf, nairaToKobo } from "./catalog";
import { networks, type BillCode, type DataPlan, type Network, type RecentNumber } from "./schema";

const NAME: Record<Network, string> = {
  mtn: "MTN",
  airtel: "Airtel",
  glo: "Glo",
  "9mobile": "9mobile",
};
const savedSchema = z.object({
  recipients: z.array(
    z.object({
      account: z.string(),
      fields: z.record(z.string(), z.string()),
      nickname: z.string().optional(),
    })
  ),
});

export async function getRecentNumbers(): Promise<RecentNumber[]> {
  const { recipients } = savedSchema.parse(await apiCall("/kash/recipients?kind=phone"));
  return recipients.flatMap((saved) => {
    const network = networks.find((id) => id === saved.fields.network);
    return network ? [{ phone: saved.account, name: saved.nickname ?? "", network }] : [];
  });
}

const billerFor = (network: Network) => (biller: { short: string }) =>
  biller.short.toLowerCase() === network;

export async function getAirtimeBill(network: Network): Promise<BillCode> {
  const biller = (await billsCatalog()).airtime.find(billerFor(network));
  const item = biller?.items[0];
  if (!biller || !item) throw new Error(`${NAME[network]} airtime isn't available right now.`);
  return { billerCode: biller.code, itemCode: item.code };
}

const sizeOf = (name: string) =>
  name
    .replace(/^(mtn|airtel|glo|9mobile)\s+/i, "")
    .replace(/\s*\((\d+)\s*(days?|months?)\)/i, "")
    .replace(/\s*data\s+(purchase|bundle)/i, "")
    .replace(/\s+/g, " ")
    .trim();

function validityOf(days: number | null): DataPlan["validity"] {
  if (days === null || days > 31) return "Other";
  if (days <= 2) return "Daily";
  return days <= 7 ? "Weekly" : "Monthly";
}

export async function getDataPlans(network: Network): Promise<DataPlan[]> {
  const biller = (await billsCatalog()).data.find(billerFor(network));
  if (!biller) return [];
  return biller.items.flatMap((item) => {
    if (!item.amountNgn) return [];
    const days = daysOf(item);
    return [
      {
        id: item.code,
        network,
        size: sizeOf(item.name),
        validity: validityOf(days),
        days,
        kobo: nairaToKobo(item.amountNgn),
        isPopular: false,
        bill: { billerCode: biller.code, itemCode: item.code },
      },
    ];
  });
}
