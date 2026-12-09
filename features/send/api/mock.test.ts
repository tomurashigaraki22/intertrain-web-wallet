import { describe, expect, it } from "vitest";
import { findPeople } from "./mock";
import { personSchema } from "./schema";

describe("finding people to pay", () => {
  it("matches the start of a username or a name, with or without @", async () => {
    expect((await findPeople("@tun")).map((person) => person.username)).toEqual(["tundeb"]);
    expect((await findPeople("okafor")).map((person) => person.username)).toEqual(["emeka"]);
  });

  it("returns nobody for an unknown name and for an empty search", async () => {
    expect(await findPeople("zzzz")).toEqual([]);
    expect(await findPeople("  ")).toEqual([]);
  });

  it("returns people in the shape the live directory must use", async () => {
    for (const person of await findPeople("a"))
      expect(personSchema.safeParse(person).success).toBe(true);
  });
});
