import { describe, expect, it } from "vitest";
import { baseUnits, sealPin } from "./card-pin";

const hex = (s: string) => Uint8Array.from(s.match(/../g)!.map((b) => parseInt(b, 16)));

describe("sealPin", () => {
  it("matches the test vector in Freedom's guide", () => {
    const sealed = sealPin(
      "4821",
      "pay|3f2c8e1a-6b7d-4c9e-8f10-2a3b4c5d6e7f|25000000|offering|EF963FF7828658A599F3041510671E88",
      "HPV5q6RaELodHvBtkfyiqp7QoRUFFWUxVUBdCxjLmmc",
      { ephemeral: hex("a8".repeat(32)), nonce: hex("0102030405060708090a0b0c") }
    );
    expect(sealed).toBe(
      "9MRwbGGJod1aX4P_tNPNT-z_114HLH2rnjx76hw44XMBAgMEBQYHCAkKCwy3wwmJfDkbnXnCuDazs0gXj_A9hw"
    );
  });

  it("converts amounts to base units", () => {
    expect(baseUnits("25.50")).toBe("25500000");
    expect(baseUnits("0.000001")).toBe("1");
    expect(baseUnits("10")).toBe("10000000");
  });
});
