import type { AbroadRecipient, Corridor, CorridorId } from "./schema";

export const corridors: Corridor[] = [
  {
    id: "GH",
    country: "Ghana",
    flag: "🇬🇭",
    currency: "GHS",
    currencyName: "Ghanaian cedi",
    methods: ["mobile_money", "bank"],
    providers: {
      mobile_money: ["MTN MoMo", "Telecel Cash", "AT Money"],
      bank: ["GCB Bank", "Ecobank Ghana", "Stanbic Ghana", "Fidelity Ghana"],
    },
    arrives: "In about 10 minutes",
  },
  {
    id: "KE",
    country: "Kenya",
    flag: "🇰🇪",
    currency: "KES",
    currencyName: "Kenyan shilling",
    methods: ["mobile_money", "bank"],
    providers: { bank: ["Equity Bank", "KCB Bank", "Co-op Bank", "NCBA"] },
    arrives: "In about 10 minutes",
  },
  {
    id: "ZA",
    country: "South Africa",
    flag: "🇿🇦",
    currency: "ZAR",
    currencyName: "South African rand",
    methods: ["bank"],
    providers: { bank: ["FNB", "Standard Bank", "Capitec", "Absa", "Nedbank"] },
    arrives: "Same day",
  },
  {
    id: "GB",
    country: "United Kingdom",
    flag: "🇬🇧",
    currency: "GBP",
    currencyName: "British pound",
    methods: ["bank"],
    providers: {},
    arrives: "In about an hour",
  },
];

// kobo per 1 unit of each currency
export const rates: Record<CorridorId, bigint> = {
  GH: 10_500n,
  KE: 1_190n,
  ZA: 8_640n,
  GB: 2_085_000n,
};

export const savedAbroadRecipients: AbroadRecipient[] = [
  {
    id: "ar-1",
    name: "Kofi Mensah",
    corridor: "GH",
    method: "mobile_money",
    provider: "MTN MoMo",
    account: "0241234567",
  },
  {
    id: "ar-2",
    name: "Amina Wanjiru",
    corridor: "KE",
    method: "mobile_money",
    provider: null,
    account: "0712345678",
  },
];
