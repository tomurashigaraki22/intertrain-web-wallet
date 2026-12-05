import { queryOptions, useQuery } from "@tanstack/react-query";
import { activityApi } from "../api";

const activityQuery = queryOptions({
  queryKey: ["activity"],
  queryFn: () => activityApi.getActivity(),
});

export function useActivity() {
  return useQuery(activityQuery);
}
