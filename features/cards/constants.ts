import type { CardKind } from "./api/schema";

const DOLLAR = 1_000_000n;

export const ISSUE_FEE: Record<CardKind, bigint> = { virtual: 0n, physical: 5n * DOLLAR };

export const DEFAULT_LIMIT = 1_000n * DOLLAR;

export const LIMIT_PRESETS = [250n, 500n, 1_000n, 2_500n, 5_000n].map(
  (dollars) => dollars * DOLLAR
);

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
