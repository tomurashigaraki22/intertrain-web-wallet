import { mockCall } from "@/api/mock-call";
import { readDevice, writeDevice } from "@/api/mock-device";
import { notifications } from "./fixtures";
import type { Notification } from "./schema";

const READ_KEY = "kash.mock.notifications.read.v1";
// a fresh phone has read the older ones
const READ_BY_DEFAULT = ["n-1", "n-2", "n-3"];

function readIds() {
  return new Set(readDevice<string[]>(READ_KEY) ?? READ_BY_DEFAULT);
}

function list(): Notification[] {
  const read = readIds();
  return notifications().map((item) => ({ ...item, isRead: read.has(item.id) }));
}

export function getNotifications(): Promise<Notification[]> {
  return mockCall(list(), []);
}

export function markRead(id: string): Promise<Notification[]> {
  writeDevice(READ_KEY, [...readIds(), id]);
  return Promise.resolve(list());
}

export function markAllRead(): Promise<Notification[]> {
  writeDevice(
    READ_KEY,
    notifications().map((item) => item.id)
  );
  return Promise.resolve(list());
}
