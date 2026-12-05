import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { accountApi } from "../api";
import type { ProfileUpdate } from "../api/schema";

const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: () => accountApi.getAccount(),
});

export function useAccount() {
  return useQuery(accountQuery);
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfileUpdate) => accountApi.updateProfile(input),
    onSuccess: (account) => {
      queryClient.setQueryData(accountQuery.queryKey, account);
      // the lock screen shows the same name and face
      void queryClient.invalidateQueries({ queryKey: ["vault"], exact: true });
    },
  });
}
