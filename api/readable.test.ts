import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { CONTRACT_MESSAGE, readable } from "./readable";

const strict = z.object({ id: z.enum(["phoenix"]) });
const city = z.string().min(2, "Enter the city.");

describe("readable api errors", () => {
  it("turns zod's developer wording into a sentence for people", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const api = readable({ load: async () => strict.parse({ id: "gtbank" }) });
    await expect(api.load()).rejects.toThrow(CONTRACT_MESSAGE);
  });

  it("keeps a schema's own message, which is already written for people", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const api = readable({ save: async () => city.parse("") });
    await expect(api.save()).rejects.toThrow("Enter the city.");
  });

  it("leaves every other error as it was", async () => {
    const api = readable({
      pay: async () => {
        throw new Error("Not enough Kash.");
      },
    });
    await expect(api.pay()).rejects.toThrow("Not enough Kash.");
  });
});
