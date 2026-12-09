import { z } from "zod";
import { apiCall } from "@/api/http";

const itemSchema = z.object({
  code: z.string().min(1),
  name: z.string(),
  amountNgn: z.string().optional(),
  validity: z.string().optional(),
});
const billerSchema = z.object({
  code: z.string().min(1),
  short: z.string(),
  items: z.array(itemSchema),
});
const catalogSchema = z.object({
  catalog: z.object({
    airtime: z.array(billerSchema),
    data: z.array(billerSchema),
    electricity: z.array(billerSchema),
    cable: z.array(billerSchema),
  }),
});

export type CatalogBiller = z.infer<typeof billerSchema>;
export type CatalogItem = z.infer<typeof itemSchema>;
type Catalog = z.infer<typeof catalogSchema>["catalog"];

const KEEP_MS = 10 * 60_000;
let cached: { at: number; value: Promise<Catalog> } | null = null;

// one catalog read serves every bills screen for a while; a failed read is not kept
export function billsCatalog(): Promise<Catalog> {
  if (!cached || Date.now() - cached.at > KEEP_MS) {
    const value = apiCall("/kash/bills/catalog").then((raw) => catalogSchema.parse(raw).catalog);
    cached = { at: Date.now(), value };
    value.catch(() => {
      if (cached?.value === value) cached = null;
    });
  }
  return cached.value;
}

export function forgetCatalog() {
  cached = null;
}

export function nairaToKobo(naira: string): bigint {
  const [whole = "0", fraction = ""] = naira.split(".");
  return BigInt(whole) * 100n + BigInt(`${fraction}00`.slice(0, 2));
}

// "30s" and "30" are days; a plan name like "(7 days)" or "(1 Month)" fills in when the field is missing
export function daysOf(item: CatalogItem): number | null {
  const field = Number.parseInt(item.validity ?? "", 10);
  if (field > 0) return field;
  const days = /\((\d+)\s*days?\)/i.exec(item.name);
  if (days) return Number(days[1]);
  const months = /\((\d+)\s*months?\)/i.exec(item.name);
  return months ? Number(months[1]) * 30 : null;
}
