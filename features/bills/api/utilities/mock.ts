import { mockCall } from "@/api/mock-call";
import {
  CABLE_NAME,
  DISCO_NAME,
  INTERNET_NAME,
  MISSING_SUFFIX,
  cablePackages,
  customerNames,
  internetPlans,
  streets,
} from "./fixtures";
import {
  cableLookupSchema,
  internetLookupSchema,
  meterLookupSchema,
  type CableCustomer,
  type CableLookup,
  type CablePackage,
  type CableProvider,
  type InternetCustomer,
  type InternetLookup,
  type InternetPlan,
  type InternetProvider,
  type MeterCustomer,
  type MeterLookup,
} from "./schema";

function pick<T>(list: T[], digits: string): T {
  const index = [...digits].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return list[index % list.length] as T;
}

async function notFound(message: string): Promise<never> {
  await mockCall(null);
  throw new Error(message);
}

export async function verifyMeter(input: MeterLookup): Promise<MeterCustomer> {
  const { disco, meterType, meterNumber } = meterLookupSchema.parse(input);
  if (meterNumber.endsWith(MISSING_SUFFIX)) {
    return notFound(
      `${DISCO_NAME[disco].name} doesn't know this meter. Check the number and the provider.`
    );
  }
  return mockCall({
    name: pick(customerNames, meterNumber),
    address: pick(streets, meterNumber),
    owedKobo: meterType === "postpaid" ? 1_245_000n : 0n,
    bill: { billerCode: `BIL-${disco}`, itemCode: `${disco}-${meterType}` },
  });
}

export async function verifySmartcard(input: CableLookup): Promise<CableCustomer> {
  const { provider, smartcard } = cableLookupSchema.parse(input);
  if (smartcard.endsWith(MISSING_SUFFIX)) {
    return notFound(
      `We couldn't find this ${CABLE_NAME[provider]} card. Check the number on the decoder.`
    );
  }
  const options = cablePackages.filter((item) => item.provider === provider);
  return mockCall({
    name: pick(customerNames, smartcard),
    packageId: pick(options, smartcard).id,
    renewsOn: "2026-12-18",
  });
}

export function getCablePackages(provider: CableProvider): Promise<CablePackage[]> {
  return mockCall(cablePackages.filter((item) => item.provider === provider));
}

export async function verifyInternetAccount(input: InternetLookup): Promise<InternetCustomer> {
  const { provider, account } = internetLookupSchema.parse(input);
  if (account.endsWith(MISSING_SUFFIX)) {
    return notFound(`${INTERNET_NAME[provider]} doesn't recognise this account.`);
  }
  return mockCall({ name: pick(customerNames, account) });
}

export function getInternetPlans(provider: InternetProvider): Promise<InternetPlan[]> {
  return mockCall(internetPlans.filter((plan) => plan.provider === provider));
}
