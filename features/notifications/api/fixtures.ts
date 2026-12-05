import type { Notification } from "./schema";

const MINUTE = 60_000;

// times are relative to now, so Today and Earlier always have something in them
export function notifications(now = Date.now()): Omit<Notification, "isRead">[] {
  const ago = (minutes: number) => new Date(now - minutes * MINUTE).toISOString();
  return [
    {
      id: "n-6",
      kind: "money_in",
      title: "You received ₦25,000",
      body: "Tunde Bakare sent you money. It's in your Spendable balance.",
      at: ago(12),
      href: "/activity/detail/?id=tx-1006",
      party: { type: "person", username: "tundeb" },
    },
    {
      id: "n-5",
      kind: "payment",
      title: "MTN airtime sent",
      body: "₦2,000 to 0803 *** 4521 went through.",
      at: ago(95),
      href: "/activity/detail/?id=tx-1007",
      party: { type: "brand", id: "mtn" },
    },
    {
      id: "n-4",
      kind: "security",
      title: "New sign-in on this phone",
      body: "Kash was unlocked with your PIN. Not you? Change your PIN now.",
      at: ago(60 * 5),
      href: "/security/",
    },
    {
      id: "n-3",
      kind: "payment",
      title: "Ikeja Electric is processing",
      body: "Your ₦15,000 token is on its way. We'll tell you when it lands.",
      at: ago(60 * 26),
      href: "/activity/detail/?id=tx-1005",
      party: { type: "brand", id: "ikeja-electric" },
    },
    {
      id: "n-2",
      kind: "promo",
      title: "Your Kash Card is one tap away",
      body: "Get a free virtual card and spend your dollars anywhere online.",
      at: ago(60 * 50),
      href: "/cards/",
    },
    {
      id: "n-1",
      kind: "payment",
      title: "Airtel data didn't go through",
      body: "Airtel didn't confirm. You weren't charged.",
      at: ago(60 * 75),
      href: "/activity/detail/?id=tx-1002",
      party: { type: "brand", id: "airtel" },
    },
  ];
}
