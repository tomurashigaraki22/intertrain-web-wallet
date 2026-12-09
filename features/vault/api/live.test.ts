import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  approveWithPin,
  changePin,
  checkUsername,
  createWallet,
  findWallet,
  forgetWallet,
  getRecoveryPhrase,
  getVaultState,
  isValidPhrase,
  lock,
  restoreWallet,
  unlockWithPin,
} from "./live";

const PHRASE =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const KASH = "wsk1q9z39gvyylmsn2jq373qxr534rw6jwd7yylw4096";
const pin = "4829";

// a stand-in for the username registry and the Intertrain node
let names: Map<string, string>;
let funded: Set<string>;
let claims: { name: string; publicKey: string }[];

function json(status: number, body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

function fakeNetwork(input: RequestInfo | URL, init?: RequestInit) {
  const url = String(input);
  if (url.includes("rpc")) {
    const { params } = JSON.parse(String(init?.body)) as { params: { address: string } };
    const balance = funded.has(params.address) ? "5000000" : "0";
    return json(200, { result: { address: params.address, balance, nonce: 0, assets: {} } });
  }
  const byAddress = url.match(/by-address\/(.+)$/);
  if (byAddress) {
    const name = names.get(decodeURIComponent(byAddress[1] ?? ""));
    return name ? json(200, { name, address: byAddress[1] }) : json(404, { error: "none" });
  }
  const check = url.match(/check\/(.+)$/);
  if (check) {
    const name = decodeURIComponent(check[1] ?? "");
    return json(200, { name, available: ![...names.values()].includes(name) });
  }
  if (url.endsWith("/claim")) {
    const body = JSON.parse(String(init?.body)) as { name: string; publicKey: string };
    claims.push(body);
    return json(200, { name: body.name, address: "wsk1claimed" });
  }
  return json(404, { error: "Not found." });
}

const restore = (overrides: Partial<Parameters<typeof restoreWallet>[0]> = {}) =>
  restoreWallet({
    phrase: PHRASE,
    firstName: "Ada",
    username: "adaobi",
    pin,
    hasPasskey: false,
    ...overrides,
  });

describe("the live vault", () => {
  beforeEach(async () => {
    names = new Map();
    funded = new Set();
    claims = [];
    vi.stubGlobal("fetch", vi.fn(fakeNetwork));
    await forgetWallet();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("checks phrases for real", () => {
    expect(isValidPhrase(PHRASE)).toBe(true);
    expect(isValidPhrase("one two three")).toBe(false);
  });

  it("finds the username an old Intertrain wallet already has", async () => {
    names.set(KASH, "tolu");
    expect(await findWallet(PHRASE)).toEqual({ username: "tolu", isEmpty: false });
  });

  it("calls a wallet with no money, history or username empty", async () => {
    expect(await findWallet(PHRASE)).toEqual({ username: null, isEmpty: true });
    funded.add(KASH);
    expect(await findWallet(PHRASE)).toEqual({ username: null, isEmpty: false });
  });

  it("refuses an invalid phrase before looking anything up", async () => {
    await expect(findWallet("one two three")).rejects.toThrow("isn't valid");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("restores with the registry's username and claims none", async () => {
    names.set(KASH, "tolu");
    const state = await restore({ username: "something_else" });
    expect(state).toMatchObject({
      status: "unlocked",
      firstName: "Ada",
      username: "tolu",
      isBackedUp: true,
    });
    expect(claims).toHaveLength(0);
  }, 20_000);

  it("claims the chosen username for a wallet that had none", async () => {
    const state = await restore();
    expect(state.username).toBe("adaobi");
    expect(claims).toEqual([expect.objectContaining({ name: "adaobi" })]);
  }, 20_000);

  it("keeps both addresses and never stores the phrase in the clear", async () => {
    await restore();
    const raw = localStorage.getItem("kash.vault.v1") ?? "";
    const stored = JSON.parse(raw) as { kashAddress: string; spendAddress: string };
    expect(stored.kashAddress).toBe(KASH);
    expect(stored.spendAddress).toMatch(/^wsk1/);
    expect(stored.spendAddress).not.toBe(KASH);
    expect(raw).not.toContain("abandon");
  }, 20_000);

  it("locks, then unlocks with the right PIN and counts wrong ones", async () => {
    await restore();
    await lock();
    expect((await getVaultState()).status).toBe("locked");
    await expect(getRecoveryPhrase()).rejects.toThrow("Unlock");
    await expect(unlockWithPin("0000")).rejects.toThrow("4 tries left");
    expect((await unlockWithPin(pin)).status).toBe("unlocked");
    expect(await getRecoveryPhrase()).toEqual(PHRASE.split(" "));
  }, 30_000);

  it("locks out after five wrong PINs", async () => {
    await restore();
    await lock();
    for (let attempt = 0; attempt < 4; attempt++) await unlockWithPin("1111").catch(() => {});
    await expect(unlockWithPin("1111")).rejects.toThrow("Too many wrong tries");
    await expect(unlockWithPin(pin)).rejects.toThrow("Too many wrong tries");
  }, 60_000);

  it("changes the PIN only when the current one is right", async () => {
    await restore();
    await expect(changePin("0000", "7316")).rejects.toThrow("Wrong PIN");
    await changePin(pin, "7316");
    await expect(approveWithPin(pin)).rejects.toThrow("Wrong PIN");
    expect((await approveWithPin("7316")).method).toBe("pin");
  }, 40_000);

  it("creates a wallet with a new 12-word phrase and claims its username", async () => {
    const state = await createWallet({
      firstName: "Ada",
      username: "adaobi",
      pin,
      hasPasskey: false,
    });
    expect(state).toMatchObject({ status: "unlocked", isBackedUp: false });
    expect(await getRecoveryPhrase()).toHaveLength(12);
    expect(claims).toHaveLength(1);
  }, 20_000);

  it("suggests free names when one is taken", async () => {
    names.set("wsk1other", "ada");
    names.set("wsk1another", "ada01");
    expect(await checkUsername("ada")).toEqual({
      isAvailable: false,
      suggestions: ["ada_ng", "the_ada"],
    });
  });

  it("forgets the wallet", async () => {
    await restore();
    expect((await forgetWallet()).status).toBe("none");
    expect(localStorage.getItem("kash.vault.v1")).toBeNull();
  }, 20_000);
});
