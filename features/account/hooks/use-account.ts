import { queryOptions, useQuery } from "@tanstack/react-query";
import { accountApi } from "../api";

const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: () => accountApi.getAccount(),
});

export function useAccount() {
  return useQuery(accountQuery);
}
