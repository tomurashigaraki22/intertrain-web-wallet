import { ZodError } from "zod";

export const CONTRACT_MESSAGE =
  "Something came back in a shape we didn't expect. Try again, and contact support if it keeps happening.";

// zod's own wording ("Invalid option: expected one of…") is for developers; a schema's custom
// message ("Enter the city.") is already written for people, so that one is kept
const TECHNICAL = /^(invalid|too (small|big)|expected|unrecognized|required)/i;

function readableError(error: unknown) {
  if (!(error instanceof ZodError)) return error;
  console.error(error);
  const first = error.issues[0]?.message ?? "";
  return new Error(first && !TECHNICAL.test(first) ? first : CONTRACT_MESSAGE, { cause: error });
}

// wraps a feature's api so a broken contract reaches the screen as a sentence, not a JSON dump
export function readable<T extends object>(api: T): T {
  const wrapped: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(api)) {
    wrapped[name] =
      typeof value === "function"
        ? (...args: unknown[]) => {
            try {
              const result: unknown = value(...args);
              return result instanceof Promise
                ? result.catch((error: unknown) => Promise.reject(readableError(error)))
                : result;
            } catch (error) {
              throw readableError(error);
            }
          }
        : value;
  }
  return wrapped as T;
}
