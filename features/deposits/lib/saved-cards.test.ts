import { beforeEach, describe, expect, it } from "vitest";
import { SAVED_CARDS_KEY } from "@/lib/device-data";
import {
  listSavedCards,
  openSavedCard,
  removeSavedCard,
  saveCard,
  wipeSavedCards,
} from "./saved-cards";

const key = crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
  "encrypt",
  "decrypt",
]);
const keyFor = () => key;
const NOW = new Date("2026-12-06T12:00:00Z");
const verve = { number: "5061460410120223210", expiryMonth: "09", expiryYear: "28" };

describe("cards saved on this phone", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the number encrypted and never the CVV", async () => {
    await saveCard({ ...verve, cvv: "123" } as typeof verve, keyFor, NOW);
    const raw = localStorage.getItem(SAVED_CARDS_KEY) ?? "";
    expect(raw).not.toContain(verve.number);
    expect(raw).not.toContain('123"');
    expect(listSavedCards(NOW)).toEqual([
      expect.objectContaining({
        brand: "Verve",
        last4: "3210",
        expiryMonth: "09",
        expiryYear: "28",
      }),
    ]);
    const [card] = listSavedCards(NOW);
    await expect(openSavedCard(card!.id, keyFor)).resolves.toEqual(verve);
  });

  it("replaces the same card, keeps five at most and drops expired ones", async () => {
    await saveCard(verve, keyFor, NOW);
    await saveCard(verve, keyFor, NOW);
    expect(listSavedCards(NOW)).toHaveLength(1);
    for (const n of ["1111", "2222", "3333", "4444", "5555"])
      await saveCard({ ...verve, number: `412345678901${n}` }, keyFor, NOW);
    expect(listSavedCards(NOW)).toHaveLength(5);
    expect(listSavedCards(NOW).some((c) => c.last4 === "3210")).toBe(false);
    await saveCard(
      { ...verve, number: "4000000000000002", expiryYear: "26", expiryMonth: "12" },
      keyFor,
      NOW
    );
    expect(listSavedCards(new Date("2027-01-02T00:00:00Z")).some((c) => c.last4 === "0002")).toBe(
      false
    );
  });

  it("removes one card, and wipes them all with the wallet", async () => {
    await saveCard(verve, keyFor, NOW);
    await saveCard({ ...verve, number: "4123456789011111" }, keyFor, NOW);
    removeSavedCard(listSavedCards(NOW)[0]!.id);
    expect(listSavedCards(NOW)).toHaveLength(1);
    wipeSavedCards();
    expect(listSavedCards(NOW)).toEqual([]);
  });
});
