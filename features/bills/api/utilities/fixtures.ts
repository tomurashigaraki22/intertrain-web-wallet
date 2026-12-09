import type { CablePackage, CableProvider, Disco, InternetPlan, InternetProvider } from "./schema";

export const DISCO_NAME: Record<Disco, { name: string; area: string }> = {
  ikedc: { name: "Ikeja Electric", area: "Lagos mainland and Ikeja" },
  ekedc: { name: "Eko Electric", area: "Lagos Island and Lekki" },
  aedc: { name: "Abuja Electric", area: "FCT, Niger, Kogi, Nasarawa" },
  ibedc: { name: "Ibadan Electric", area: "Oyo, Ogun, Osun, Kwara" },
  phed: { name: "Port Harcourt Electric", area: "Rivers, Bayelsa, Cross River" },
  kedco: { name: "Kano Electric", area: "Kano, Jigawa, Katsina" },
  eedc: { name: "Enugu Electric", area: "Enugu, Abia, Anambra, Ebonyi, Imo" },
  kaedco: { name: "Kaduna Electric", area: "Kaduna, Kebbi, Sokoto, Zamfara" },
  bedc: { name: "Benin Electric", area: "Edo, Delta, Ondo, Ekiti" },
};

export const CABLE_NAME: Record<CableProvider, string> = {
  dstv: "DStv",
  gotv: "GOtv",
  startimes: "StarTimes",
};

export const INTERNET_NAME: Record<InternetProvider, string> = {
  smile: "Smile",
  spectranet: "Spectranet",
  ipnx: "ipNX",
};

export const customerNames = [
  "Adebayo Ogunleye",
  "Halima Sani",
  "Chinedu Obi",
  "Folake Adewale",
  "Musa Abdullahi",
  "Ifeoma Nnaji",
];

export const streets = [
  "14 Allen Avenue, Ikeja",
  "3 Admiralty Way, Lekki",
  "22 Aminu Kano Crescent, Wuse 2",
  "8 Ring Road, Ibadan",
  "51 Aba Road, Port Harcourt",
  "10 Zoo Road, Kano",
];

const naira = (value: number) => BigInt(value * 100);

export const cablePackages: CablePackage[] = [
  {
    id: "dstv-padi",
    provider: "dstv",
    name: "Padi",
    channels: 50,
    days: 30,
    bill: { billerCode: "BIL-dstv", itemCode: "dstv-padi" },
    kobo: naira(4_400),
    isPopular: false,
  },
  {
    id: "dstv-yanga",
    provider: "dstv",
    name: "Yanga",
    channels: 90,
    days: 30,
    bill: { billerCode: "BIL-dstv", itemCode: "dstv-yanga" },
    kobo: naira(6_000),
    isPopular: false,
  },
  {
    id: "dstv-confam",
    provider: "dstv",
    name: "Confam",
    channels: 110,
    days: 30,
    bill: { billerCode: "BIL-dstv", itemCode: "dstv-confam" },
    kobo: naira(11_000),
    isPopular: true,
  },
  {
    id: "dstv-compact",
    provider: "dstv",
    name: "Compact",
    channels: 140,
    days: 30,
    bill: { billerCode: "BIL-dstv", itemCode: "dstv-compact" },
    kobo: naira(19_000),
    isPopular: true,
  },
  {
    id: "dstv-compact-plus",
    provider: "dstv",
    name: "Compact Plus",
    channels: 160,
    days: 30,
    bill: { billerCode: "BIL-dstv", itemCode: "dstv-compact-plus" },
    kobo: naira(30_000),
    isPopular: false,
  },
  {
    id: "dstv-premium",
    provider: "dstv",
    name: "Premium",
    channels: 200,
    days: 30,
    bill: { billerCode: "BIL-dstv", itemCode: "dstv-premium" },
    kobo: naira(44_500),
    isPopular: false,
  },
  {
    id: "gotv-smallie",
    provider: "gotv",
    name: "Smallie",
    channels: 35,
    days: 30,
    bill: { billerCode: "BIL-gotv", itemCode: "gotv-smallie" },
    kobo: naira(1_900),
    isPopular: false,
  },
  {
    id: "gotv-jinja",
    provider: "gotv",
    name: "Jinja",
    channels: 50,
    days: 30,
    bill: { billerCode: "BIL-gotv", itemCode: "gotv-jinja" },
    kobo: naira(3_900),
    isPopular: true,
  },
  {
    id: "gotv-jolli",
    provider: "gotv",
    name: "Jolli",
    channels: 70,
    days: 30,
    bill: { billerCode: "BIL-gotv", itemCode: "gotv-jolli" },
    kobo: naira(5_800),
    isPopular: false,
  },
  {
    id: "gotv-max",
    provider: "gotv",
    name: "Max",
    channels: 85,
    days: 30,
    bill: { billerCode: "BIL-gotv", itemCode: "gotv-max" },
    kobo: naira(8_500),
    isPopular: true,
  },
  {
    id: "gotv-supa",
    provider: "gotv",
    name: "Supa",
    channels: 100,
    days: 30,
    bill: { billerCode: "BIL-gotv", itemCode: "gotv-supa" },
    kobo: naira(11_400),
    isPopular: false,
  },
  {
    id: "st-nova",
    provider: "startimes",
    name: "Nova",
    channels: 40,
    days: 30,
    bill: { billerCode: "BIL-startimes", itemCode: "st-nova" },
    kobo: naira(1_900),
    isPopular: false,
  },
  {
    id: "st-basic",
    provider: "startimes",
    name: "Basic",
    channels: 65,
    days: 30,
    bill: { billerCode: "BIL-startimes", itemCode: "st-basic" },
    kobo: naira(4_000),
    isPopular: true,
  },
  {
    id: "st-classic",
    provider: "startimes",
    name: "Classic",
    channels: 85,
    days: 30,
    bill: { billerCode: "BIL-startimes", itemCode: "st-classic" },
    kobo: naira(6_000),
    isPopular: false,
  },
  {
    id: "st-super",
    provider: "startimes",
    name: "Super",
    channels: 110,
    days: 30,
    bill: { billerCode: "BIL-startimes", itemCode: "st-super" },
    kobo: naira(9_800),
    isPopular: true,
  },
];

export const internetPlans: InternetPlan[] = (["smile", "spectranet", "ipnx"] as const).flatMap(
  (provider) => [
    {
      id: `${provider}-15`,
      provider,
      size: "15 GB",
      days: 30,
      kobo: naira(6_000),
      isPopular: false,
    },
    {
      id: `${provider}-40`,
      provider,
      size: "40 GB",
      days: 30,
      kobo: naira(12_000),
      isPopular: true,
    },
    {
      id: `${provider}-100`,
      provider,
      size: "100 GB",
      days: 30,
      kobo: naira(20_000),
      isPopular: true,
    },
    {
      id: `${provider}-unl`,
      provider,
      size: "Unlimited",
      days: 30,
      kobo: naira(35_000),
      isPopular: false,
    },
  ]
);

// numbers and accounts ending in 0000 are treated as not found, so the error is easy to see
export const MISSING_SUFFIX = "0000";
