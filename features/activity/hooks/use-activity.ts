import { queryOptions, useQuery } from "@tanstack/react-query";
import { activityApi } from "../api";

const activityQuery = queryOptions({
  queryKey: ["activity"],
  queryFn: () => activityApi.getActivity(),
});

export function useActivity() {
  return useQuery(activityQuery);
}

export function useActivityItem(id: string | null) {
  return useQuery({
    queryKey: ["activity", "item", id],
    queryFn: () => activityApi.getActivityItem(id ?? ""),
    enabled: id !== null,
  });
}
