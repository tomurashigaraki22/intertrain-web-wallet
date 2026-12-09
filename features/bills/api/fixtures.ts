import type { DataPlan, Network, RecentNumber } from "./schema";

export const recentNumbers: RecentNumber[] = [
  { phone: "08031234521", name: "My number", network: "mtn" },
  { phone: "09021187744", name: "Mum", network: "airtel" },
  { phone: "08057730012", name: "Chidi", network: "glo" },
];

const plan = (
  network: Network,
  id: string,
  size: string,
  validity: DataPlan["validity"],
  days: number,
  naira: number,
  isPopular = false
): DataPlan => ({
  id: `${network}-${id}`,
  network,
  size,
  validity,
  days,
  kobo: BigInt(naira * 100),
  isPopular,
  bill: { billerCode: `BIL-${network}-data`, itemCode: `${network}-${id}` },
});

const shapes: [string, string, DataPlan["validity"], number, number, boolean?][] = [
  ["1d-500", "500 MB", "Daily", 1, 350],
  ["1d-1500", "1.5 GB", "Daily", 1, 600, true],
  ["2d-3", "3 GB", "Daily", 2, 1_000],
  ["7d-2", "2 GB", "Weekly", 7, 1_500],
  ["7d-6", "6 GB", "Weekly", 7, 2_500, true],
  ["30d-10", "10 GB", "Monthly", 30, 4_500, true],
  ["30d-20", "20 GB", "Monthly", 30, 7_500],
  ["30d-40", "40 GB", "Monthly", 30, 11_000],
  ["30d-75", "75 GB", "Monthly", 30, 18_000],
];

export const dataPlans: DataPlan[] = (["mtn", "airtel", "glo", "9mobile"] as const).flatMap(
  (network) =>
    shapes.map(([id, size, validity, days, naira, isPopular]) =>
      plan(network, id, size, validity, days, naira, isPopular ?? false)
    )
);
