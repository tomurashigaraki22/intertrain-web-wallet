import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice } from "@/api/mock-device";
import { notificationSchema } from "./schema";
import { getNotifications, markAllRead, markRead } from "./mock";

const unread = async () => (await getNotifications()).filter((item) => !item.isRead).length;

describe("notifications", () => {
  beforeEach(() => clearDevice("kash.mock.notifications.read.v1"));

  it("matches the contract", async () => {
    for (const item of await getNotifications()) {
      expect(notificationSchema.safeParse(item).success).toBe(true);
    }
  });

  it("starts with the newest ones unread", async () => {
    expect(await unread()).toBe(3);
  });

  it("remembers what was read", async () => {
    await markRead("n-6");
    expect(await unread()).toBe(2);
    await markAllRead();
    expect(await unread()).toBe(0);
  });
});
