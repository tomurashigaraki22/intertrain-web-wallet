import { describe, expect, it } from "vitest";
import { isRecoveryPhrase, newRecoveryPhrase, normalisePhrase, pocketKeys } from "./chain";

const TWELVE =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const TWENTY_FOUR = `${"abandon ".repeat(23)}art`;
// what the Intertrain wallet (vendor/wallet-core) derives for TWELVE
const INTERTRAIN_ADDRESS = "wsk1q9z39gvyylmsn2jq373qxr534rw6jwd7yylw4096";

describe("the wallet's keys", () => {
  it("opens the same Kash address the Intertrain wallet does", () => {
    expect(pocketKeys(TWELVE).kash.address).toBe(INTERTRAIN_ADDRESS);
  });

  it("gives Spend its own address, the same every time", () => {
    const first = pocketKeys(TWELVE);
    const second = pocketKeys(`  ${TWELVE.toUpperCase()} `);
    expect(first.spend.address).not.toBe(first.kash.address);
    expect(second.spend.address).toBe(first.spend.address);
    expect(first.spend.address).toMatch(/^wsk1/);
  });

  it("accepts 12 and 24 words and refuses anything else", () => {
    expect(isRecoveryPhrase(TWELVE)).toBe(true);
    expect(isRecoveryPhrase(TWENTY_FOUR)).toBe(true);
    expect(isRecoveryPhrase(TWELVE.replace(/about$/, "abandon"))).toBe(false);
    expect(isRecoveryPhrase("one two three")).toBe(false);
  });

  it("makes new 12-word phrases", () => {
    const phrase = newRecoveryPhrase();
    expect(phrase.split(" ")).toHaveLength(12);
    expect(isRecoveryPhrase(phrase)).toBe(true);
  });

  it("tidies spacing and case", () => {
    expect(normalisePhrase("  Abandon   ABOUT ")).toBe("abandon about");
  });
});
