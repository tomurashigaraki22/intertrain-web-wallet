"use client";

import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "../api";

const notificationsQuery = queryOptions({
  queryKey: ["notifications"],
  queryFn: () => notificationsApi.getNotifications(),
});

export function useNotifications() {
  return useQuery(notificationsQuery);
}

// for the dot on the bell
export function useUnreadCount() {
  const { data } = useNotifications();
  return data?.filter((item) => !item.isRead).length ?? 0;
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: (list) => queryClient.setQueryData(notificationsQuery.queryKey, list),
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: (list) => queryClient.setQueryData(notificationsQuery.queryKey, list),
  });
}
