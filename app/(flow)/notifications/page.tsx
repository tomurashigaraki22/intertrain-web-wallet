"use client";

import { useGoBack } from "@/hooks/use-go-back";
import { NotificationsScreen } from "@/features/notifications";

export default function NotificationsPage() {
  const goBack = useGoBack();
  return <NotificationsScreen onBack={() => goBack()} />;
}
