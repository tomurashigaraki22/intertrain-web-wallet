import { notConnected } from "@/api/not-connected";
import type {
  CableCustomer,
  CableLookup,
  CablePackage,
  CableProvider,
  InternetCustomer,
  InternetLookup,
  InternetPlan,
  InternetProvider,
  MeterCustomer,
  MeterLookup,
} from "./schema";

export const verifyMeter = (_input: MeterLookup): Promise<MeterCustomer> =>
  notConnected("Electricity");
export const verifySmartcard = (_input: CableLookup): Promise<CableCustomer> =>
  notConnected("Cable TV");
export const getCablePackages = (_provider: CableProvider): Promise<CablePackage[]> =>
  notConnected("Cable TV");
export const verifyInternetAccount = (_input: InternetLookup): Promise<InternetCustomer> =>
  notConnected("Internet");
export const getInternetPlans = (_provider: InternetProvider): Promise<InternetPlan[]> =>
  notConnected("Internet");
