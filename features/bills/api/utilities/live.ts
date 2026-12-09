import { z } from "zod";
import { apiCall } from "@/api/http";
import { notConnected } from "@/api/not-connected";
import { billsCatalog, daysOf, nairaToKobo, type CatalogBiller } from "../catalog";
import {
  cableLookupSchema,
  meterLookupSchema,
  type CableCustomer,
  type CableLookup,
  type CablePackage,
  type CableProvider,
  type Disco,
  type InternetCustomer,
  type InternetLookup,
  type InternetPlan,
  type InternetProvider,
  type MeterCustomer,
  type MeterLookup,
} from "./schema";

const checkedSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
});

// electricity billers are named like "Ikeja Electric (IKEDC)"
const discoOf = (biller: CatalogBiller) => /\(([A-Z]+)\)/.exec(biller.short)?.[1]?.toLowerCase();

async function discoBiller(disco: Disco) {
  const biller = (await billsCatalog()).electricity.find((b) => discoOf(b) === disco);
  if (!biller) throw new Error("This electricity company isn't available right now.");
  return biller;
}

async function cableBiller(provider: CableProvider) {
  const biller = (await billsCatalog()).cable.find((b) => b.short.toLowerCase() === provider);
  if (!biller) throw new Error("This TV provider isn't available right now.");
  return biller;
}

const validate = (body: Record<string, string>) =>
  apiCall("/kash/bills/validate", { method: "POST", body }).then((raw) => checkedSchema.parse(raw));

export async function verifyMeter(input: MeterLookup): Promise<MeterCustomer> {
  const { disco, meterType, meterNumber } = meterLookupSchema.parse(input);
  const biller = await discoBiller(disco);
  const item = biller.items.find((i) => i.name.toLowerCase() === meterType);
  if (!item)
    throw new Error(
      `${meterType === "prepaid" ? "Prepaid" : "Postpaid"} meters aren't available for this company right now.`
    );
  const bill = { billerCode: biller.code, itemCode: item.code };
  const found = await validate({ category: "electricity", ...bill, customer: meterNumber });
  // the provider doesn't say what a postpaid meter owes
  return { name: found.name, address: found.address ?? "", owedKobo: 0n, bill };
}

export async function verifySmartcard(input: CableLookup): Promise<CableCustomer> {
  const { provider, smartcard } = cableLookupSchema.parse(input);
  const biller = await cableBiller(provider);
  const item = biller.items[0];
  if (!item) throw new Error("This TV provider isn't available right now.");
  const found = await validate({
    category: "cable",
    billerCode: biller.code,
    itemCode: item.code,
    customer: smartcard,
  });
  return { name: found.name, packageId: null, renewsOn: null };
}

export async function getCablePackages(provider: CableProvider): Promise<CablePackage[]> {
  const biller = await cableBiller(provider);
  return biller.items.flatMap((item) =>
    item.amountNgn
      ? [
          {
            id: item.code,
            provider,
            name: item.name,
            channels: null,
            days: daysOf(item),
            kobo: nairaToKobo(item.amountNgn),
            isPopular: false,
            bill: { billerCode: biller.code, itemCode: item.code },
          },
        ]
      : []
  );
}

// the backend has no internet billers; the Internet tile is hidden in live builds
export const verifyInternetAccount = (_input: InternetLookup): Promise<InternetCustomer> =>
  notConnected("Internet");
export const getInternetPlans = (_provider: InternetProvider): Promise<InternetPlan[]> =>
  notConnected("Internet");
