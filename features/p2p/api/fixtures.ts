import type { Merchant, Offer } from "./schema";

const KASH = 1_000_000n;

export const merchants: Merchant[] = [
  {
    id: "m-1",
    name: "Mercy Okoro",
    username: "mercyxchange",
    isVerified: true,
    completionRate: 99.4,
    trades: 4_812,
    releaseMinutes: 3,
    payMinutes: 4,
    positiveRate: 99.8,
    isOnline: true,
    lastSeen: null,
    since: "2022",
    reviews: [
      {
        author: "Tobi A.",
        text: "Released in under 2 minutes. Smooth.",
        isPositive: true,
        when: "2 days ago",
      },
      { author: "Halima S.", text: "Polite and fast.", isPositive: true, when: "Last week" },
    ],
  },
  {
    id: "m-2",
    name: "Femi Ajayi",
    username: "femi.fx",
    isVerified: true,
    completionRate: 98.7,
    trades: 2_390,
    releaseMinutes: 5,
    payMinutes: 6,
    positiveRate: 98.9,
    isOnline: true,
    lastSeen: null,
    since: "2023",
    reviews: [
      {
        author: "Uche K.",
        text: "Paid quickly from a business account.",
        isPositive: true,
        when: "Yesterday",
      },
      {
        author: "Ade O.",
        text: "Took a while to reply at night.",
        isPositive: false,
        when: "3 weeks ago",
      },
    ],
  },
  {
    id: "m-3",
    name: "Bayo Traders",
    username: "bayotraders",
    isVerified: true,
    completionRate: 97.9,
    trades: 9_120,
    releaseMinutes: 2,
    payMinutes: 3,
    positiveRate: 99.5,
    isOnline: true,
    lastSeen: null,
    since: "2021",
    reviews: [
      {
        author: "Grace N.",
        text: "Always my first choice for big orders.",
        isPositive: true,
        when: "Today",
      },
      {
        author: "Musa B.",
        text: "Fast release, clear instructions.",
        isPositive: true,
        when: "4 days ago",
      },
    ],
  },
  {
    id: "m-4",
    name: "Ngozi Eze",
    username: "ngozi.e",
    isVerified: false,
    completionRate: 95.1,
    trades: 312,
    releaseMinutes: 8,
    payMinutes: 12,
    positiveRate: 94.2,
    isOnline: false,
    lastSeen: "2 h ago",
    since: "2026",
    reviews: [
      {
        author: "Kemi T.",
        text: "Released, but only after I sent a message.",
        isPositive: false,
        when: "Last week",
      },
      { author: "Dayo F.", text: "Good rate.", isPositive: true, when: "2 weeks ago" },
    ],
  },
  {
    id: "m-5",
    name: "Kano Swift",
    username: "kanoswift",
    isVerified: true,
    completionRate: 99.1,
    trades: 1_604,
    releaseMinutes: 4,
    payMinutes: 5,
    positiveRate: 99.2,
    isOnline: true,
    lastSeen: null,
    since: "2022",
    reviews: [
      { author: "Ifeoma C.", text: "Quick and friendly.", isPositive: true, when: "3 days ago" },
      { author: "Sani Y.", text: "Clear terms, no stress.", isPositive: true, when: "Last month" },
    ],
  },
];

const by = (id: string) => merchants.find((merchant) => merchant.id === id) ?? merchants[0]!;

const offer = (
  id: string,
  side: Offer["side"],
  merchantId: string,
  naira: number,
  min: bigint,
  max: bigint,
  methods: Offer["methods"],
  terms: string,
  available = max * 3n
): Offer => ({
  id,
  side,
  merchant: by(merchantId),
  rate: BigInt(Math.round(naira * 100)),
  minKash: min * KASH,
  maxKash: max * KASH,
  availableKash: available * KASH,
  methods,
  terms,
});

export const offers: Offer[] = [
  offer(
    "o-b1",
    "buy",
    "m-3",
    1_551,
    10n,
    2_000n,
    ["bank", "opay"],
    "Pay from an account in your own name. No third-party payments."
  ),
  offer(
    "o-b2",
    "buy",
    "m-1",
    1_553,
    5n,
    500n,
    ["bank", "palmpay", "kuda"],
    "Add the order reference as your narration."
  ),
  offer(
    "o-b3",
    "buy",
    "m-5",
    1_556,
    20n,
    5_000n,
    ["bank", "moniepoint"],
    "Fast release during business hours."
  ),
  offer("o-b4", "buy", "m-2", 1_560, 5n, 300n, ["opay", "palmpay"], "Mobile money only."),
  offer(
    "o-b5",
    "buy",
    "m-4",
    1_549,
    50n,
    1_000n,
    ["bank"],
    "New trader. Slower replies at night.",
    640n
  ),
  offer(
    "o-s1",
    "sell",
    "m-1",
    1_540,
    5n,
    800n,
    ["bank", "opay", "kuda"],
    "I pay within 5 minutes of the order."
  ),
  offer(
    "o-s2",
    "sell",
    "m-3",
    1_538,
    10n,
    3_000n,
    ["bank", "moniepoint"],
    "Paying from a business account."
  ),
  offer("o-s3", "sell", "m-2", 1_535, 5n, 400n, ["opay", "palmpay"], "Mobile money only."),
  offer("o-s4", "sell", "m-5", 1_542, 20n, 2_000n, ["bank"], "Large orders welcome."),
];

// where naira lands when the person sells
export const payoutAccount = { bank: "Kuda Bank", accountNumber: "2041887760" };

export const merchantBanks: Record<string, { bank: string; accountNumber: string }> = {
  "m-1": { bank: "Kuda Bank", accountNumber: "2049917334" },
  "m-2": { bank: "OPay", accountNumber: "8061234470" },
  "m-3": { bank: "GTBank", accountNumber: "0123998812" },
  "m-4": { bank: "Access Bank", accountNumber: "1449002771" },
  "m-5": { bank: "Moniepoint", accountNumber: "5513307729" },
};
