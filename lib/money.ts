import { currencyOf, type CurrencyCode } from "./currency";

const KASH_DECIMALS = 6;
const KASH_UNIT = 10n ** BigInt(KASH_DECIMALS);

// rates are minor units (kobo, cents) per 1 Kash, and 1 Kash is 1 US dollar
export function kashToMinor(kashBase: bigint, minorPerKash: bigint): bigint {
  return (kashBase * minorPerKash) / KASH_UNIT;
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

export function nairaParts(kobo: bigint): MoneyParts {
  return moneyParts("NGN", kobo);
}

// typed amounts are dollars with up to two decimals; Kash keeps six
export function dollarsToKash(dollars: number): bigint {
  return BigInt(Math.round(dollars * 100)) * 10n ** BigInt(KASH_DECIMALS - 2);
}

export function formatKash(kashBase: bigint): string {
  const cents = kashBase / 10n ** BigInt(KASH_DECIMALS - 2);
  return `${group(cents / 100n)}.${String(cents % 100n).padStart(2, "0")} Kash`;
}

// Kash base units shown as dollars and cents
export function formatKashDollars(kashBase: bigint): string {
  return formatMoney("USD", kashBase / 10n ** BigInt(KASH_DECIMALS - 2));
}
