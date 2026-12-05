import type { CardKind } from "./api/schema";

const ONE_KASH = 1_000_000n;

export const ISSUE_FEE: Record<CardKind, bigint> = { virtual: 0n, physical: 5n * ONE_KASH };

export const DEFAULT_LIMIT = 1_000n * ONE_KASH;

export const LIMIT_PRESETS = [250n, 500n, 1_000n, 2_500n, 5_000n].map((kash) => kash * ONE_KASH);

export const STATES = [
  "Abuja (FCT)",
  "Lagos",
  "Rivers",
  "Oyo",
  "Kano",
  "Enugu",
  "Anambra",
  "Delta",
  "Edo",
  "Ogun",
  "Kaduna",
  "Kwara",
];
