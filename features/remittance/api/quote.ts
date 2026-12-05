import type { AbroadQuote, Corridor } from "./schema";

// matches the payments fee for sending abroad, so the review screen shows the same total
export function quoteFor(corridor: Corridor, kobo: bigint, rate: bigint): AbroadQuote {
  const feeKobo = kobo / 200n;
  return {
    sendKobo: kobo,
    feeKobo,
    totalKobo: kobo + feeKobo,
    receiveMinor: (kobo * 100n) / rate,
    rate,
    arrives: corridor.arrives,
  };
}
