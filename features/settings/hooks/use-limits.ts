"use client";

import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "../api";

export function useLimits(enabled: boolean) {
  return useQuery({
    queryKey: ["settings", "limits"],
    queryFn: () => settingsApi.getLimits(),
    enabled,
  });
}
