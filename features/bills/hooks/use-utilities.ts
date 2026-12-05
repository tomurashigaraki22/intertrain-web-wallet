"use client";

import { useQuery } from "@tanstack/react-query";
import { utilitiesApi } from "../api/utilities";
import {
  INTERNET_ACCOUNT,
  METER_NUMBER,
  SMARTCARD_NUMBER,
  type CableProvider,
  type Disco,
  type InternetProvider,
  type MeterType,
} from "../api/utilities/schema";

// each lookup runs on its own once the number is complete, like a bank name check
export function useMeterCustomer(disco: Disco | null, meterType: MeterType, meterNumber: string) {
  return useQuery({
    queryKey: ["bills", "meter", disco, meterType, meterNumber],
    queryFn: () => utilitiesApi.verifyMeter({ disco: disco ?? "ikedc", meterType, meterNumber }),
    enabled: disco !== null && METER_NUMBER.test(meterNumber),
    retry: false,
  });
}

export function useCableCustomer(provider: CableProvider | null, smartcard: string) {
  return useQuery({
    queryKey: ["bills", "smartcard", provider, smartcard],
    queryFn: () => utilitiesApi.verifySmartcard({ provider: provider ?? "dstv", smartcard }),
    enabled: provider !== null && SMARTCARD_NUMBER.test(smartcard),
    retry: false,
  });
}

export function useCablePackages(provider: CableProvider | null) {
  return useQuery({
    queryKey: ["bills", "cable-packages", provider],
    queryFn: () => utilitiesApi.getCablePackages(provider ?? "dstv"),
    enabled: provider !== null,
  });
}

export function useInternetCustomer(provider: InternetProvider | null, account: string) {
  return useQuery({
    queryKey: ["bills", "internet-account", provider, account],
    queryFn: () => utilitiesApi.verifyInternetAccount({ provider: provider ?? "smile", account }),
    enabled: provider !== null && INTERNET_ACCOUNT.test(account),
    retry: false,
  });
}

export function useInternetPlans(provider: InternetProvider | null) {
  return useQuery({
    queryKey: ["bills", "internet-plans", provider],
    queryFn: () => utilitiesApi.getInternetPlans(provider ?? "smile"),
    enabled: provider !== null,
  });
}
