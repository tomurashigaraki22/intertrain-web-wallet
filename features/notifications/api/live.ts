import { z } from "zod";
import { apiCall } from "@/api/http";
import { notificationSchema, type Notification } from "./schema";

const listSchema = z.object({ notifications: z.array(notificationSchema) });

export async function getNotifications(): Promise<Notification[]> {
  return listSchema.parse(await apiCall("/kash/notifications")).notifications;
}

export async function markRead(id: string): Promise<Notification[]> {
  const path = `/kash/notifications/${encodeURIComponent(id)}/read`;
  return listSchema.parse(await apiCall(path, { method: "POST" })).notifications;
}

export async function markAllRead(): Promise<Notification[]> {
  const body = await apiCall("/kash/notifications/read-all", { method: "POST" });
  return listSchema.parse(body).notifications;
}
