import { describe, expect, it } from "vitest";
import { greetingFor, replyFor } from "./replies";

describe("support replies", () => {
  it("greets by name in the chosen language", () => {
    expect(greetingFor("en", "Adaeze")).toBe(
      "Hi Adaeze, I'm Tomi from Kash support. How can I help today?"
    );
    expect(greetingFor("pcm", "Adaeze")).toContain("How far Adaeze");
    expect(greetingFor("fr", "Adaeze")).toContain("Bonjour Adaeze");
    expect(greetingFor("en", " ")).toContain("Hi there");
  });

  it("answers the topic the person raised", () => {
    expect(replyFor("My transfer is pending")).toContain("Phoenix MFB");
    expect(replyFor("I can't top up")).toContain("Espees top-up");
    expect(replyFor("Card question")).toContain("Kash Card");
    expect(replyFor("my airtime didn't come")).toContain("resend");
  });

  it("puts PIN safety first, even when other topics are mentioned", () => {
    expect(replyFor("I forgot my PIN for a transfer")).toContain("never share");
  });

  it("acknowledges an attached transaction by its reference", () => {
    expect(replyFor("check this", "ksh6493312726")).toContain("KSH6493312726");
  });

  it("has a calm fallback", () => {
    expect(replyFor("hello")).toContain("You'll get a notification");
  });
});
