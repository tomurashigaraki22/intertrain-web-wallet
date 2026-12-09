const SCENARIOS = ["ok", "empty", "error", "slow"] as const;

export type MockScenario = (typeof SCENARIOS)[number];

function isScenario(value: string | undefined): value is MockScenario {
  return SCENARIOS.some((scenario) => scenario === value);
}

const requestedScenario = process.env.NEXT_PUBLIC_MOCK_SCENARIO;

export const DATA_SOURCE: "mock" | "live" =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "live" ? "live" : "mock";

export const MOCK_SCENARIO: MockScenario = isScenario(requestedScenario) ? requestedScenario : "ok";

// the Kash backend, e.g. https://crypto-backend.worldstreetgold.com/v1
export const KASH_API = process.env.NEXT_PUBLIC_KASH_API ?? "";

// usernames now live in the Kash backend; the old same-site registry is the fallback
export const NAMES_API =
  process.env.NEXT_PUBLIC_NAMES_API ?? (KASH_API ? `${KASH_API}/kash/names` : "/api/names");
