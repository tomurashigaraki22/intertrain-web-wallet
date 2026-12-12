import { currencyOf, type CurrencyCode } from "./currency";

const KASH_DECIMALS = 6;
const KASH_UNIT = 10n ** BigInt(KASH_DECIMALS);

// rates are minor units (kobo, cents) per 1 Kash, and 1 Kash is 1 US dollar
export function kashToMinor(kashBase: bigint, minorPerKash: bigint): bigint {
  return (kashBase * minorPerKash) / KASH_UNIT;
}

// rounds up so kashToMinor gives back exactly the same minor units at any rate under one unit per base unit
export function minorToKash(minor: bigint, minorPerKash: bigint): bigint {
  return (minor * KASH_UNIT + minorPerKash - 1n) / minorPerKash;
}

// card top ups are chosen in dollars and charged in whole naira, rounded up so the dollars are covered
export function nairaForDollars(dollars: bigint, koboPerDollar: bigint): bigint {
  return ((dollars * koboPerDollar + 99n) / 100n) * 100n;
}

function group(whole: bigint): string {
  return whole.toLocaleString("en-NG");
}

export type MoneyParts = { symbol: string; sign: "" | "-"; whole: string; fraction: string };

export function moneyParts(code: CurrencyCode, minor: bigint): MoneyParts {
  const { symbol } = currencyOf(code);
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  return {
    symbol,
    sign: negative ? "-" : "",
    whole: `${symbol}${group(abs / 100n)}`,
    fraction: `.${String(abs % 100n).padStart(2, "0")}`,
  };
}

export function formatMoney(code: CurrencyCode, minor: bigint): string {
  const { sign, whole, fraction } = moneyParts(code, minor);
  return `${sign}${whole}${fraction}`;
}

export function formatMoneyWhole(code: CurrencyCode, minor: bigint): string {
  return `${currencyOf(code).symbol}${group(minor / 100n)}`;
}

// a typed Kash amount has up to two decimals; Kash itself keeps six
export function amountToKash(dollars: number): bigint {
  return BigInt(Math.round(dollars * 100)) * 10n ** BigInt(KASH_DECIMALS - 2);
}

export function formatKash(kashBase: bigint): string {
  const cents = kashBase / 10n ** BigInt(KASH_DECIMALS - 2);
  return `${group(cents / 100n)}.${String(cents % 100n).padStart(2, "0")} Kash`;
}

// rounds down, so a limit never shows more room than there is
export function formatKashWhole(kashBase: bigint): string {
  return `${group(kashBase / 10n ** BigInt(KASH_DECIMALS))} Kash`;
}

// Kash is a quantity, not a currency sign: the big balance shows "821.24", split for styling
export function kashParts(kashBase: bigint): MoneyParts {
  const negative = kashBase < 0n;
  const cents = (negative ? -kashBase : kashBase) / 10n ** BigInt(KASH_DECIMALS - 2);
  return {
    symbol: "",
    sign: negative ? "-" : "",
    whole: group(cents / 100n),
    fraction: `.${String(cents % 100n).padStart(2, "0")}`,
  };
}

// Espees trade in hundredths; P2P rates are kobo per 1 Espee
export function nairaForEspees(cents: bigint, koboPerEspee: bigint): bigint {
  return (cents * koboPerEspee + 99n) / 100n;
}

export function espeesForNaira(kobo: bigint, koboPerEspee: bigint): bigint {
  return (kobo * 100n) / koboPerEspee;
}

export function amountToEspees(espees: number): bigint {
  return BigInt(Math.round(espees * 100));
}

export function formatEspees(cents: bigint): string {
  const text = `${group(cents / 100n)}.${String(cents % 100n).padStart(2, "0")}`;
  return `${text} ${cents === 100n ? "Espee" : "Espees"}`;
}
