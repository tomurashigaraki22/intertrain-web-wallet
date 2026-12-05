import { queryOptions, useQuery } from "@tanstack/react-query";
import { sendApi } from "../api";

const recentsQuery = queryOptions({
  queryKey: ["send", "recents"],
  queryFn: () => sendApi.getRecents(),
});

export function useRecents() {
  return useQuery(recentsQuery);
}
