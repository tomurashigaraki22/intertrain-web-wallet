export const CURRENCIES = [
  { code: "USD", name: "US dollar", symbol: "$", flag: "🇺🇸" },
  { code: "NGN", name: "Nigerian naira", symbol: "₦", flag: "🇳🇬" },
  { code: "KES", name: "Kenyan shilling", symbol: "KSh ", flag: "🇰🇪" },
  { code: "GHS", name: "Ghanaian cedi", symbol: "GH₵", flag: "🇬🇭" },
  { code: "ZAR", name: "South African rand", symbol: "R ", flag: "🇿🇦" },
  { code: "GBP", name: "British pound", symbol: "£", flag: "🇬🇧" },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺" },
  { code: "CAD", name: "Canadian dollar", symbol: "CA$", flag: "🇨🇦" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const DEFAULT_CURRENCY: CurrencyCode = "USD";

// what Kash's value can be shown in; dollars first, naira priced at the OnSwitch rate
export const KASH_VALUE_CURRENCIES: CurrencyCode[] = [
  "USD",
  "NGN",
  "KES",
  "GHS",
  "ZAR",
  "GBP",
  "EUR",
];

export function isCurrencyCode(value: string | null | undefined): value is CurrencyCode {
  return CURRENCIES.some((currency) => currency.code === value);
}

export function currencyOf(code: CurrencyCode) {
  return CURRENCIES.find((currency) => currency.code === code) ?? CURRENCIES[0];
}
