import type { Account } from "./schema";

export const account: Account = {
  firstName: "Ada",
  lastName: "Obi",
  username: "adaobi",
  avatarUrl: null,
  tier: 1,
  unreadNotifications: 2,
};

export const newAccount: Account = { ...account, tier: 0, unreadNotifications: 0 };
