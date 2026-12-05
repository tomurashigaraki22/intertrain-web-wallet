import { notConnected } from "@/api/not-connected";
import type { Notification } from "./schema";

export const getNotifications = (): Promise<Notification[]> => notConnected("Notifications");
export const markRead = (_id: string): Promise<Notification[]> => notConnected("Notifications");
export const markAllRead = (): Promise<Notification[]> => notConnected("Notifications");
