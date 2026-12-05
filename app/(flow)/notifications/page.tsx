"use client";

import { useRouter } from "next/navigation";
import { NotificationsScreen } from "@/features/notifications";

export default function NotificationsPage() {
  const router = useRouter();
  return <NotificationsScreen onBack={() => router.back()} />;
}
