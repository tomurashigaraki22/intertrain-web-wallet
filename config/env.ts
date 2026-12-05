const SCENARIOS = ["ok", "empty", "error", "slow"] as const;

export type MockScenario = (typeof SCENARIOS)[number];

function isScenario(value: string | undefined): value is MockScenario {
  return SCENARIOS.some((scenario) => scenario === value);
}

const requestedScenario = process.env.NEXT_PUBLIC_MOCK_SCENARIO;

export const DATA_SOURCE: "mock" | "live" =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "live" ? "live" : "mock";

export const MOCK_SCENARIO: MockScenario = isScenario(requestedScenario) ? requestedScenario : "ok";
