import { MOCK_SCENARIO, type MockScenario } from "@/config/env";

const DELAY_MS: Record<MockScenario, number> = { ok: 500, empty: 500, error: 700, slow: 3000 };

export function mockCall<T>(result: T, empty?: T): Promise<T> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (MOCK_SCENARIO === "error") {
        reject(new Error("We couldn't load this. Check your connection and try again."));
      } else {
        resolve(MOCK_SCENARIO === "empty" && empty !== undefined ? empty : result);
      }
    }, DELAY_MS[MOCK_SCENARIO]);
  });
}
